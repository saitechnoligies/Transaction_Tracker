import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";

import DebitTransaction from "../models/DebitTransactionSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";
import Tender from "../models/TenderSchema.js";
import Contact from "../models/ContactSchema.js";
import { round2 } from "../utils/money.js";

const MODE_LABELS = { CASH: "Cash", UPI: "UPI", BANK: "Bank transfer", CHEQUE: "Cheque" };

const LedgerApp = express.Router();

/**
 * 📊 Vendor Ledger
 * Shows debit, credit, running balance
 */

LedgerApp.get("/vendor/:vendorId", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { vendorId } = req.params;
    const { from, to } = req.query;

    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: "Invalid vendor ID" });
    }

    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }
    const ranged = from || to;

    /* ---------------- ENTRIES IN RANGE ---------------- */

    const debits = await DebitTransaction.find({
      ownerId: userId,
      vendorId,
      ...(ranged ? { transactionDate: dateFilter } : {}),
    })
      .populate("tenderId", "workName")
      .select("transactionDate items grandTotal tenderId referenceNumber");

    const credits = await CreditTransaction.find({
      ownerId: userId,
      vendorId,
      ...(ranged ? { paymentDate: dateFilter } : {}),
    }).select("paymentDate paymentMode totalPaidAmount referenceNo isInstant");

    /* ---------------- OPENING BALANCE ----------------
     * Everything before the From date, so the running balance continues
     * from what the vendor was already owed (or had in advance).
     */
    let openingBalance = 0;
    if (from) {
      const before = new Date(from);
      const match = { ownerId: userId, vendorId: new mongoose.Types.ObjectId(vendorId) };
      const [owed] = await DebitTransaction.aggregate([
        { $match: { ...match, transactionDate: { $lt: before } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" } } },
      ]);
      const [paid] = await CreditTransaction.aggregate([
        { $match: { ...match, paymentDate: { $lt: before } } },
        { $group: { _id: null, total: { $sum: "$totalPaidAmount" } } },
      ]);
      openingBalance = round2((owed?.total || 0) - (paid?.total || 0));
    }

    /* ---------------- LEDGER ENTRIES ---------------- */

    const entries = [
      ...debits.map((d) => ({
        id: d._id,
        date: d.transactionDate,
        type: "DEBIT",
        reference: d.referenceNumber || "",
        items: d.items.map((i) => ({
          name: i.itemName,
          quantity: i.quantity,
          unit: i.unit,
        })),
        workName: d.tenderId?.workName,
        debit: d.grandTotal,
        credit: 0,
      })),
      ...credits.map((c) => ({
        id: c._id,
        date: c.paymentDate,
        type: "CREDIT",
        paymentMode: c.paymentMode,
        reference: c.referenceNo || "",
        receiptNo: String(c._id).slice(-8).toUpperCase(),
        isInstant: !!c.isInstant,
        description: `Payment (${MODE_LABELS[c.paymentMode] || c.paymentMode})`,
        debit: 0,
        credit: c.totalPaidAmount,
      })),
    ];

    // Same day: the debit first, then the payment against it.
    entries.sort((a, b) => new Date(a.date) - new Date(b.date) || (a.type === b.type ? 0 : a.type === "DEBIT" ? -1 : 1));

    let balance = openingBalance;
    const ledger = entries.map((e) => {
      balance = round2(balance + (e.debit || 0) - (e.credit || 0));
      return { ...e, balance };
    });

    /* ---------------- TOTALS ---------------- */

    const totalPayable = round2(debits.reduce((s, d) => s + Number(d.grandTotal || 0), 0));
    const totalPaid = round2(credits.reduce((s, c) => s + Number(c.totalPaidAmount || 0), 0));
    const closingBalance = round2(openingBalance + totalPayable - totalPaid);

    res.json({
      vendorId,
      from,
      to,
      summary: {
        openingBalance,
        totalPayable,
        totalPaid,
        closingBalance,
        outstandingBalance: Math.max(closingBalance, 0),
        availableCredit: Math.max(-closingBalance, 0),
      },
      ledger,
    });
  } catch (err) {
    console.error("Vendor ledger error:", err);
    res.status(500).json({
      message: "Failed to fetch vendor ledger",
    });
  }
});

LedgerApp.get("/vendors", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    /* ---------------- DEBIT TOTALS ---------------- */

    const debitSummary = await DebitTransaction.aggregate([
      {
        $match: {
          ownerId: userId,
        },
      },
      {
        $group: {
          _id: "$vendorId",
          totalPayable: {
            $sum: "$grandTotal",
          },
        },
      },
    ]);

    /* ---------------- CREDIT TOTALS ---------------- */

    const creditSummary = await CreditTransaction.aggregate([
      {
        $match: {
          ownerId: userId,
        },
      },
      {
        $group: {
          _id: "$vendorId",
          totalPaid: {
            $sum: "$totalPaidAmount",
          },
        },
      },
    ]);

    /* ---------------- MERGE VENDORS ---------------- */

    const vendorData = {};

    debitSummary.forEach((d) => {
      const id = String(d._id);

      vendorData[id] = {
        vendorId: id,
        totalPayable: Number(d.totalPayable || 0),
        totalPaid: 0,
      };
    });

    creditSummary.forEach((c) => {
      const id = String(c._id);

      if (!vendorData[id]) {
        vendorData[id] = {
          vendorId: id,
          totalPayable: 0,
          totalPaid: 0,
        };
      }

      vendorData[id].totalPaid = Number(c.totalPaid || 0);
    });

    /* ---------------- LOAD CONTACTS ---------------- */

    const vendorIds = Object.keys(vendorData);

    const contacts = await Contact.find({
      _id: { $in: vendorIds },
      ownerId: userId,
    }).select("name phone");

    const contactMap = {};

    contacts.forEach((c) => {
      contactMap[String(c._id)] = c;
    });

    /* ---------------- BUILD RESPONSE ---------------- */

    const vendors = Object.values(vendorData).map((v) => {
      v.totalPayable = round2(v.totalPayable);
      v.totalPaid = round2(v.totalPaid);
      let outstandingBalance = round2(v.totalPayable - v.totalPaid);
      let availableCredit = 0;

      if (outstandingBalance < 0) {
        availableCredit = Math.abs(outstandingBalance);
        outstandingBalance = 0;
      }

      return {
        vendorId: v.vendorId,
        vendorName: contactMap[v.vendorId]?.name || "Unknown Vendor",
        phone: contactMap[v.vendorId]?.phone || "",
        totalPayable: v.totalPayable,
        totalPaid: v.totalPaid,
        outstandingBalance,
        availableCredit,
      };
    });

    /* ---------------- GRAND TOTALS ---------------- */

    const summary = vendors.reduce(
      (acc, vendor) => {
        acc.totalPayable += vendor.totalPayable;
        acc.totalPaid += vendor.totalPaid;
        acc.outstandingBalance += vendor.outstandingBalance;
        acc.availableCredit += vendor.availableCredit;

        return acc;
      },
      {
        totalVendors: vendors.length,
        totalPayable: 0,
        totalPaid: 0,
        outstandingBalance: 0,
        availableCredit: 0,
      },
    );

    /* ---------------- RESPONSE ---------------- */

    for (const k of ["totalPayable", "totalPaid", "outstandingBalance", "availableCredit"]) summary[k] = round2(summary[k]);

    res.json({
      summary,
      vendors: vendors.sort(
        (a, b) => b.outstandingBalance - a.outstandingBalance,
      ),
    });
  } catch (err) {
    console.error("Vendor summary error:", err);

    res.status(500).json({
      message: "Failed to fetch vendor summary",
    });
  }
});

/**
 * 📊 Project Ledger
 */

LedgerApp.get("/project", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { tenderId, vendorId, itemId } = req.query;

    /* ---------------- PROJECT SCOPE ---------------- */

    // Active and completed works; archived tenders stay out of the ledgers.
    const projectQuery = {
      ownerId: userId,
      isArchived: { $ne: true },
    };

    if (tenderId) projectQuery._id = tenderId;

    const projects = await Tender.find(projectQuery).select(
      "_id workName workValue amountUtilized",
    );

    const projectIds = projects.map((p) => p._id);

    /* ---------------- PROJECT SUMMARY ---------------- */

    const projectBudget = projects.reduce(
      (sum, p) => sum + Number(p.workValue || 0),
      0,
    );

    const remainingBudget = projects.reduce(
      (sum, p) =>
        sum + (Number(p.workValue || 0) - Number(p.amountUtilized || 0)),
      0,
    );

    const projectTotalSpent = projects.reduce(
      (sum, p) => sum + Number(p.amountUtilized || 0),
      0,
    );

    /* ---------------- FILTERED DEBITS ---------------- */

    const debitQuery = {
      ownerId: userId,
      tenderId: { $in: projectIds },
    };

    if (vendorId) debitQuery.vendorId = vendorId;

    if (itemId) debitQuery["items.itemId"] = itemId;

    const debits = await DebitTransaction.find(debitQuery)
      .populate("tenderId", "workName")
      .populate("vendorId", "name")
      .select("transactionDate items grandTotal tenderId vendorId referenceNumber");

    /* ---------------- LEDGER FLATTENING ---------------- */

    const ledger = [];

    let filteredSpent = 0;

    debits.forEach((tx) => {
      tx.items.forEach((item) => {
        if (itemId && String(item.itemId) !== String(itemId)) return;

        ledger.push({
          transactionId: tx._id,
          reference: tx.referenceNumber || "",
          date: tx.transactionDate,
          project: tx.tenderId?.workName || "—",
          vendor: tx.vendorId?.name || "—",
          item: item.itemName,
          quantity: item.quantity,
          unit: item.unit,
          spent: item.grandTotal,
        });

        filteredSpent += Number(item.grandTotal || 0);
      });
    });

    /* ---------------- RESPONSE ---------------- */

    res.json({
      project: {
        id: tenderId || null,
        name: tenderId ? projects[0]?.workName || "Project" : "All Projects",
        budget: round2(projectBudget),
        totalSpent: round2(projectTotalSpent),
        remainingBudget: round2(remainingBudget),
      },

      filtered: {
        spent: round2(filteredSpent),
        transactionCount: debits.length,
      },

      ledger,
    });
  } catch (err) {
    console.error("Project ledger error:", err);

    res.status(500).json({
      message: "Failed to fetch project ledger",
    });
  }
});

export default LedgerApp;

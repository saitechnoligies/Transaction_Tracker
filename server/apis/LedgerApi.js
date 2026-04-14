import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";

import DebitTransaction from "../models/DebitTransactionSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";
import Tender from "../models/TenderSchema.js";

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

    const dateFilter = {};

    if (from) dateFilter.$gte = new Date(from);

    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    /* ---------------- DEBITS ---------------- */

    const debitQuery = { ownerId: userId, vendorId };

    if (from || to) debitQuery.transactionDate = dateFilter;

    const debits = await DebitTransaction.find(debitQuery)
      .populate("tenderId", "workName")
      .populate("vendorId", "name")
      .select("transactionDate items grandTotal tenderId vendorId");

    /* ---------------- CREDITS ---------------- */

    const creditQuery = { ownerId: userId, vendorId };

    if (from || to) creditQuery.paymentDate = dateFilter;

    const credits = await CreditTransaction.find(creditQuery)
      .populate("vendorId", "name")
      .select(
        "paymentDate paymentMode totalPaidAmount allocatedAmount unallocatedAmount",
      );

    /* ---------------- TOTALS ---------------- */

    const totalPayable = debits.reduce(
      (sum, d) => sum + Number(d.grandTotal || 0),
      0,
    );

    const totalPaid = credits.reduce(
      (sum, c) => sum + Number(c.totalPaidAmount || 0),
      0,
    );

    let outstandingBalance = totalPayable - totalPaid;

    let creditBalance = 0;

    if (outstandingBalance < 0) {
      creditBalance = Math.abs(outstandingBalance);
      outstandingBalance = 0;
    }

    /* ---------------- LEDGER ENTRIES ---------------- */

    const entries = [
      ...debits.map((d) => ({
        date: d.transactionDate,
        type: "DEBIT",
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
        date: c.paymentDate,
        type: "CREDIT",
        description: `Payment (${c.paymentMode})`,
        debit: 0,
        credit: c.totalPaidAmount,
      })),
    ];

    entries.sort((a, b) => new Date(a.date) - new Date(b.date));

    /* ---------------- RUNNING BALANCE ---------------- */

    let balance = 0;

    const ledger = entries.map((e) => {
      balance += (e.debit || 0) - (e.credit || 0);
      return { ...e, balance };
    });

    /* ---------------- RESPONSE ---------------- */

    res.json({
      vendorId,
      from,
      to,

      summary: {
        totalPayable: totalPayable,
        totalPaid: totalPaid,
        outstandingBalance,
        availableCredit: creditBalance,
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

/**
 * 📊 Project Ledger
 */

LedgerApp.get("/project", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { tenderId, vendorId, itemId } = req.query;

    /* ---------------- PROJECT SCOPE ---------------- */

    const projectQuery = {
      ownerId: userId,
      status: "ACTIVE",
      isArchived: false,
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
      .select("transactionDate items grandTotal tenderId vendorId");

    /* ---------------- LEDGER FLATTENING ---------------- */

    const ledger = [];

    let filteredSpent = 0;

    debits.forEach((tx) => {
      tx.items.forEach((item) => {
        if (itemId && String(item.itemId) !== String(itemId)) return;

        ledger.push({
          transactionId: tx._id,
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
        budget: projectBudget,
        totalSpent: projectTotalSpent,
        remainingBudget,
      },

      filtered: {
        spent: filteredSpent,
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

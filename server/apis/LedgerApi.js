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

    // 🔴 Debits
    const debitQuery = { ownerId: userId, vendorId };
    if (from || to) debitQuery.transactionDate = dateFilter;

    const debits = await DebitTransaction.find(debitQuery)
      .populate("tenderId", "workName")
      .populate("vendorId", "name")
      .select(
        "transactionDate itemName quantity unit grandTotal tenderId vendorId"
      );

    // 🟢 Credits
    const creditQuery = { ownerId: userId, vendorId };
    if (from || to) creditQuery.paymentDate = dateFilter;

    const credits = await CreditTransaction.find(creditQuery).select(
      "paymentDate totalPaidAmount paymentMode"
    );

    // 📊 Totals
    const totalPayable = debits.reduce(
      (sum, d) => sum + Number(d.grandTotal || 0),
      0
    );

    const totalPaid = credits.reduce(
      (sum, c) => sum + Number(c.totalPaidAmount || 0),
      0
    );

    const outstandingBalance = totalPayable - totalPaid;

    // 📄 Ledger rows
    const entries = [
      ...debits.map((d) => ({
        date: d.transactionDate,
        type: "DEBIT",
        itemName: d.itemName,
        quantity: d.quantity,
        unit: d.unit,
        vendorName: d.vendorId?.name,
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

    let balance = 0;
    const ledger = entries.map((e) => {
      balance += (e.debit || 0) - (e.credit || 0);
      return { ...e, balance };
    });

    res.json({
      vendorId,
      from,
      to,
      totalPayable,
      totalPaid,
      outstandingBalance,
      ledger,
    });
  } catch (err) {
    console.error("Vendor ledger error:", err);
    res.status(500).json({ message: "Failed to fetch vendor ledger" });
  }
});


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
      "_id workName workValue balance"
    );

    /* ---------------- PROJECT SUMMARY ---------------- */
    const projectBudget = projects.reduce(
      (sum, p) => sum + Number(p.workValue || 0),
      0
    );

    const remainingBudget = projects.reduce(
      (sum, p) => sum + Number(p.balance || 0),
      0
    );

    const projectTotalSpent = projectBudget - remainingBudget;

    /* ---------------- FILTERED DEBITS ---------------- */
    const debitQuery = {
      ownerId: userId,
      tenderId: { $in: projects.map((p) => p._id) },
    };

    if (vendorId) debitQuery.vendorId = vendorId;
    if (itemId) debitQuery.itemId = itemId;

    const filteredDebits = await DebitTransaction.find(debitQuery)
      .populate("tenderId", "workName")
      .populate("itemId", "itemName")
      .populate("vendorId", "name")
      .select("transactionDate itemName quantity unit grandTotal tenderId");

    const filteredSpent = filteredDebits.reduce(
      (sum, d) => sum + Number(d.grandTotal || 0),
      0
    );

    /* ---------------- LEDGER ---------------- */
    const ledger = filteredDebits.map((d) => ({
      date: d.transactionDate,
      project: d.tenderId?.workName || "—",
      vendor: d.vendorId?.name || "—",
      item: d.itemName,
      quantity: `${d.quantity} ${d.unit}`,
      spent: d.grandTotal,
    }));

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
        transactionCount: filteredDebits.length,
      },
      ledger,
    });
  } catch (err) {
    console.error("Project ledger error:", err);
    res.status(500).json({ message: "Failed to fetch project ledger" });
  }
});

export default LedgerApp;

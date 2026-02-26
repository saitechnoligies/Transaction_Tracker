import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";
import DebitTransaction from "../models/DebitTransactionSchema.js";
import Tender from "../models/TenderSchema.js";
import Item from "../models/ItemSchema.js";
import Contact from "../models/ContactSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";

const TransactionApp = express.Router();

//
// 🔹 CREATE DEBIT TRANSACTION
//
TransactionApp.post("/debit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const {
      tenderId,
      vendorId,
      itemId,
      price,
      quantity,
      taxPercentage,
      notes,
    } = req.body;

    // 🔐 Validate Tender
    const tender = await Tender.findOne({
      _id: tenderId,
      ownerId: userId,
      status: "ACTIVE",
      isArchived: false,
    });

    if (!tender) {
      return res.status(404).json({ message: "Tender not found or inactive" });
    }

    // 🔐 Validate Vendor
    const vendor = await Contact.findOne({
      _id: vendorId,
      ownerId: userId,
      contactType: "Vendor",
      isActive: true,
    });

    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    // 🔐 Validate Item
    const item = await Item.findOne({
      _id: itemId,
      ownerId: userId,
      isActive: true,
    });

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    // 📊 Calculations (SOURCE OF TRUTH)
    const taxableAmount = price * quantity;
    const taxAmount = (taxableAmount * taxPercentage) / 100;
    const cgst = taxAmount / 2;
    const sgst = taxAmount / 2;
    const grandTotal = taxableAmount + taxAmount;

    // 🔐 Prevent over-utilization
    if (tender.amountUtilized + grandTotal > tender.workValue) {
      return res.status(400).json({
        message: "Insufficient tender balance",
      });
    }

    // 💾 Save transaction
    const transaction = await DebitTransaction.create({
      ownerId: userId,
      tenderId,
      vendorId,
      itemId,
      itemName: item.itemName,
      unit: item.unit,
      price,
      quantity,
      taxPercentage,
      taxableAmount,
      cgst,
      sgst,
      grandTotal,
      notes,
    });

    // 🔻 Update tender balance
    tender.amountUtilized += grandTotal;
    await tender.save();

    res.status(201).json(transaction);
  } catch (err) {
    console.error("Debit transaction error:", err);
    res.status(500).json({ message: "Failed to record debit transaction" });
  }
});

//
// 🔹 GET ALL DEBIT TRANSACTIONS
//
TransactionApp.get("/debit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const transactions = await DebitTransaction.find({
      ownerId: userId,
    })
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .sort({ transactionDate: -1 });

    res.json(transactions);
  } catch (err) {
    console.error("Fetch debit transactions error:", err);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
});

// GET UNPAID / PARTIAL DEBITS FOR PAYMENT

TransactionApp.get("/debit/open", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { vendorId, tenderId, itemId } = req.query;

    // 🔒 Require at least one filter
    if (!vendorId && !tenderId && !itemId) {
      return res.status(400).json({
        message: "At least one filter is required",
      });
    }

    /* ---------------- Build Query ---------------- */
    const query = { ownerId: userId };

    if (vendorId) query.vendorId = vendorId;
    if (tenderId) query.tenderId = tenderId;
    if (itemId) query.itemId = itemId;

    /* ---------------- Fetch ---------------- */
    const transactions = await DebitTransaction.find(query)
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .populate("itemId", "itemName")
      .sort({ transactionDate: -1 });

    /* ---------------- OPEN ONLY ---------------- */
    const openDebits = transactions.filter((tx) => {
      const paid = tx.paidAmount || 0;
      return tx.grandTotal - paid > 0;
    });

    res.json(openDebits);
  } catch (err) {
    console.error("Open debit fetch error:", err);
    res.status(500).json({
      message: "Failed to fetch open debit transactions",
    });
  }
});

TransactionApp.get("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    // ✅ Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid transaction ID" });
    }

    // ✅ Fetch + populate
    const tx = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId, // 🔒 security
    })
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .populate("itemId", "itemName itemCode unit");

    if (!tx) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    res.json(tx);
  } catch (err) {
    console.error("Fetch debit transaction error:", err);
    res.status(500).json({ message: "Failed to fetch transaction" });
  }
});
// 🔹 Get all credits related to a debit transaction
TransactionApp.get("/debit/:id/credits", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid debit ID" });
    }

    // 1️⃣ Find allocations for this debit
    const allocations = await PaymentAllocation.find({
      debitTransactionId: id,
    }).populate({
      path: "creditTransactionId",
      populate: [
        { path: "vendorId", select: "name" },
        { path: "tenderId", select: "workName" },
      ],
    });

    // 2️⃣ Map to clean response
    const credits = allocations.map((a) => ({
      creditId: a.creditTransactionId._id,
      paymentDate: a.creditTransactionId.paymentDate,
      paymentMode: a.creditTransactionId.paymentMode,
      referenceNo: a.creditTransactionId.referenceNo,
      paidAmount: a.paidAmount,
      totalPaidAmount: a.creditTransactionId.totalPaidAmount,
    }));

    res.json(credits);
  } catch (err) {
    console.error("Fetch debit credits error:", err);
    res.status(500).json({
      message: "Failed to fetch related credit transactions",
    });
  }
});

TransactionApp.delete("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const transaction = await DebitTransaction.findOne({
      _id: req.params.id,
      ownerId: userId,
    });

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    // 🔁 Rollback tender balance
    await Tender.findOneAndUpdate(
      { _id: transaction.tenderId, ownerId: userId },
      { $inc: { amountUtilized: -transaction.grandTotal } },
    );

    await transaction.deleteOne();

    res.json({ message: "Debit transaction deleted successfully" });
  } catch (err) {
    console.error("Delete debit transaction error:", err);
    res.status(500).json({ message: "Failed to delete transaction" });
  }
});

export default TransactionApp;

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
      items,
      notes,
      transactionDate,
      referenceNumber,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        message: "At least one item is required",
      });
    }

    // 🔐 Validate Tender
    const tender = await Tender.findOne({
      _id: tenderId,
      ownerId: userId,
      status: "ACTIVE",
      isArchived: false,
    });

    if (!tender) {
      return res.status(404).json({
        message: "Tender not found or inactive",
      });
    }

    // 🔐 Validate Vendor
    const vendor = await Contact.findOne({
      _id: vendorId,
      ownerId: userId,
      contactType: "Vendor",
      isActive: true,
    });

    if (!vendor) {
      return res.status(404).json({
        message: "Vendor not found",
      });
    }

    /* -----------------------------
       🔥 Process Items
    ------------------------------ */

    let totalTaxableAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let grandTotal = 0;

    const processedItems = [];

    for (const i of items) {
      let itemData;

      if (i.itemId) {
        // 🔹 MASTER ITEM
        const masterItem = await Item.findOne({
          _id: i.itemId,
          ownerId: userId,
          isActive: true,
        });

        if (!masterItem) {
          return res.status(404).json({
            message: `Item not found: ${i.itemId}`,
          });
        }

        itemData = {
          itemId: masterItem._id,
          isCustomItem: false,
          itemName: masterItem.itemName,
          unit: masterItem.unit,
        };
      } else {
        // 🔹 CUSTOM ITEM
        if (!i.itemName || !i.unit) {
          return res.status(400).json({
            message: "Custom item must include itemName and unit",
          });
        }

        itemData = {
          itemId: null,
          isCustomItem: true,
          itemName: i.itemName,
          unit: i.unit,
        };
      }

      /* ---------------- Calculations ---------------- */

      const price = Number(i.price);
      const quantity = Number(i.quantity);
      const taxPercentage = Number(i.taxPercentage);

      const taxableAmount = price * quantity;
      const taxAmount = (taxableAmount * taxPercentage) / 100;
      const cgst = taxAmount / 2;
      const sgst = taxAmount / 2;
      const itemGrandTotal = taxableAmount + taxAmount;

      totalTaxableAmount += taxableAmount;
      totalCgst += cgst;
      totalSgst += sgst;
      grandTotal += itemGrandTotal;

      processedItems.push({
        ...itemData,
        price,
        quantity,
        taxPercentage,
        taxableAmount,
        cgst,
        sgst,
        grandTotal: itemGrandTotal,
      });
    }

    /* -----------------------------
       🔐 Prevent Tender Overuse
    ------------------------------ */

    if (tender.amountUtilized + grandTotal > tender.workValue) {
      return res.status(400).json({
        message: "Insufficient tender balance",
      });
    }

    /* -----------------------------
       💾 Save Debit Transaction
    ------------------------------ */

    const transaction = await DebitTransaction.create({
      ownerId: userId,
      tenderId,
      vendorId,
      items: processedItems,
      totalTaxableAmount,
      totalCgst,
      totalSgst,
      grandTotal,
      transactionDate,
      referenceNumber,

      notes,
    });

    /* -----------------------------
       🔻 Update Tender Utilization
    ------------------------------ */

    tender.amountUtilized += grandTotal;
    await tender.save();

    res.status(201).json(transaction);
  } catch (err) {
    console.error("Debit transaction error:", err);
    res.status(500).json({
      message: "Failed to record debit transaction",
    });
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
    res.status(500).json({
      message: "Failed to fetch transactions",
    });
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

    // 🔥 FIX: filter inside items array
    if (itemId) query["items.itemId"] = itemId;

    /* ---------------- Fetch ---------------- */
    const transactions = await DebitTransaction.find(query)
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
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
      return res.status(400).json({
        message: "Invalid transaction ID",
      });
    }

    // ✅ Fetch + populate
    const tx = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    })
      .populate("vendorId", "name")
      .populate("tenderId", "workName");

    if (!tx) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json(tx);
  } catch (err) {
    console.error("Fetch debit transaction error:", err);
    res.status(500).json({
      message: "Failed to fetch transaction",
    });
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

    // 🔒 Verify debit belongs to user
    const debit = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!debit) {
      return res.status(404).json({ message: "Debit not found" });
    }

    // 1️⃣ Find allocations
    const allocations = await PaymentAllocation.find({
      debitTransactionId: id,
    }).populate({
      path: "creditTransactionId",
      match: { ownerId: userId }, // 🔒 important
      populate: [
        { path: "vendorId", select: "name" },
        { path: "tenderId", select: "workName" },
      ],
    });

    // Remove null credits (if owner mismatch)
    const credits = allocations
      .filter((a) => a.creditTransactionId)
      .map((a) => ({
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
    const { id } = req.params;

    const transaction = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!transaction) {
      return res.status(404).json({ message: "Transaction not found" });
    }

    // 1️⃣ Find related allocations
    const allocations = await PaymentAllocation.find({
      debitTransactionId: transaction._id,
    });

    // 2️⃣ Update related credits
    for (const alloc of allocations) {
      await CreditTransaction.findByIdAndUpdate(alloc.creditTransactionId, {
        $inc: { allocationCount: -1 },
      });
    }

    // 3️⃣ Delete allocations
    await PaymentAllocation.deleteMany({
      debitTransactionId: transaction._id,
    });

    // 4️⃣ Rollback tender utilization
    await Tender.findOneAndUpdate(
      { _id: transaction.tenderId, ownerId: userId },
      { $inc: { amountUtilized: -transaction.grandTotal } },
    );

    // 5️⃣ Delete debit
    await transaction.deleteOne();

    res.json({ message: "Debit transaction deleted successfully" });
  } catch (err) {
    console.error("Delete debit transaction error:", err);
    res.status(500).json({
      message: "Failed to delete transaction",
    });
  }
});

export default TransactionApp;

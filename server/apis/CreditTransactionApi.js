import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";
import { generatePaymentReceipt } from "../utils/generatePaymentReceipt.js";
import { autoAllocatePayments } from "../utils/autoAllocatePayments.js";

import CreditTransaction from "../models/CreditTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";
import DebitTransaction from "../models/DebitTransactionSchema.js";

const CreditApp = express.Router();

/**
 * CREATE CREDIT PAYMENT
 * Now supports:
 * - unallocated payments
 * - automatic FIFO allocation
 */
CreditApp.post("/credit", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();

    const {
      vendorId,
      tenderId,
      paymentDate,
      paymentMode,
      referenceNo,
      notes,
      totalPaidAmount,
    } = req.body;

    if (!totalPaidAmount || totalPaidAmount <= 0) {
      return res.status(400).json({
        message: "Payment amount must be greater than 0",
      });
    }

    /**
     * 1️⃣ Create credit with full amount unallocated
     */
    const [credit] = await CreditTransaction.create(
      [
        {
          ownerId: userId,
          vendorId,
          tenderId,
          paymentDate: new Date(paymentDate),
          paymentMode,
          referenceNo,
          notes,
          totalPaidAmount,

          allocatedAmount: 0,
          unallocatedAmount: totalPaidAmount,
        },
      ],
      { session },
    );

    /**
     * 2️⃣ Auto allocate payment to open invoices (FIFO)
     */
    await autoAllocatePayments(credit, session);

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: "Payment recorded successfully",
      creditTransactionId: credit._id,
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();

    console.error("Credit transaction error:", err);

    res.status(500).json({
      message: err.message || "Failed to process payment",
    });
  }
});

/**
 * GET ALL CREDIT PAYMENTS
 */
CreditApp.get("/credit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const credits = await CreditTransaction.find({ ownerId: userId })
      .populate("vendorId", "name")
      .select(
        "paymentDate paymentMode totalPaidAmount allocatedAmount unallocatedAmount vendorId referenceNo isInstant status",
      )
      .sort({ paymentDate: -1 });

    res.json(credits);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch credits" });
  }
});

/**
 * GET SINGLE CREDIT
 */
CreditApp.get("/credit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid credit ID" });
    }

    const credit = await CreditTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).populate("vendorId", "name");

    if (!credit) {
      return res.status(404).json({ message: "Credit not found" });
    }

    const allocations = await PaymentAllocation.find({
      creditTransactionId: credit._id,
    }).populate({
      path: "debitTransactionId",
      select: "grandTotal paidAmount transactionDate",
    });

    res.json({ credit, allocations });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch credit" });
  }
});

/**
 * DOWNLOAD PAYMENT RECEIPT
 */
CreditApp.get("/credit/:id/receipt", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid credit ID" });
    }

    const credit = await CreditTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).populate("vendorId", "name");

    if (!credit) {
      return res.status(404).json({ message: "Receipt not found" });
    }

    const allocations = await PaymentAllocation.find({
      creditTransactionId: credit._id,
    }).populate("debitTransactionId");

    const receiptData = {
      creditId: credit._id,
      paymentDate: credit.paymentDate,
      paymentMode: credit.paymentMode,
      referenceNo: credit.referenceNo,
      vendorName: credit.vendorId?.name,
      totalPaidAmount: credit.totalPaidAmount,

      allocations: allocations.map((a) => ({
        debitId: a.debitTransactionId?._id,
        debitDate: a.debitTransactionId?.transactionDate,
        debitGrandTotal: a.debitTransactionId?.grandTotal,
        paidAmount: a.paidAmount,

        items: a.debitTransactionId?.items?.map((i) => ({
          name: i.itemName,
          qty: i.quantity,
          price: i.price,
          total: i.grandTotal,
        })),
      })),
    };

    generatePaymentReceipt(res, receiptData);
  } catch (err) {
    console.error("Receipt generation error:", err);
    res.status(500).json({ message: "Failed to generate receipt" });
  }
});

CreditApp.put("/credit/:id", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();
    const { id } = req.params;

    const {
      vendorId,
      paymentDate,
      paymentMode,
      referenceNo,
      notes,
      totalPaidAmount,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid credit ID");
    }

    if (!totalPaidAmount || totalPaidAmount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    /* ---------------- FETCH CREDIT ---------------- */

    const credit = await CreditTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).session(session);

    if (!credit) {
      throw new Error("Credit not found");
    }

    if (credit.isInstant) {
      await session.abortTransaction();

      return res.status(400).json({
        message:
          "This payment cannot be edited because it was created from an instant transaction.",
      });
    }

    /* ---------------- STEP 1: REVERSE OLD ALLOCATIONS ---------------- */

    const allocations = await PaymentAllocation.find({
      creditTransactionId: credit._id,
    }).session(session);

    for (const alloc of allocations) {
      const debit = await DebitTransaction.findById(
        alloc.debitTransactionId,
      ).session(session);

      if (!debit) continue;

      debit.paidAmount -= alloc.paidAmount;

      if (debit.paidAmount < 0) debit.paidAmount = 0;

      // update status
      if (debit.paidAmount === 0) {
        debit.paymentStatus = "UNPAID";
      } else if (debit.paidAmount < debit.grandTotal) {
        debit.paymentStatus = "PARTIALLY_PAID";
      } else {
        debit.paymentStatus = "PAID";
      }

      await debit.save({ session });
    }

    await PaymentAllocation.deleteMany(
      { creditTransactionId: credit._id },
      { session },
    );

    /* ---------------- STEP 2: UPDATE CREDIT ---------------- */

    credit.vendorId = vendorId;
    credit.paymentDate = new Date(paymentDate);
    credit.paymentMode = paymentMode;
    credit.referenceNo = referenceNo;
    credit.notes = notes;

    credit.totalPaidAmount = totalPaidAmount;

    // reset allocation
    credit.allocatedAmount = 0;
    credit.unallocatedAmount = totalPaidAmount;

    await credit.save({ session });

    /* ---------------- STEP 3: RE-ALLOCATE ---------------- */

    await autoAllocatePayments(credit, session);

    /* ---------------- COMMIT ---------------- */

    await session.commitTransaction();

    res.json({
      message: "Credit updated successfully",
      creditId: credit._id,
    });
  } catch (err) {
    await session.abortTransaction();

    console.error("Update credit error:", err);

    res.status(500).json({
      message: err.message || "Failed to update credit",
    });
  } finally {
    session.endSession();
  }
});

CreditApp.delete("/credit/:id", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      await session.abortTransaction();
      return res.status(400).json({
        message: "Invalid credit ID",
      });
    }

    const credit = await CreditTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).session(session);

    if (!credit) {
      await session.abortTransaction();
      return res.status(404).json({
        message: "Credit transaction not found",
      });
    }

    // 🔥 ADD HERE
    if (credit.isInstant) {
      await session.abortTransaction();

      return res.status(400).json({
        message:
          "This payment cannot be deleted because it was created from an instant transaction. Delete the related debit instead.",
      });
    }

    /* -----------------------------
       1️⃣ Find Allocations
    ------------------------------ */

    const allocations = await PaymentAllocation.find({
      creditTransactionId: credit._id,
    }).session(session);

    /* -----------------------------
       2️⃣ Reverse Debit Payments
    ------------------------------ */

    for (const alloc of allocations) {
      const debit = await DebitTransaction.findById(
        alloc.debitTransactionId,
      ).session(session);

      if (!debit) continue;

      debit.paidAmount -= alloc.paidAmount;

      if (debit.paidAmount < 0) debit.paidAmount = 0;

      /* Update Payment Status */

      if (debit.paidAmount === 0) {
        debit.paymentStatus = "UNPAID";
      } else if (debit.paidAmount < debit.grandTotal) {
        debit.paymentStatus = "PARTIALLY_PAID";
      } else {
        debit.paymentStatus = "PAID";
      }

      await debit.save({ session });
    }

    /* -----------------------------
       3️⃣ Delete Allocations
    ------------------------------ */

    await PaymentAllocation.deleteMany(
      { creditTransactionId: credit._id },
      { session },
    );

    /* -----------------------------
       4️⃣ Delete Credit Transaction
    ------------------------------ */

    await CreditTransaction.deleteOne({ _id: credit._id }, { session });

    await session.commitTransaction();

    res.json({
      message: "Credit transaction deleted successfully",
    });
  } catch (err) {
    await session.abortTransaction();

    console.error("Delete credit error:", err);

    res.status(500).json({
      message: "Failed to delete credit transaction",
    });
  } finally {
    session.endSession();
  }
});

export default CreditApp;

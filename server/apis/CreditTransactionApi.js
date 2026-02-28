import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";
import { generatePaymentReceipt } from "../utils/generatePaymentReceipt.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";
import DebitTransaction from "../models/DebitTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";

const CreditApp = express.Router();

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
      allocations,
    } = req.body;

    if (!allocations || allocations.length === 0) {
      return res.status(400).json({ message: "No allocations provided" });
    }

    const totalPaidAmount = allocations.reduce(
      (sum, a) => sum + Number(a.paidAmount),
      0,
    );

    // 1️⃣ Create credit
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
          allocationCount: allocations.length,
        },
      ],
      { session },
    );

    // 2️⃣ Process allocations
    for (const alloc of allocations) {
      const debit = await DebitTransaction.findOne(
        {
          _id: alloc.debitTransactionId,
          ownerId: userId,
        },
        null,
        { session },
      )
        .populate("vendorId", "name")
        .populate("tenderId", "workName");

      if (!debit) {
        throw new Error("Debit not found");
      }

      const outstanding = debit.grandTotal - debit.paidAmount;

      if (alloc.paidAmount > outstanding) {
        throw new Error("Overpayment detected");
      }

      debit.paidAmount += alloc.paidAmount;
      debit.paymentStatus =
        debit.paidAmount === debit.grandTotal ? "PAID" : "PARTIALLY_PAID";

      await debit.save({ session });

      await PaymentAllocation.create(
        [
          {
            creditTransactionId: credit._id,
            debitTransactionId: debit._id,
            paidAmount: alloc.paidAmount,

            // ✅ Correct snapshot for multiple items
            debitItems: debit.items.map((i) => ({
              itemName: i.itemName,
              quantity: i.quantity,
              price: i.price,
              grandTotal: i.grandTotal,
            })),
            debitGrandTotal: debit.grandTotal,
            debitDate: debit.transactionDate,
            debitVendorName: debit.vendorId?.name,
            debitWorkName: debit.tenderId?.workName,
          },
        ],
        { session },
      );
    }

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

CreditApp.get("/credit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const credits = await CreditTransaction.find({ ownerId: userId })
      .populate("vendorId", "name")
      .select("paymentDate paymentMode totalPaidAmount vendorId referenceNo")
      .sort({ paymentDate: -1 });

    res.json(credits);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch credits" });
  }
});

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

        // ✅ FULL ITEM BREAKDOWN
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

export default CreditApp;

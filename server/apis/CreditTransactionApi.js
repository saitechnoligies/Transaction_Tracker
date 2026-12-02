import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";
import { generatePaymentReceipt } from "../utils/generatePaymentReceipt.js";
import {
  reallocateVendorCredits,
  reverseAllocations,
} from "../utils/allocation.js";
import { findActiveVendor } from "../utils/debit.js";
import { round2, isPositive } from "../utils/money.js";
import {
  assertObjectId,
  badRequest,
  notFound,
  runInTransaction,
  sendError,
} from "../utils/http.js";

import CreditTransaction from "../models/CreditTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";

const CreditApp = express.Router();

/** Validates the editable payment fields shared by create and update. */
function readPaymentBody(body) {
  const { vendorId, tenderId, paymentDate, paymentMode, referenceNo, notes } = body;
  const totalPaidAmount = round2(body.totalPaidAmount);

  if (!isPositive(totalPaidAmount)) {
    throw badRequest("Payment amount must be greater than 0");
  }
  if (!vendorId) throw badRequest("Vendor is required");
  assertObjectId(vendorId, "vendor ID");
  if (tenderId) assertObjectId(tenderId, "tender ID");
  if (!paymentDate || Number.isNaN(new Date(paymentDate).getTime())) {
    throw badRequest("Valid payment date is required");
  }
  if (!paymentMode) throw badRequest("Payment mode is required");

  return {
    vendorId,
    // Only included when sent, so an edit without tenderId keeps the old one.
    ...(tenderId ? { tenderId } : {}),
    paymentDate: new Date(paymentDate),
    paymentMode,
    referenceNo,
    notes,
    totalPaidAmount,
  };
}

/**
 * CREATE CREDIT PAYMENT
 * Records the payment, then FIFO-matches it (with any older unallocated
 * payments of the vendor) against open debits.
 */
CreditApp.post("/credit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const payment = readPaymentBody(req.body);

    const credit = await runInTransaction(async (session) => {
      await findActiveVendor(payment.vendorId, userId, session);

      const [created] = await CreditTransaction.create(
        [
          {
            ownerId: userId,
            ...payment,
            allocatedAmount: 0,
            unallocatedAmount: payment.totalPaidAmount,
          },
        ],
        { session },
      );

      await reallocateVendorCredits(userId, payment.vendorId, session);
      return created;
    });

    res.status(201).json({
      message: "Payment recorded successfully",
      creditTransactionId: credit._id,
    });
  } catch (err) {
    sendError(res, err, "Failed to process payment");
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
    }).populate("vendorId", "name phone gstin address");

    if (!credit) {
      return res.status(404).json({ message: "Receipt not found" });
    }

    const allocations = await PaymentAllocation.find({
      creditTransactionId: credit._id,
    })
      .sort({ createdAt: 1 })
      .populate({
        path: "debitTransactionId",
        select: "transactionDate grandTotal referenceNumber items tenderId",
        populate: { path: "tenderId", select: "workName" },
      });

    const receiptData = {
      creditId: credit._id,
      paymentDate: credit.paymentDate,
      paymentMode: credit.paymentMode,
      referenceNo: credit.referenceNo,
      notes: credit.notes,
      isInstant: !!credit.isInstant,
      vendor: {
        name: credit.vendorId?.name,
        phone: credit.vendorId?.phone,
        gstin: credit.vendorId?.gstin,
        address: credit.vendorId?.address,
      },
      totalPaidAmount: credit.totalPaidAmount,
      allocatedAmount: credit.allocatedAmount,
      unallocatedAmount: credit.unallocatedAmount,

      // Snapshot fields keep a row readable even if the debit was later deleted.
      allocations: allocations.map((a) => {
        const d = a.debitTransactionId;
        return {
          debitDate: d?.transactionDate ?? a.debitDate,
          reference: d?.referenceNumber || null,
          workName: d?.tenderId?.workName || a.debitWorkName || null,
          items: (d?.items ?? a.debitItems ?? []).map((i) => i.itemName),
          debitGrandTotal: d?.grandTotal ?? a.debitGrandTotal,
          paidAmount: a.paidAmount,
          deleted: !d,
        };
      }),
    };

    generatePaymentReceipt(res, receiptData);
  } catch (err) {
    console.error("Receipt generation error:", err);
    res.status(500).json({ message: "Failed to generate receipt" });
  }
});


/**
 * UPDATE CREDIT PAYMENT
 * Reverses all its allocations, applies the edit, then re-matches every
 * affected vendor (old and new) so freed debits get paid by other credits.
 */
CreditApp.put("/credit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    assertObjectId(id, "credit ID");
    const payment = readPaymentBody(req.body);

    const creditId = await runInTransaction(async (session) => {
      const credit = await CreditTransaction.findOne({
        _id: id,
        ownerId: userId,
      }).session(session);

      if (!credit) throw notFound("Credit not found");
      if (credit.isInstant) {
        throw badRequest(
          "This payment cannot be edited because it was created from an instant transaction.",
        );
      }

      const oldVendorId = credit.vendorId ? String(credit.vendorId) : null;

      // Moving the payment to another vendor requires that vendor to be active.
      if (oldVendorId !== String(payment.vendorId)) {
        await findActiveVendor(payment.vendorId, userId, session);
      }

      /* 1. Reverse old allocations (debits lose this payment) */
      const allocations = await PaymentAllocation.find({
        creditTransactionId: credit._id,
      }).session(session);
      await reverseAllocations(allocations, session, { adjustCredits: false });

      /* 2. Apply the edit with a clean allocation state */
      Object.assign(credit, payment, {
        allocatedAmount: 0,
        unallocatedAmount: payment.totalPaidAmount,
      });
      await credit.save({ session });

      /* 3. Re-match (oldest payment first, this one included) */
      await reallocateVendorCredits(userId, payment.vendorId, session);
      if (oldVendorId && oldVendorId !== String(payment.vendorId)) {
        await reallocateVendorCredits(userId, oldVendorId, session);
      }

      return credit._id;
    });

    res.json({
      message: "Credit updated successfully",
      creditId,
    });
  } catch (err) {
    sendError(res, err, "Failed to update credit");
  }
});

/**
 * DELETE CREDIT PAYMENT
 * Reverses its allocations, deletes it, then lets the vendor's other
 * unallocated payments cover the debits it used to pay.
 */
CreditApp.delete("/credit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    assertObjectId(id, "credit ID");

    await runInTransaction(async (session) => {
      const credit = await CreditTransaction.findOne({
        _id: id,
        ownerId: userId,
      }).session(session);

      if (!credit) throw notFound("Credit transaction not found");
      if (credit.isInstant) {
        throw badRequest(
          "This payment cannot be deleted because it was created from an instant transaction. Delete the related debit instead.",
        );
      }

      const allocations = await PaymentAllocation.find({
        creditTransactionId: credit._id,
      }).session(session);
      await reverseAllocations(allocations, session, { adjustCredits: false });

      await CreditTransaction.deleteOne({ _id: credit._id }, { session });

      await reallocateVendorCredits(userId, credit.vendorId, session);
    });

    res.json({
      message: "Credit transaction deleted successfully",
    });
  } catch (err) {
    sendError(res, err, "Failed to delete credit transaction");
  }
});

export default CreditApp;

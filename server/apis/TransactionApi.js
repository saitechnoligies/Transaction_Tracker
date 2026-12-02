import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";

import DebitTransaction from "../models/DebitTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";

import {
  createAllocation,
  reallocateVendorCredits,
  reverseAllocations,
  setDebitStatus,
  syncCreditTotals,
} from "../utils/allocation.js";
import {
  adjustTenderUtilization,
  computeDebitItems,
  findActiveTender,
  findActiveVendor,
} from "../utils/debit.js";
import { round2, isPositive } from "../utils/money.js";
import {
  assertObjectId,
  badRequest,
  notFound,
  runInTransaction,
  sendError,
} from "../utils/http.js";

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

      // Instant payment (optional)
      paymentType,
      paidAmount,
      paymentDate,
      paymentMode,
    } = req.body;

    const isInstant = paymentType === "INSTANT";
    const instantAmount = round2(paidAmount);

    if (!transactionDate) throw badRequest("Transaction date is required");

    if (isInstant) {
      if (!isPositive(instantAmount)) throw badRequest("Invalid payment amount");
      if (!paymentDate) throw badRequest("Payment date is required");
      if (!paymentMode) throw badRequest("Payment mode is required");
    }

    const debit = await runInTransaction(async (session) => {
      await findActiveTender(tenderId, userId, session);
      await findActiveVendor(vendorId, userId, session);

      const totals = await computeDebitItems(items, userId, session);

      /* ---------------- TENDER BUDGET ---------------- */
      await adjustTenderUtilization(tenderId, userId, totals.grandTotal, session);

      /* ---------------- CREATE DEBIT ---------------- */
      const [created] = await DebitTransaction.create(
        [
          {
            ownerId: userId,
            tenderId,
            vendorId,
            items: totals.processedItems,
            totalTaxableAmount: totals.totalTaxableAmount,
            totalCgst: totals.totalCgst,
            totalSgst: totals.totalSgst,
            grandTotal: totals.grandTotal,
            transactionDate,
            referenceNumber,
            notes,
            paidAmount: 0,
            paymentStatus: "UNPAID",
            isInstant,
          },
        ],
        { session },
      );

      /* ---------------- INSTANT PAYMENT ---------------- */
      if (isInstant) {
        const [credit] = await CreditTransaction.create(
          [
            {
              ownerId: userId,
              vendorId,
              tenderId,
              paymentDate: new Date(paymentDate),
              paymentMode,
              totalPaidAmount: instantAmount,
              allocatedAmount: 0,
              unallocatedAmount: instantAmount,
              isInstant: true,
              sourceDebitId: created._id,
            },
          ],
          { session },
        );

        // The instant payment pays THIS debit first.
        const amount = round2(Math.min(instantAmount, created.grandTotal));

        if (isPositive(amount)) {
          created.paidAmount = amount;
          setDebitStatus(created);
          await created.save({ session });

          await createAllocation({ credit, debit: created, amount, session });

          credit.allocatedAmount = amount;
          syncCreditTotals(credit);
          await credit.save({ session });
        }
      }

      /* ---------------- FIFO MATCHING ----------------
         Spends any leftover instant money and any older unallocated
         payments of this vendor on open debits (oldest first). */
      await reallocateVendorCredits(userId, vendorId, session);

      return DebitTransaction.findById(created._id).session(session);
    });

    res.status(201).json({
      message: "Debit transaction created successfully",
      debit,
    });
  } catch (err) {
    sendError(res, err, "Failed to record debit transaction");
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

//
// 🔹 GET OPEN DEBITS
//
TransactionApp.get("/debit/open", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { vendorId, tenderId, itemId } = req.query;

    if (!vendorId && !tenderId && !itemId) {
      return res.status(400).json({
        message: "At least one filter is required",
      });
    }

    const query = { ownerId: userId };

    if (vendorId) query.vendorId = vendorId;
    if (tenderId) query.tenderId = tenderId;
    if (itemId) query["items.itemId"] = itemId;

    const transactions = await DebitTransaction.find(query)
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .sort({ transactionDate: -1 });

    const openDebits = transactions.filter((tx) => {
      return isPositive(tx.grandTotal - (tx.paidAmount || 0));
    });

    res.json(openDebits);
  } catch (err) {
    console.error("Open debit fetch error:", err);
    res.status(500).json({
      message: "Failed to fetch open debit transactions",
    });
  }
});

//
// 🔹 GET SINGLE DEBIT
//
TransactionApp.get("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID",
      });
    }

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

//
// 🔹 EDIT DEBIT TRANSACTION
//
// Strategy: release every payment currently applied to this debit, apply the
// edit (amounts, tender, vendor), then re-run FIFO matching for the affected
// vendor(s). This keeps debit.paidAmount, credit balances and allocations in
// sync no matter what changed.
//
TransactionApp.put("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    const { tenderId, vendorId, items, notes, transactionDate, referenceNumber } =
      req.body;

    assertObjectId(id, "transaction ID");
    if (!transactionDate) throw badRequest("Transaction date is required");

    const debit = await runInTransaction(async (session) => {
      const existing = await DebitTransaction.findOne({
        _id: id,
        ownerId: userId,
      }).session(session);

      if (!existing) throw notFound("Debit not found");
      if (existing.isInstant) {
        throw badRequest("Instant transactions cannot be edited");
      }

      const oldTenderId = String(existing.tenderId);
      const oldVendorId = String(existing.vendorId);
      const oldTotal = existing.grandTotal;

      const tenderChanged = oldTenderId !== String(tenderId);
      const vendorChanged = oldVendorId !== String(vendorId);

      // Same tender may stay even if it was since completed; a new tender must be active.
      if (tenderChanged) {
        await findActiveTender(tenderId, userId, session);
      } else {
        assertObjectId(tenderId, "tender ID");
      }
      await findActiveVendor(vendorId, userId, session);

      const totals = await computeDebitItems(items, userId, session);

      /* ---------------- 1. RELEASE CURRENT PAYMENTS ---------------- */
      const allocations = await PaymentAllocation.find({
        debitTransactionId: existing._id,
      }).session(session);

      // Credits get their money back; the debit is reset to 0 below.
      await reverseAllocations(allocations, session, { adjustDebits: false });
      existing.paidAmount = 0;

      /* ---------------- 2. TENDER BUDGETS ---------------- */
      if (tenderChanged) {
        await adjustTenderUtilization(oldTenderId, userId, -oldTotal, session);
        await adjustTenderUtilization(tenderId, userId, totals.grandTotal, session);
      } else {
        await adjustTenderUtilization(
          tenderId,
          userId,
          totals.grandTotal - oldTotal,
          session,
        );
      }

      /* ---------------- 3. SAVE DEBIT ---------------- */
      existing.tenderId = tenderId;
      existing.vendorId = vendorId;
      existing.items = totals.processedItems;
      existing.totalTaxableAmount = totals.totalTaxableAmount;
      existing.totalCgst = totals.totalCgst;
      existing.totalSgst = totals.totalSgst;
      existing.grandTotal = totals.grandTotal;
      existing.transactionDate = transactionDate;
      existing.referenceNumber = referenceNumber;
      existing.notes = notes;

      setDebitStatus(existing);
      await existing.save({ session });

      /* ---------------- 4. RE-MATCH PAYMENTS ---------------- */
      await reallocateVendorCredits(userId, vendorId, session);
      if (vendorChanged) {
        await reallocateVendorCredits(userId, oldVendorId, session);
      }

      return DebitTransaction.findById(existing._id).session(session);
    });

    res.json({
      message: "Debit updated successfully",
      debit,
    });
  } catch (err) {
    sendError(res, err, "Failed to update debit");
  }
});

//
// 🔹 DELETE DEBIT TRANSACTION
//
// - Instant payments created from this debit are deleted, and every allocation
//   they made (including leftover money spent on OTHER debits) is reversed.
// - Normal payments get their money back.
// - The debit is deleted BEFORE re-matching, so freed money can never be
//   matched back onto the debit being removed.
//
TransactionApp.delete("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    assertObjectId(id, "transaction ID");

    await runInTransaction(async (session) => {
      const transaction = await DebitTransaction.findOne({
        _id: id,
        ownerId: userId,
      }).session(session);

      if (!transaction) throw notFound("Transaction not found");

      /* ---------------- 1. INSTANT CREDITS FROM THIS DEBIT ---------------- */
      const instantCredits = await CreditTransaction.find({
        ownerId: userId,
        isInstant: true,
        sourceDebitId: transaction._id,
      }).session(session);

      const instantIds = new Set(instantCredits.map((c) => String(c._id)));

      if (instantIds.size) {
        const instantAllocations = await PaymentAllocation.find({
          creditTransactionId: { $in: [...instantIds] },
        }).session(session);

        // Debits they paid lose that money (this debit is deleted anyway);
        // the credits themselves are deleted, so don't touch them.
        const onOtherDebits = instantAllocations.filter(
          (a) => String(a.debitTransactionId) !== String(transaction._id),
        );
        await reverseAllocations(onOtherDebits, session, { adjustCredits: false });

        await PaymentAllocation.deleteMany(
          { creditTransactionId: { $in: [...instantIds] } },
          { session },
        );
        await CreditTransaction.deleteMany(
          { _id: { $in: [...instantIds] } },
          { session },
        );
      }

      /* ---------------- 2. NORMAL CREDITS ON THIS DEBIT ---------------- */
      const remainingAllocations = await PaymentAllocation.find({
        debitTransactionId: transaction._id,
      }).session(session);

      // Give money back to the credits; no need to update the debit.
      await reverseAllocations(remainingAllocations, session, {
        adjustDebits: false,
      });

      /* ---------------- 3. TENDER + DELETE ---------------- */
      await adjustTenderUtilization(
        transaction.tenderId,
        userId,
        -transaction.grandTotal,
        session,
      );

      await DebitTransaction.deleteOne({ _id: transaction._id }, { session });

      /* ---------------- 4. RE-MATCH ---------------- */
      // Freed credit money goes to other open debits; debits that lost an
      // instant payment's leftover can be paid by other credits.
      await reallocateVendorCredits(userId, transaction.vendorId, session);
    });

    res.json({
      message:
        "Debit deleted successfully (instant credits removed, normal credits restored)",
    });
  } catch (err) {
    sendError(res, err, "Failed to delete transaction safely");
  }
});

export default TransactionApp;

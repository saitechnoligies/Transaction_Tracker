/**
 * Payment allocation engine.
 *
 * Invariants this module maintains (inside one MongoDB transaction):
 *   debit.paidAmount        = sum of PaymentAllocation.paidAmount for that debit
 *   credit.allocatedAmount  = sum of PaymentAllocation.paidAmount for that credit
 *   credit.unallocatedAmount = credit.totalPaidAmount - credit.allocatedAmount
 *
 * Every route that changes debits, credits or allocations must go through
 * these helpers so the three numbers never drift apart.
 */
import DebitTransaction from "../models/DebitTransactionSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";
import Contact from "../models/ContactSchema.js";
import Tender from "../models/TenderSchema.js";
import { round2, gt, gte, isPositive } from "./money.js";

/* ------------------------------------------------------------------ */
/* Status / totals                                                     */
/* ------------------------------------------------------------------ */

export function setDebitStatus(debit) {
  debit.paidAmount = round2(Math.max(debit.paidAmount || 0, 0));

  if (gte(debit.paidAmount, debit.grandTotal) && isPositive(debit.grandTotal)) {
    debit.paymentStatus = "PAID";
  } else if (isPositive(debit.paidAmount)) {
    debit.paymentStatus = "PARTIALLY_PAID";
  } else {
    debit.paymentStatus = "UNPAID";
  }
}

export function syncCreditTotals(credit) {
  credit.allocatedAmount = round2(Math.max(credit.allocatedAmount || 0, 0));
  credit.unallocatedAmount = round2(
    Math.max(credit.totalPaidAmount - credit.allocatedAmount, 0),
  );
}

/* ------------------------------------------------------------------ */
/* Allocation records                                                  */
/* ------------------------------------------------------------------ */

/** Small per-request cache so snapshots don't re-query the same vendor/tender. */
export function createSnapshotCache() {
  return { vendors: new Map(), tenders: new Map() };
}

async function lookupName(map, Model, id, field, session) {
  if (!id) return "";
  const key = String(id);
  if (!map.has(key)) {
    const doc = await Model.findById(id).select(field).session(session);
    map.set(key, doc?.[field] || "");
  }
  return map.get(key);
}

/** Creates one PaymentAllocation with an immutable snapshot of the debit. */
export async function createAllocation({ credit, debit, amount, session, cache }) {
  const snapshotCache = cache || createSnapshotCache();

  // Sequential on purpose: a transaction session must not run parallel operations.
  const vendorName = await lookupName(
    snapshotCache.vendors, Contact, debit.vendorId, "name", session,
  );
  const workName = await lookupName(
    snapshotCache.tenders, Tender, debit.tenderId, "workName", session,
  );

  const [allocation] = await PaymentAllocation.create(
    [
      {
        creditTransactionId: credit._id,
        debitTransactionId: debit._id,
        paidAmount: round2(amount),

        debitItems: debit.items.map((i) => ({
          itemName: i.itemName,
          quantity: i.quantity,
          price: i.price,
          grandTotal: i.grandTotal,
        })),
        debitGrandTotal: debit.grandTotal,
        debitDate: debit.transactionDate,
        debitVendorName: vendorName,
        debitWorkName: workName,
      },
    ],
    { session },
  );

  return allocation;
}

/**
 * Undoes allocations and deletes them.
 *
 * adjustDebits  – subtract the amounts from each debit's paidAmount
 * adjustCredits – give the amounts back to each credit (unallocated)
 *
 * Turn one side off when that document is about to be deleted or fully
 * reset anyway, so we don't write to it for nothing.
 */
export async function reverseAllocations(
  allocations,
  session,
  { adjustDebits = true, adjustCredits = true } = {},
) {
  if (!allocations.length) return;

  const debitDeltas = new Map();
  const creditDeltas = new Map();

  for (const a of allocations) {
    const d = String(a.debitTransactionId);
    const c = String(a.creditTransactionId);
    debitDeltas.set(d, round2((debitDeltas.get(d) || 0) + a.paidAmount));
    creditDeltas.set(c, round2((creditDeltas.get(c) || 0) + a.paidAmount));
  }

  if (adjustDebits) {
    const debits = await DebitTransaction.find({
      _id: { $in: [...debitDeltas.keys()] },
    }).session(session);

    for (const debit of debits) {
      debit.paidAmount = round2(debit.paidAmount - debitDeltas.get(String(debit._id)));
      setDebitStatus(debit);
      await debit.save({ session });
    }
  }

  if (adjustCredits) {
    const credits = await CreditTransaction.find({
      _id: { $in: [...creditDeltas.keys()] },
    }).session(session);

    for (const credit of credits) {
      credit.allocatedAmount = round2(
        credit.allocatedAmount - creditDeltas.get(String(credit._id)),
      );
      syncCreditTotals(credit);
      await credit.save({ session });
    }
  }

  await PaymentAllocation.deleteMany(
    { _id: { $in: allocations.map((a) => a._id) } },
    { session },
  );
}

/* ------------------------------------------------------------------ */
/* FIFO matching                                                       */
/* ------------------------------------------------------------------ */

/**
 * Spends a credit's unallocated money on the vendor's open debits, oldest first.
 * A credit without a vendor is never auto-allocated (it would otherwise match
 * every vendor's debits).
 */
export async function autoAllocatePayments(credit, session, cache) {
  if (!credit.vendorId) return;

  // Self-heal: always derive unallocated from total - allocated.
  syncCreditTotals(credit);

  let remaining = credit.unallocatedAmount;
  if (!isPositive(remaining)) {
    await credit.save({ session });
    return;
  }

  const snapshotCache = cache || createSnapshotCache();

  const openDebits = await DebitTransaction.find({
    ownerId: credit.ownerId,
    vendorId: credit.vendorId,
    paymentStatus: { $ne: "PAID" },
  })
    .sort({ transactionDate: 1, createdAt: 1 })
    .session(session);

  for (const debit of openDebits) {
    if (!isPositive(remaining)) break;

    const outstanding = round2(debit.grandTotal - debit.paidAmount);
    if (!isPositive(outstanding)) {
      // Status was stale (e.g. float noise) – fix it and move on.
      setDebitStatus(debit);
      await debit.save({ session });
      continue;
    }

    const amount = round2(Math.min(outstanding, remaining));

    debit.paidAmount = round2(debit.paidAmount + amount);
    setDebitStatus(debit);
    await debit.save({ session });

    await createAllocation({ credit, debit, amount, session, cache: snapshotCache });

    credit.allocatedAmount = round2(credit.allocatedAmount + amount);
    remaining = round2(remaining - amount);
  }

  if (gt(credit.allocatedAmount, credit.totalPaidAmount)) {
    throw new Error("CRITICAL: Over allocation detected");
  }

  syncCreditTotals(credit);
  await credit.save({ session });
}

/**
 * Re-runs FIFO matching for every credit of a vendor that still has money left,
 * oldest payment first. Call this after anything frees up debit balance or
 * credit balance for that vendor.
 */
export async function reallocateVendorCredits(ownerId, vendorId, session) {
  if (!vendorId) return;

  const credits = await CreditTransaction.find({
    ownerId,
    vendorId,
    unallocatedAmount: { $gt: 0 },
    status: { $nin: ["FAILED", "REVERSED"] },
  })
    .sort({ paymentDate: 1, createdAt: 1 })
    .session(session);

  const cache = createSnapshotCache();
  for (const credit of credits) {
    await autoAllocatePayments(credit, session, cache);
  }
}

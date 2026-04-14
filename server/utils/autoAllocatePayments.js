import DebitTransaction from "../models/DebitTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";

export async function autoAllocatePayments(credit, session) {
  // 🛑 Nothing to allocate
  if (!credit.unallocatedAmount || credit.unallocatedAmount <= 0) return;

  let remaining = credit.unallocatedAmount;

  const openDebits = await DebitTransaction.find({
    vendorId: credit.vendorId,
    ownerId: credit.ownerId,
    paymentStatus: { $ne: "PAID" },
  })
    .sort({ transactionDate: 1 })
    .session(session);

  for (const debit of openDebits) {
    if (remaining <= 0) break;

    // 🔒 Always re-fetch inside transaction (prevents stale data issues)
    const freshDebit = await DebitTransaction.findById(debit._id).session(
      session,
    );
    if (!freshDebit) continue;

    const outstanding = freshDebit.grandTotal - freshDebit.paidAmount;

    // ✅ Skip invalid or already settled
    if (outstanding <= 0) continue;

    const allocate = Math.min(outstanding, remaining);

    // -----------------------------
    // 🔄 Update Debit (safe update)
    // -----------------------------
    freshDebit.paidAmount += allocate;

    if (freshDebit.paidAmount >= freshDebit.grandTotal) {
      freshDebit.paymentStatus = "PAID";
      freshDebit.paidAmount = freshDebit.grandTotal; // clamp
    } else if (freshDebit.paidAmount > 0) {
      freshDebit.paymentStatus = "PARTIALLY_PAID";
    } else {
      freshDebit.paymentStatus = "UNPAID";
    }

    await freshDebit.save({ session });

    // -----------------------------
    // 📸 SNAPSHOT (IMMUTABLE DATA)
    // -----------------------------
    await PaymentAllocation.create(
      [
        {
          creditTransactionId: credit._id,
          debitTransactionId: freshDebit._id,
          paidAmount: allocate,

          // Snapshot fields
          debitItems: freshDebit.items.map((i) => ({
            itemName: i.itemName,
            quantity: i.quantity,
            price: i.price,
            grandTotal: i.grandTotal,
          })),
          debitGrandTotal: freshDebit.grandTotal,
          debitDate: freshDebit.transactionDate,
          debitVendorName: freshDebit.vendorId?.toString(), // or populate name
          debitWorkName: "", // optional
        },
      ],
      { session },
    );

    // -----------------------------
    // 💰 Update Credit (STRICT SAFE)
    // -----------------------------
    credit.allocatedAmount += allocate;
    remaining -= allocate;
  }

  // -----------------------------
  // 🧠 FINAL CONSISTENCY CHECK
  // -----------------------------
  if (credit.allocatedAmount > credit.totalPaidAmount) {
    throw new Error("CRITICAL: Over allocation detected");
  }

  // Always recompute instead of subtracting blindly
  credit.unallocatedAmount = Math.max(
    credit.totalPaidAmount - credit.allocatedAmount,
    0,
  );

  await credit.save({ session });
}

import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },

    // Context (optional, based on UI selection)
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact" },
    tenderId: { type: mongoose.Schema.Types.ObjectId, ref: "Tender" },
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },

    paymentDate: {
      type: Date,
      required: true,
    },

    paymentMode: {
      type: String,
      enum: ["CASH", "UPI", "BANK", "CHEQUE"],
      required: true,
    },

    status: {
      type: String,
      enum: ["COMPLETED", "PENDING", "FAILED", "REVERSED"],
      default: "COMPLETED",
      index: true,
    },

    referenceNo: String,
    notes: String,

    totalPaidAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    allocatedAmount: {
      type: Number,
      default: 0,
    },

    unallocatedAmount: {
      type: Number,
      default: function () {
        return this.totalPaidAmount;
      },
    },

    isInstant: {
      type: Boolean,
      default: false,
    },

    sourceDebitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DebitTransaction",
      index: true, // 🔥 helps delete queries faster
    },
  },
  { timestamps: true },
);

const CreditTransaction = mongoose.model(
  "CreditTransaction",
  creditTransactionSchema,
);
export default CreditTransaction;

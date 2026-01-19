import mongoose from "mongoose";

const debitTransactionSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String, // Clerk userId
      required: true,
      index: true,
    },

    // 🔗 Relations
    tenderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tender",
      required: true,
    },

    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      required: true,
    },

    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },

    // 📦 Item snapshot (important!)
    itemName: String,
    unit: String,

    // 💰 Pricing
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    taxPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    // 📊 Calculations (stored for audit)
    taxableAmount: Number,
    cgst: Number,
    sgst: Number,
    grandTotal: Number,

    transactionDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PARTIALLY_PAID", "PAID"],
      default: "UNPAID",
      index: true,
    },

    notes: String,
  },
  { timestamps: true },
);
const DebitTransaction = mongoose.model(
  "DebitTransaction",
  debitTransactionSchema,
);
export default DebitTransaction;

import mongoose from "mongoose";
import debitItemSchema from "./debitItemSchema.js";
import { round2 } from "../utils/money.js";

const debitTransactionSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },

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
    referenceNumber: {
      type: String,
      trim: true,
      index: true,
    },

    // 🔥 Multiple items here
    items: {
      type: [debitItemSchema],
      validate: [(val) => val.length > 0, "At least one item required"],
    },

    // 🔥 Transaction totals (whole invoice)
    totalTaxableAmount: { type: Number, required: true },
    totalCgst: { type: Number, required: true },
    totalSgst: { type: Number, required: true },
    grandTotal: { type: Number, required: true },

    transactionDate: {
      type: Date,
      required: true,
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

    isInstant: {
      type: Boolean,
      default: false,
      index: true, // 🔥 ADD THIS
    },

    notes: String,
  },
  { timestamps: true },
);

debitTransactionSchema.pre("save", function () {
  this.paidAmount = round2(Math.max(this.paidAmount || 0, 0));
  this.grandTotal = round2(this.grandTotal);

  if (this.paidAmount >= this.grandTotal && this.grandTotal > 0) {
    this.paymentStatus = "PAID";
  } else if (this.paidAmount > 0) {
    this.paymentStatus = "PARTIALLY_PAID";
  } else {
    this.paymentStatus = "UNPAID";
  }
});

const DebitTransaction = mongoose.model(
  "DebitTransaction",
  debitTransactionSchema,
);

export default DebitTransaction;

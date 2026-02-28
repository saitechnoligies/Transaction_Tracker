import mongoose from "mongoose";

const paymentAllocationSchema = new mongoose.Schema(
  {
    creditTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CreditTransaction",
      required: true,
      index: true,
    },

    debitTransactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DebitTransaction",
      required: true,
      index: true,
    },

    paidAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    // 🔒 SNAPSHOTS (IMPORTANT)
    debitItems: [
      {
        itemName: String,
        quantity: Number,
        price: Number,
        grandTotal: Number,
      },
    ],
    debitGrandTotal: Number,
    debitDate: Date,
    debitVendorName: String,
    debitWorkName: String,
  },
  { timestamps: true },
);

const PaymentAllocation = mongoose.model(
  "PaymentAllocation",
  paymentAllocationSchema,
);

export default PaymentAllocation;

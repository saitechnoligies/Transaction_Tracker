import mongoose from "mongoose";

const debitItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: false,
    },

    isCustomItem: {
      type: Boolean,
      default: false,
    },

    itemName: { type: String, required: true },
    unit: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0.01 },
    taxPercentage: { type: Number, required: true, min: 0, max: 100 },

    taxableAmount: { type: Number, required: true },
    cgst: { type: Number, required: true },
    sgst: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
  },
  { _id: false },
);

// ✅ Export ONLY schema
export default debitItemSchema;

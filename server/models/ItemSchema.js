import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String, // Clerk userId
      required: true,
      index: true,
    },

    // Basic Info
    itemName: {
      type: String,
      required: true,
      trim: true,
    },

    itemCode: {
      type: String,
      uppercase: true,
      trim: true,
    },

    unit: {
      type: String,
      required: true,
    },

    // Pricing
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    taxPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

/**
 * ❗ Prevent duplicate item codes per user
 */

const Item = mongoose.model("Item", itemSchema);
export default Item;

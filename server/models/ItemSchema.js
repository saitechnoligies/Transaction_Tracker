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
      required: true,
      uppercase: true,
      trim: true,
    },

    unit: {
      type: String,
      enum: ["piece", "kg", "litre", "meter", "box"],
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
itemSchema.index({ ownerId: 1, itemCode: 1 }, { unique: true });

const Item = mongoose.model("Item", itemSchema);
export default Item;

import mongoose from "mongoose";
import { round2, gt } from "../utils/money.js";

const tenderSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String, // Clerk userId
      required: true,
      index: true,
    },

    // 🔹 Tender Information
    department: { type: String, required: true },
    tenderNoticeNo: { type: String, required: true },
    workName: { type: String, required: true },
    placeOfWork: { type: String, required: true },
    tenderDate: { type: Date, required: true },
    tendererName: { type: String, required: true },

    // 🔹 Financials
    tenderValue: { type: Number, required: true, min: 0 },
    tenderPercentage: { type: Number, required: true, min: 0 },
    workValue: { type: Number, required: true, min: 0 },

    // Tracks actual utilized amount
    amountUtilized: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 🔹 Status (SYSTEM CONTROLLED)
    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED"],
      default: "ACTIVE",
      index: true,
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },

    completedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

// ✅ Virtual Field: Balance (NOT stored in DB)
tenderSchema.virtual("balance").get(function () {
  return this.workValue - this.amountUtilized;
});

// ✅ Ensure virtuals are included in API responses
tenderSchema.set("toJSON", { virtuals: true });
tenderSchema.set("toObject", { virtuals: true });

// ✅ Prevent over-utilization before saving
tenderSchema.pre("save", function () {
  this.amountUtilized = round2(this.amountUtilized);
  if (gt(this.amountUtilized, this.workValue)) {
    throw new Error("Amount utilized cannot exceed work value");
  }
});

const Tender = mongoose.model("Tender", tenderSchema);
export default Tender;

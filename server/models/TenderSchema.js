import mongoose from "mongoose";

const tenderSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String, // Clerk userId
      required: true,
      index: true,
    },

    // Tender Info
    department: { type: String, required: true },
    tenderNoticeNo: { type: String, required: true },
    workName: { type: String, required: true },
    placeOfWork: { type: String, required: true },
    tenderDate: { type: Date, required: true },
    tendererName: { type: String, required: true },

    // Financials
    tenderValue: { type: Number, required: true },
    tenderPercentage: { type: Number, required: true },
    workValue: { type: Number, required: true },
    balance: { type: Number, required: true },

    // Status (SYSTEM CONTROLLED)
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

const Tender = mongoose.model("Tender", tenderSchema);
export default Tender;

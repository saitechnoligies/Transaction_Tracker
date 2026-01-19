import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    // 🔐 Ownership (Clerk userId)
    ownerId: {
      type: String,
      required: true,
      index: true,
    },

    // 📌 Basic Information
    name: {
      type: String,
      required: true,
      trim: true,
    },

    contactType: {
      type: String,
      enum: ["Vendor", "Client", "Contractor"],
      required: true,
    },

    phone: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    // 🧾 Tax & Identity
    gstin: {
      type: String,
      uppercase: true,
      match: /^[0-9A-Z]{15}$/,
    },

    pan: {
      type: String,
      uppercase: true,
      match: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
    },

    aadhaar: {
      type: String,
      match: /^[0-9]{12}$/,
    },

    // 🏠 Address
    address: {
      type: String,
      required: true,
    },

    // 📝 Notes
    notes: String,

    // 🔄 Status
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

/**
 * ❗ Prevent duplicates PER USER
 */
contactSchema.index({ ownerId: 1, email: 1 }, { unique: true, sparse: true });
contactSchema.index({ ownerId: 1, phone: 1 }, { unique: true });

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;

import express from "express";
import { requireAuth } from "@clerk/express";
import mongoose from "mongoose";
import Contact from "../models/ContactSchema.js";
import DebitTransaction from "../models/DebitTransactionSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";

const ContactApp = express.Router();

/**
 * ➕ Create new contact
 */
ContactApp.post("/newcontact", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    // ❗ Never trust client for ownership
    const { ownerId, ...safeBody } = req.body;

    const contact = await Contact.create({
      ...safeBody,
      ownerId: userId,
    });

    res.status(201).json(contact);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "Contact with same email or phone already exists",
      });
    }

    console.error("Create contact error:", err);
    res.status(500).json({ message: "Failed to create contact" });
  }
});

/**
 * 📄 Get all contacts (only logged-in user's)
 */
ContactApp.get("/", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const contacts = await Contact.find({
      ownerId: userId,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.json(contacts);
  } catch (err) {
    console.error("Fetch contacts error:", err);
    res.status(500).json({ message: "Failed to fetch contacts" });
  }
});

/**
 * 📄 Get single contact
 */
ContactApp.get("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const contact = await Contact.findOne({
      _id: req.params.id,
      ownerId: userId,
    });

    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    res.json(contact);
  } catch (err) {
    console.error("Fetch contact error:", err);
    res.status(500).json({ message: "Failed to fetch contact" });
  }
});

/**
 * ✏️ Update contact
 */
ContactApp.put("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    // ❗ Prevent ownership tampering
    const { ownerId, _id, ...safeBody } = req.body;

    // A blank email means "remove the email" (stored as no email, never "").
    const update = { $set: safeBody };
    if (typeof safeBody.email === "string" && safeBody.email.trim() === "") {
      delete safeBody.email;
      update.$unset = { email: 1 };
    }

    const contact = await Contact.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      update,
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    res.json(contact);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "Contact with same email or phone already exists",
      });
    }
    console.error("Update contact error:", err);
    res.status(500).json({ message: "Failed to update contact" });
  }
});

/**
 * ❌ Hard delete contact
 */
ContactApp.delete("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid contact ID" });
    }

    const contact = await Contact.findOne({ _id: req.params.id, ownerId: userId });
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    // A contact with debits or payments must not be deleted: those records
    // would be left pointing at nothing (vendor missing in lists and ledgers).
    const [debits, payments] = await Promise.all([
      DebitTransaction.countDocuments({ ownerId: userId, vendorId: contact._id }),
      CreditTransaction.countDocuments({ ownerId: userId, vendorId: contact._id }),
    ]);
    if (debits || payments) {
      return res.status(409).json({
        message: `Can't delete ${contact.name}: it has ${debits} debit(s) and ${payments} payment(s). Delete or move those first.`,
        debits,
        payments,
      });
    }

    await Contact.deleteOne({ _id: contact._id, ownerId: userId });
    res.json({ message: "Contact permanently deleted" });
  } catch (err) {
    console.error("Delete contact error:", err);
    res.status(500).json({ message: "Failed to delete contact" });
  }
});

export default ContactApp;

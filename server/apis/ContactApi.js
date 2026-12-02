import express from "express";
import { requireAuth } from "@clerk/express";
import Contact from "../models/ContactSchema.js";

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

    const contact = await Contact.findOneAndDelete({
      _id: req.params.id,
      ownerId: userId,
    });

    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }

    res.json({ message: "Contact permanently deleted" });
  } catch (err) {
    console.error("Delete contact error:", err);
    res.status(500).json({ message: "Failed to delete contact" });
  }
});

export default ContactApp;

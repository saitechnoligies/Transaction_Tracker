import express from "express";
import { requireAuth } from "@clerk/express";
import Tender from "../models/TenderSchema.js";

const TenderApp = express.Router();

/**
 * ➕ Create new tender
 * Status = ACTIVE (system controlled)
 */
TenderApp.post("/newtender", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const {
      department,
      tenderNoticeNo,
      workName,
      placeOfWork,
      tenderDate,
      tendererName,
      tenderValue,
      tenderPercentage,
    } = req.body;

    // Calculate securely on backend
    const workValue = (tenderValue * (100 - tenderPercentage)) / 100;

    const tender = await Tender.create({
      ownerId: userId,
      department,
      tenderNoticeNo,
      workName,
      placeOfWork,
      tenderDate,
      tendererName,
      tenderValue,
      tenderPercentage,
      workValue,
      balance: workValue,
      status: "ACTIVE",
    });

    res.status(201).json(tender);
  } catch (err) {
    console.error("Create tender error:", err);
    res.status(500).json({ message: "Failed to create tender" });
  }
});

/**
 * 📄 Get all tenders (user owned)
 */
TenderApp.get("/", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const tenders = await Tender.find({ ownerId: userId }).sort({
      createdAt: -1,
    });

    res.json(tenders);
  } catch (err) {
    console.error("Fetch tenders error:", err);
    res.status(500).json({ message: "Failed to fetch tenders" });
  }
});

/**
 * 📄 Get single tender
 */
TenderApp.get("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const tender = await Tender.findOne({
      _id: req.params.id,
      ownerId: userId,
    });

    if (!tender) {
      return res.status(404).json({ message: "Tender not found" });
    }

    res.json(tender);
  } catch (err) {
    console.error("Fetch tender error:", err);
    res.status(500).json({ message: "Failed to fetch tender" });
  }
});

/**
 * ✏️ Update tender details (NOT status)
 */
TenderApp.put("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    // ❗ Do NOT allow status manipulation here
    const { status, ownerId, completedAt, ...safeBody } = req.body;

    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      safeBody,
      {   returnDocument: "after", runValidators: true },
    );

    if (!tender) {
      return res.status(404).json({ message: "Tender not found" });
    }

    res.json(tender);
  } catch (err) {
    console.error("Update tender error:", err);
    res.status(500).json({ message: "Failed to update tender" });
  }
});

/**
 * ✅ Mark tender as completed (business action)
 */
TenderApp.patch("/:id/complete", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId, status: "ACTIVE" },
      { status: "COMPLETED", completedAt: new Date() },
  { returnDocument: "after" }
    );

    if (!tender) {
      return res.status(404).json({
        message: "Tender not found or already completed",
      });
    }

    res.json(tender);
  } catch (err) {
    console.error("Complete tender error:", err);
    res.status(500).json({ message: "Failed to complete tender" });
  }
});

TenderApp.patch("/:id/reopen", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId, status: "COMPLETED" },
      { status: "ACTIVE", completedAt: null },
      { returnDocument: "after" },
    );

    if (!tender) {
      return res.status(404).json({
        message: "Tender not found or already active",
      });
    }

    res.json(tender);
  } catch (err) {
    console.error("Reopen tender error:", err);
    res.status(500).json({ message: "Failed to reopen tender" });
  }
});

/**
 * ❌ Soft delete / archive tender
 */
TenderApp.delete("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      { isArchived: true },
      { returnDocument: "after" },
    );

    if (!tender) {
      return res.status(404).json({ message: "Tender not found" });
    }

    res.json({ message: "Tender archived successfully" });
  } catch (err) {
    console.error("Delete tender error:", err);
    res.status(500).json({ message: "Failed to archive tender" });
  }
});

export default TenderApp;

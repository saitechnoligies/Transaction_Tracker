import express from "express";
import { requireAuth } from "@clerk/express";
import Tender from "../models/TenderSchema.js";
import { round2 } from "../utils/money.js";

const TenderApp = express.Router();

/** Tender fields a user may clear on edit. */
const OPTIONAL_FIELDS = ["emd1", "emd1_5", "fsd", "mbookNumber", "chequeMeasureDate", "liabilityPeriodEnd"];

/** Work value = tender value minus the tender percentage, rounded to paise. */
function calcWorkValue(tenderValue, tenderPercentage) {
  return round2(
    (Number(tenderValue) * (100 - Number(tenderPercentage))) / 100,
  );
}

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
      emd1,
      emd1_5,
      fsd,
      mbookNumber,
      chequeMeasureDate,
      liabilityPeriodEnd,
    } = req.body;

    // Calculate securely on backend (rounded to paise)
    const workValue = calcWorkValue(tenderValue, tenderPercentage);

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
      emd1,
      emd1_5,
      fsd,
      mbookNumber,
      chequeMeasureDate,
      liabilityPeriodEnd,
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

    // ❗ Do NOT allow status or spend manipulation here.
    // amountUtilized is maintained only by debit create/edit/delete.
    const {
      status,
      ownerId,
      completedAt,
      amountUtilized,
      isArchived,
      ...safeBody
    } = req.body;

    const current = await Tender.findOne({
      _id: req.params.id,
      ownerId: userId,
    }).select("amountUtilized tenderValue tenderPercentage");

    if (!current) {
      return res.status(404).json({ message: "Tender not found" });
    }

    // workValue is always derived on the server, never taken from the client,
    // and only recalculated when the tender value or percentage really changes:
    // editing anything else keeps the stored figure (many are whole rupees).
    delete safeBody.workValue;
    delete safeBody.balance;
    const changed = (key) =>
      safeBody[key] !== undefined && Number(safeBody[key]) !== Number(current[key]);
    if (changed("tenderValue") || changed("tenderPercentage")) {
      safeBody.workValue = calcWorkValue(
        safeBody.tenderValue ?? current.tenderValue,
        safeBody.tenderPercentage ?? current.tenderPercentage,
      );
    }

    // Optional fields sent as null are cleared (the edit form sends null for
    // a field emptied by the user).
    const update = { $set: {}, $unset: {} };
    for (const [key, value] of Object.entries(safeBody)) {
      if (value === null && OPTIONAL_FIELDS.includes(key)) update.$unset[key] = 1;
      else if (value !== null) update.$set[key] = value;
    }
    if (!Object.keys(update.$unset).length) delete update.$unset;
    if (!Object.keys(update.$set).length) delete update.$set;
    if (!update.$set && !update.$unset) {
      return res.json(await Tender.findById(current._id)); // nothing to change
    }

    if (safeBody.workValue !== undefined) {
      if (safeBody.workValue < current.amountUtilized) {
        return res.status(400).json({
          message: `Work value cannot be lower than the amount already utilized (${current.amountUtilized})`,
        });
      }
    }

    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      update,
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

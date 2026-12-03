import express from "express";
import { requireAuth } from "@clerk/express";
import Tender from "../models/TenderSchema.js";
import DebitTransaction from "../models/DebitTransactionSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";
import { round2 } from "../utils/money.js";
import { runInTransaction, sendError, notFound, assertObjectId, HttpError } from "../utils/http.js";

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

    // ?archived=include → all, ?archived=only → archived only, default → hide archived
    const filter = { ownerId: userId };
    if (req.query.archived === "only") filter.isArchived = true;
    else if (req.query.archived !== "include") filter.isArchived = { $ne: true };

    const tenders = await Tender.find(filter).sort({ createdAt: -1 });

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
 * What depends on a tender: decides whether it can be deleted permanently.
 */
async function tenderUsage(tenderId, userId) {
  const debits = await DebitTransaction.find({ ownerId: userId, tenderId }).select("_id grandTotal paidAmount").lean();
  const debitIds = debits.map((d) => d._id);
  const [allocs, linkedPayments] = await Promise.all([
    debitIds.length ? PaymentAllocation.find({ debitTransactionId: { $in: debitIds } }).select("creditTransactionId paidAmount").lean() : [],
    CreditTransaction.countDocuments({ ownerId: userId, tenderId }),
  ]);
  const payments = new Set(allocs.map((a) => String(a.creditTransactionId)));
  return {
    debits: debits.length,
    debitTotal: round2(debits.reduce((s, d) => s + (d.grandTotal || 0), 0)),
    paidOnDebits: round2(allocs.reduce((s, a) => s + (a.paidAmount || 0), 0)),
    paymentsApplied: payments.size,
    paymentsTagged: linkedPayments, // payments that only name this tender
    canDelete: debits.length === 0,
  };
}

TenderApp.get("/:id/usage", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    assertObjectId(req.params.id, "tender ID");
    const tender = await Tender.findOne({ _id: req.params.id, ownerId: userId }).select("_id");
    if (!tender) throw notFound("Tender not found");
    res.json(await tenderUsage(tender._id, userId));
  } catch (err) {
    sendError(res, err, "Failed to check tender usage");
  }
});

/** Archive: hidden from lists, the debit form and ledgers; all records kept. */
TenderApp.patch("/:id/archive", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    assertObjectId(req.params.id, "tender ID");
    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      { $set: { isArchived: true } },
      { returnDocument: "after" },
    );
    if (!tender) throw notFound("Tender not found");
    res.json(tender);
  } catch (err) {
    sendError(res, err, "Failed to archive tender");
  }
});

TenderApp.patch("/:id/unarchive", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    assertObjectId(req.params.id, "tender ID");
    const tender = await Tender.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      { $set: { isArchived: false } },
      { returnDocument: "after" },
    );
    if (!tender) throw notFound("Tender not found");
    res.json(tender);
  } catch (err) {
    sendError(res, err, "Failed to restore tender");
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
 * ❌ Delete a tender permanently — only when no debit uses it.
 * Body must repeat the tender notice number as confirmation.
 * A tender with debits returns 409 with its usage; archive it instead.
 */
TenderApp.delete("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    assertObjectId(req.params.id, "tender ID");

    const result = await runInTransaction(async (session) => {
      const tender = await Tender.findOne({ _id: req.params.id, ownerId: userId }).session(session);
      if (!tender) throw notFound("Tender not found");

      const confirm = String(req.body?.confirmNoticeNo ?? "").trim();
      if (confirm !== String(tender.tenderNoticeNo).trim()) {
        throw new HttpError(400, "Type the tender notice number exactly to confirm deletion");
      }

      const debits = await DebitTransaction.countDocuments({ ownerId: userId, tenderId: tender._id }).session(session);
      if (debits > 0) {
        const err = new HttpError(409, `This tender has ${debits} debit(s), so it can't be deleted. Archive it instead, or delete its debits first.`);
        err.usage = await tenderUsage(tender._id, userId);
        throw err;
      }

      // Payments that merely name this tender keep their money; only the tag goes.
      const unlinked = await CreditTransaction.updateMany(
        { ownerId: userId, tenderId: tender._id },
        { $unset: { tenderId: 1 } },
        { session },
      );
      await Tender.deleteOne({ _id: tender._id, ownerId: userId }, { session });
      return { workName: tender.workName, paymentsUnlinked: unlinked.modifiedCount };
    });

    res.json({ message: `Tender "${result.workName}" deleted`, ...result });
  } catch (err) {
    if (err.status === 409 && err.usage) return res.status(409).json({ message: err.message, usage: err.usage });
    sendError(res, err, "Failed to delete tender");
  }
});

export default TenderApp;

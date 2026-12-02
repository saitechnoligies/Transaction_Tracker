import Item from "../models/ItemSchema.js";
import Tender from "../models/TenderSchema.js";
import Contact from "../models/ContactSchema.js";
import { round2, gt } from "./money.js";
import { badRequest, notFound, assertObjectId } from "./http.js";

/**
 * Validates line items and computes all amounts server-side.
 * Each amount is rounded to 2 decimals; CGST + SGST always add up to the tax.
 */
export async function computeDebitItems(items, userId, session) {
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest("At least one item is required");
  }

  let totalTaxableAmount = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let grandTotal = 0;

  const processedItems = [];

  for (const i of items) {
    let itemData;

    if (i.itemId) {
      assertObjectId(i.itemId, "item ID");
      const masterItem = await Item.findOne({
        _id: i.itemId,
        ownerId: userId,
        isActive: true,
      }).session(session);

      if (!masterItem) throw badRequest(`Item not found: ${i.itemId}`);

      itemData = {
        itemId: masterItem._id,
        isCustomItem: false,
        itemName: masterItem.itemName,
        unit: masterItem.unit,
      };
    } else {
      if (!i.itemName || !i.unit) {
        throw badRequest("Custom item must include itemName and unit");
      }

      itemData = {
        itemId: null,
        isCustomItem: true,
        itemName: i.itemName,
        unit: i.unit,
      };
    }

    const price = Number(i.price);
    const quantity = Number(i.quantity);
    const taxPercentage = Number(i.taxPercentage) || 0;

    if (!Number.isFinite(price) || price < 0) {
      throw badRequest(`Invalid price for ${itemData.itemName}`);
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw badRequest(`Invalid quantity for ${itemData.itemName}`);
    }
    if (taxPercentage < 0 || taxPercentage > 100) {
      throw badRequest(`Invalid tax % for ${itemData.itemName}`);
    }

    const taxableAmount = round2(price * quantity);
    const taxAmount = round2((taxableAmount * taxPercentage) / 100);
    const cgst = round2(taxAmount / 2);
    const sgst = round2(taxAmount - cgst);
    const itemGrandTotal = round2(taxableAmount + cgst + sgst);

    totalTaxableAmount = round2(totalTaxableAmount + taxableAmount);
    totalCgst = round2(totalCgst + cgst);
    totalSgst = round2(totalSgst + sgst);
    grandTotal = round2(grandTotal + itemGrandTotal);

    processedItems.push({
      ...itemData,
      price,
      quantity,
      taxPercentage,
      taxableAmount,
      cgst,
      sgst,
      grandTotal: itemGrandTotal,
    });
  }

  return { processedItems, totalTaxableAmount, totalCgst, totalSgst, grandTotal };
}

/** Loads an active, non-archived tender owned by the user. */
export async function findActiveTender(tenderId, userId, session) {
  assertObjectId(tenderId, "tender ID");
  const tender = await Tender.findOne({
    _id: tenderId,
    ownerId: userId,
    status: "ACTIVE",
    isArchived: false,
  }).session(session);

  if (!tender) throw badRequest("Tender not found or inactive");
  return tender;
}

/** Loads an active vendor owned by the user. */
export async function findActiveVendor(vendorId, userId, session) {
  assertObjectId(vendorId, "vendor ID");
  const vendor = await Contact.findOne({
    _id: vendorId,
    ownerId: userId,
    isActive: true,
  }).session(session);

  if (!vendor) throw badRequest("Vendor not found");
  return vendor;
}

/**
 * Changes a tender's amountUtilized by `delta`.
 * Increases are checked against workValue; decreases never fail and never go
 * below zero (so removing spend from an over-budget or closed tender works).
 */
export async function adjustTenderUtilization(tenderId, userId, delta, session) {
  const change = round2(delta);
  if (change === 0) return;

  const tender = await Tender.findOne({ _id: tenderId, ownerId: userId }).session(
    session,
  );
  if (!tender) {
    if (change > 0) throw notFound("Tender not found");
    return; // spend being removed from a tender that no longer exists
  }

  const next = round2(tender.amountUtilized + change);

  if (change > 0 && gt(next, tender.workValue)) {
    throw badRequest("Insufficient tender balance");
  }

  // updateOne skips the document pre-save hook, which would otherwise block
  // decreases on a tender that is already over budget.
  await Tender.updateOne(
    { _id: tender._id },
    { $set: { amountUtilized: Math.max(next, 0) } },
    { session },
  );
}

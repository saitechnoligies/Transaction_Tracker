/**
 * Unit tests for money rounding, debit status, credit totals and line-item
 * tax maths. No database needed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { round2, gt, gte } from "../utils/money.js";
import { setDebitStatus, syncCreditTotals } from "../utils/allocation.js";
import { computeDebitItems } from "../utils/debit.js";

test("round2 handles float noise and half-paisa", () => {
  assert.equal(round2(0.1 + 0.2), 0.3);
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2("12.345"), 12.35);
  assert.equal(round2(undefined), 0);
  assert.equal(gte(0.1 + 0.2, 0.3), true);
  assert.equal(gt(100.0000001, 100), false);
});

test("setDebitStatus", () => {
  let d = { paidAmount: 0.1 + 0.2, grandTotal: 0.3 };
  setDebitStatus(d);
  assert.equal(d.paymentStatus, "PAID");

  d = { paidAmount: 50, grandTotal: 100 };
  setDebitStatus(d);
  assert.equal(d.paymentStatus, "PARTIALLY_PAID");

  d = { paidAmount: -5, grandTotal: 100 };
  setDebitStatus(d);
  assert.equal(d.paidAmount, 0);
  assert.equal(d.paymentStatus, "UNPAID");
});

test("syncCreditTotals derives unallocated from total - allocated", () => {
  let c = { totalPaidAmount: 1000, allocatedAmount: 333.333 };
  syncCreditTotals(c);
  assert.equal(c.allocatedAmount, 333.33);
  assert.equal(c.unallocatedAmount, 666.67);

  c = { totalPaidAmount: 100, allocatedAmount: -3 };
  syncCreditTotals(c);
  assert.equal(c.unallocatedAmount, 100);
});

test("computeDebitItems rounds per line and splits tax exactly", async () => {
  const { processedItems, grandTotal } = await computeDebitItems(
    [{ itemName: "Cement", unit: "bag", price: 333.33, quantity: 3, taxPercentage: 18 }],
    "user_1",
    null,
  );
  const it = processedItems[0];
  assert.equal(it.taxableAmount, 999.99);
  assert.equal(it.cgst, 90);
  assert.equal(it.sgst, 90);
  assert.equal(it.grandTotal, 1179.99);
  assert.equal(grandTotal, 1179.99);
});

test("computeDebitItems rejects bad input with 400", async () => {
  await assert.rejects(computeDebitItems([], "u", null), /At least one item/);
  await assert.rejects(
    computeDebitItems([{ itemName: "x", unit: "u", price: 1, quantity: 0 }], "u", null),
    (e) => e.status === 400,
  );
  await assert.rejects(
    computeDebitItems([{ itemName: "x", unit: "u", price: -1, quantity: 1 }], "u", null),
    (e) => e.status === 400,
  );
  await assert.rejects(
    computeDebitItems([{ itemName: "x", unit: "u", price: 1, quantity: 1, taxPercentage: 101 }], "u", null),
    (e) => e.status === 400,
  );
});

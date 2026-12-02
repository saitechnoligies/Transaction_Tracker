/**
 * Money helpers – must match server/utils/money.js and
 * server/utils/debit.js#computeDebitItems exactly, so the totals shown in
 * the form are the totals the server saves.
 */

export function round2(value) {
  const n = Number(value) || 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Per-line rounding: taxable, tax, CGST (half) and SGST (rest) are each rounded. */
export function calcLine({ price, quantity, taxPercentage }) {
  const taxableAmount = round2((Number(price) || 0) * (Number(quantity) || 0));
  const taxAmount = round2((taxableAmount * (Number(taxPercentage) || 0)) / 100);
  const cgst = round2(taxAmount / 2);
  const sgst = round2(taxAmount - cgst);
  const grandTotal = round2(taxableAmount + cgst + sgst);
  return { taxableAmount, cgst, sgst, grandTotal };
}

export function calcDebitTotals(items = []) {
  return items.reduce(
    (acc, item) => {
      const line = calcLine(item);
      acc.taxableAmount = round2(acc.taxableAmount + line.taxableAmount);
      acc.cgst = round2(acc.cgst + line.cgst);
      acc.sgst = round2(acc.sgst + line.sgst);
      acc.grandTotal = round2(acc.grandTotal + line.grandTotal);
      return acc;
    },
    { taxableAmount: 0, cgst: 0, sgst: 0, grandTotal: 0 },
  );
}

/** "1,23,456.70" – Indian grouping, always 2 decimals. */
export function formatAmount(value) {
  return round2(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

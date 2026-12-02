/**
 * Money helpers.
 *
 * All amounts are stored as rupees with at most 2 decimals. Raw float math
 * (e.g. 0.1 + 0.2) drifts, so every stored amount goes through round2() and
 * comparisons use these helpers instead of === / > on raw floats.
 */

export function round2(value) {
  const n = Number(value) || 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** a > b, ignoring sub-paisa float noise */
export function gt(a, b) {
  return round2(a) > round2(b);
}

/** a >= b, ignoring sub-paisa float noise */
export function gte(a, b) {
  return round2(a) >= round2(b);
}

export function isPositive(value) {
  return round2(value) > 0;
}

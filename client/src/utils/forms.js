/* Payload helpers for forms (kept out of component files). */

/** Item form → API body with real numbers. */
export function itemPayload(data) {
  return {
    itemName: data.itemName,
    itemCode: data.itemCode || undefined,
    unit: data.unit,
    price: Number(data.price) || 0,
    taxPercentage: Number(data.taxPercentage) || 0,
    discount: Number(data.discount) || 0,
  };
}

export const ITEM_FIELDS = ["itemName", "itemCode", "unit", "price", "taxPercentage", "discount"];

export const TENDER_FIELDS = [
  "department",
  "tenderNoticeNo",
  "workName",
  "placeOfWork",
  "tenderDate",
  "tendererName",
  "tenderValue",
  "tenderPercentage",
  "emd1",
  "emd1_5",
  "fsd",
  "mbookNumber",
  "chequeMeasureDate",
  "liabilityPeriodEnd",
];

export const TENDER_DATE_FIELDS = ["tenderDate", "chequeMeasureDate", "liabilityPeriodEnd"];

/** Drops blank optional values so the server doesn't store "" by mistake. */
export function tenderPayload(data) {
  const out = {};
  for (const key of TENDER_FIELDS) {
    const v = data[key];
    if (v === "" || v === undefined || v === null) continue;
    out[key] = v;
  }
  return out;
}

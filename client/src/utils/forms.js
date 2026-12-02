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

/** Tender fields a user may leave empty (and clear on edit). */
export const TENDER_OPTIONAL_FIELDS = ["emd1", "emd1_5", "fsd", "mbookNumber", "chequeMeasureDate", "liabilityPeriodEnd"];

/**
 * Builds the API body. Blank values are dropped so the server never stores "".
 * With clearBlanks (edit form), an emptied optional field is sent as null so
 * the server removes the old value.
 */
export function tenderPayload(data, { clearBlanks = false } = {}) {
  const out = {};
  for (const key of TENDER_FIELDS) {
    const v = data[key];
    const blank = v === "" || v === undefined || v === null;
    if (!blank) out[key] = v;
    else if (clearBlanks && TENDER_OPTIONAL_FIELDS.includes(key)) out[key] = null;
  }
  return out;
}

/**
 * In-browser API for demo mode.
 *
 * Answers every request the app makes (same URLs, same response shapes as
 * server/apis/*) from a sample database held in sessionStorage. Nothing is
 * sent to the real server. The money logic mirrors the server:
 *   - server/utils/debit.js       line totals, tax split, tender budget
 *   - server/utils/allocation.js  FIFO payment matching and its invariants
 *   - server/apis/LedgerApi.js    ledgers with opening balance
 * Keep them in step when the server rules change.
 */
import { AxiosError } from "axios";
import { round2 } from "../utils/money";
import { DEMO_DB_KEY } from "./session";
import { seedDemo } from "./seed";

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

let db = null;

const emptyDb = () => ({ seq: 0, contacts: [], items: [], tenders: [], debits: [], credits: [], allocations: [] });

function load() {
  if (db) return;
  try {
    db = JSON.parse(sessionStorage.getItem(DEMO_DB_KEY));
  } catch {
    db = null;
  }
  if (!db || !Array.isArray(db.debits)) {
    db = emptyDb();
    seedDemo(dispatch);
    save();
  }
}

function save() {
  try {
    sessionStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    /* storage full or blocked: changes stay until the page is closed */
  }
}

/** ObjectId-shaped ids (24 hex), unique within the session. */
function newId() {
  db.seq += 1;
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  return `${time}de30${db.seq.toString(16).padStart(12, "0")}`;
}

/** Strictly increasing timestamps keep "oldest first" ordering stable. */
const stamp = () => new Date(Date.now() + db.seq).toISOString();

/* ------------------------------------------------------------------ */
/* Errors / helpers                                                    */
/* ------------------------------------------------------------------ */

class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
const badRequest = (m) => new HttpError(400, m);
const notFound = (m) => new HttpError(404, m);

const isPositive = (n) => round2(n) > 0;
const gt = (a, b) => round2(a) > round2(b);
const gte = (a, b) => round2(a) >= round2(b);
const toDate = (v) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw badRequest("Invalid date");
  return d.toISOString();
};
const byId = (list, id) => list.find((x) => x._id === String(id));
const time = (v) => new Date(v).getTime();

/** Runs a change atomically: any error puts the database back as it was. */
function tx(work) {
  const before = JSON.stringify(db);
  try {
    const result = work();
    save();
    return result;
  } catch (err) {
    db = JSON.parse(before);
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Output shapes (what mongoose populate / toJSON would return)        */
/* ------------------------------------------------------------------ */

const vendorRef = (id, fields = ["name"]) => {
  const c = byId(db.contacts, id);
  if (!c) return null;
  return Object.fromEntries([["_id", c._id], ...fields.map((f) => [f, c[f]])]);
};
const tenderRef = (id) => {
  const t = byId(db.tenders, id);
  return t ? { _id: t._id, workName: t.workName } : null;
};
const tenderOut = (t) => ({ ...t, id: t._id, balance: round2(t.workValue - t.amountUtilized) });
const debitOut = (d) => ({ ...d, vendorId: vendorRef(d.vendorId), tenderId: tenderRef(d.tenderId) });

/* ------------------------------------------------------------------ */
/* Allocation engine (mirror of server/utils/allocation.js)            */
/* ------------------------------------------------------------------ */

function setDebitStatus(debit) {
  debit.paidAmount = round2(Math.max(debit.paidAmount || 0, 0));
  if (gte(debit.paidAmount, debit.grandTotal) && isPositive(debit.grandTotal)) debit.paymentStatus = "PAID";
  else if (isPositive(debit.paidAmount)) debit.paymentStatus = "PARTIALLY_PAID";
  else debit.paymentStatus = "UNPAID";
}

function syncCreditTotals(credit) {
  credit.allocatedAmount = round2(Math.max(credit.allocatedAmount || 0, 0));
  credit.unallocatedAmount = round2(Math.max(credit.totalPaidAmount - credit.allocatedAmount, 0));
}

function createAllocation(credit, debit, amount) {
  db.allocations.push({
    _id: newId(),
    creditTransactionId: credit._id,
    debitTransactionId: debit._id,
    paidAmount: round2(amount),
    debitItems: debit.items.map((i) => ({ itemName: i.itemName, quantity: i.quantity, price: i.price, grandTotal: i.grandTotal })),
    debitGrandTotal: debit.grandTotal,
    debitDate: debit.transactionDate,
    debitVendorName: byId(db.contacts, debit.vendorId)?.name || "",
    debitWorkName: byId(db.tenders, debit.tenderId)?.workName || "",
    createdAt: stamp(),
  });
}

function reverseAllocations(allocations, { adjustDebits = true, adjustCredits = true } = {}) {
  if (!allocations.length) return;
  for (const a of allocations) {
    if (adjustDebits) {
      const d = byId(db.debits, a.debitTransactionId);
      if (d) {
        d.paidAmount = round2(d.paidAmount - a.paidAmount);
        setDebitStatus(d);
      }
    }
    if (adjustCredits) {
      const c = byId(db.credits, a.creditTransactionId);
      if (c) {
        c.allocatedAmount = round2(c.allocatedAmount - a.paidAmount);
        syncCreditTotals(c);
      }
    }
  }
  const ids = new Set(allocations.map((a) => a._id));
  db.allocations = db.allocations.filter((a) => !ids.has(a._id));
}

function autoAllocatePayments(credit) {
  if (!credit.vendorId) return;
  syncCreditTotals(credit);
  let remaining = credit.unallocatedAmount;
  if (!isPositive(remaining)) return;

  const open = db.debits
    .filter((d) => d.vendorId === credit.vendorId && d.paymentStatus !== "PAID")
    .sort((a, b) => time(a.transactionDate) - time(b.transactionDate) || time(a.createdAt) - time(b.createdAt));

  for (const debit of open) {
    if (!isPositive(remaining)) break;
    const outstanding = round2(debit.grandTotal - debit.paidAmount);
    if (!isPositive(outstanding)) {
      setDebitStatus(debit);
      continue;
    }
    const amount = round2(Math.min(outstanding, remaining));
    debit.paidAmount = round2(debit.paidAmount + amount);
    setDebitStatus(debit);
    createAllocation(credit, debit, amount);
    credit.allocatedAmount = round2(credit.allocatedAmount + amount);
    remaining = round2(remaining - amount);
  }
  if (gt(credit.allocatedAmount, credit.totalPaidAmount)) throw new Error("Over allocation detected");
  syncCreditTotals(credit);
}

function reallocateVendorCredits(vendorId) {
  if (!vendorId) return;
  db.credits
    .filter((c) => c.vendorId === String(vendorId) && c.unallocatedAmount > 0 && !["FAILED", "REVERSED"].includes(c.status))
    .sort((a, b) => time(a.paymentDate) - time(b.paymentDate) || time(a.createdAt) - time(b.createdAt))
    .forEach(autoAllocatePayments);
}

/* ------------------------------------------------------------------ */
/* Debit helpers (mirror of server/utils/debit.js)                     */
/* ------------------------------------------------------------------ */

function computeDebitItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw badRequest("At least one item is required");
  let totalTaxableAmount = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let grandTotal = 0;
  const processedItems = items.map((i) => {
    let itemData;
    if (i.itemId) {
      const master = db.items.find((m) => m._id === String(i.itemId) && m.isActive !== false);
      if (!master) throw badRequest(`Item not found: ${i.itemId}`);
      itemData = { itemId: master._id, isCustomItem: false, itemName: master.itemName, unit: master.unit };
    } else {
      if (!i.itemName || !i.unit) throw badRequest("Custom item must include itemName and unit");
      itemData = { itemId: null, isCustomItem: true, itemName: i.itemName, unit: i.unit };
    }
    const price = Number(i.price);
    const quantity = Number(i.quantity);
    const taxPercentage = Number(i.taxPercentage) || 0;
    if (!Number.isFinite(price) || price < 0) throw badRequest(`Invalid price for ${itemData.itemName}`);
    if (!Number.isFinite(quantity) || quantity <= 0) throw badRequest(`Invalid quantity for ${itemData.itemName}`);
    if (taxPercentage < 0 || taxPercentage > 100) throw badRequest(`Invalid tax % for ${itemData.itemName}`);

    const taxableAmount = round2(price * quantity);
    const taxAmount = round2((taxableAmount * taxPercentage) / 100);
    const cgst = round2(taxAmount / 2);
    const sgst = round2(taxAmount - cgst);
    const lineTotal = round2(taxableAmount + cgst + sgst);
    totalTaxableAmount = round2(totalTaxableAmount + taxableAmount);
    totalCgst = round2(totalCgst + cgst);
    totalSgst = round2(totalSgst + sgst);
    grandTotal = round2(grandTotal + lineTotal);
    return { ...itemData, price, quantity, taxPercentage, taxableAmount, cgst, sgst, grandTotal: lineTotal };
  });
  return { processedItems, totalTaxableAmount, totalCgst, totalSgst, grandTotal };
}

function findActiveTender(id) {
  const t = byId(db.tenders, id);
  if (!t || t.status !== "ACTIVE" || t.isArchived) throw badRequest("Tender not found or inactive");
  return t;
}

function findActiveVendor(id) {
  const c = byId(db.contacts, id);
  if (!c || c.isActive === false) throw badRequest("Vendor not found");
  return c;
}

function adjustTenderUtilization(tenderId, delta) {
  const change = round2(delta);
  if (change === 0) return;
  const t = byId(db.tenders, tenderId);
  if (!t) {
    if (change > 0) throw notFound("Tender not found");
    return;
  }
  const next = round2(t.amountUtilized + change);
  if (change > 0 && gt(next, t.workValue)) throw badRequest("Insufficient tender balance");
  t.amountUtilized = Math.max(next, 0);
}

/* ------------------------------------------------------------------ */
/* Contacts                                                            */
/* ------------------------------------------------------------------ */

const CONTACT_FIELDS = ["name", "contactType", "phone", "email", "gstin", "pan", "aadhaar", "address", "notes"];

function cleanContact(body, existing = {}) {
  const c = { ...existing };
  for (const f of CONTACT_FIELDS) if (body[f] !== undefined) c[f] = typeof body[f] === "string" ? body[f].trim() : body[f];
  if (c.email) c.email = c.email.toLowerCase();
  else delete c.email;
  if (c.gstin) c.gstin = c.gstin.toUpperCase();
  if (c.pan) c.pan = c.pan.toUpperCase();
  if (!c.name || !c.contactType || !c.phone || !c.address) throw badRequest("Name, type, phone and address are required");
  if (!["Vendor", "Client", "Contractor"].includes(c.contactType)) throw badRequest("Invalid contact type");
  if (c.gstin && !/^[0-9A-Z]{15}$/.test(c.gstin)) throw badRequest("GSTIN must be 15 letters or digits");
  if (c.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(c.pan)) throw badRequest("PAN must look like ABCDE1234F");
  if (c.aadhaar && !/^[0-9]{12}$/.test(c.aadhaar)) throw badRequest("Aadhaar must be 12 digits");
  const clash = db.contacts.find((o) => o._id !== c._id && (o.phone === c.phone || (c.email && o.email === c.email)));
  if (clash) throw new HttpError(409, "Contact with same email or phone already exists");
  return c;
}

const contacts = {
  list: () => db.contacts.filter((c) => c.isActive !== false).sort((a, b) => time(b.createdAt) - time(a.createdAt)),
  get: ({ id }) => byId(db.contacts, id) || (() => { throw notFound("Contact not found"); })(),
  create: (_, body) =>
    tx(() => {
      const now = stamp();
      const c = cleanContact(body, { _id: newId(), isActive: true, createdAt: now, updatedAt: now });
      db.contacts.push(c);
      return [201, c];
    }),
  update: ({ id }, body) =>
    tx(() => {
      const i = db.contacts.findIndex((c) => c._id === id);
      if (i < 0) throw notFound("Contact not found");
      db.contacts[i] = cleanContact(body, { ...db.contacts[i], updatedAt: stamp() });
      return db.contacts[i];
    }),
  remove: ({ id }) =>
    tx(() => {
      const c = byId(db.contacts, id);
      if (!c) throw notFound("Contact not found");
      const debits = db.debits.filter((d) => d.vendorId === id).length;
      const payments = db.credits.filter((p) => p.vendorId === id).length;
      if (debits || payments) {
        throw new HttpError(409, `Can't delete ${c.name}: it has ${debits} debit(s) and ${payments} payment(s). Delete or move those first.`, { debits, payments });
      }
      db.contacts = db.contacts.filter((x) => x._id !== id);
      return { message: "Contact permanently deleted" };
    }),
};

/* ------------------------------------------------------------------ */
/* Items                                                               */
/* ------------------------------------------------------------------ */

function cleanItem(body, existing = {}) {
  const it = { ...existing };
  for (const f of ["itemName", "itemCode", "unit", "price", "taxPercentage", "discount"]) if (body[f] !== undefined) it[f] = body[f];
  if (typeof it.itemName === "string") it.itemName = it.itemName.trim();
  if (it.itemCode) it.itemCode = String(it.itemCode).trim().toUpperCase();
  it.price = Number(it.price);
  it.taxPercentage = Number(it.taxPercentage ?? 0);
  it.discount = Number(it.discount ?? 0);
  if (!it.itemName || !it.unit || !Number.isFinite(it.price) || it.price < 0) throw badRequest("Item name, unit and a valid price are required");
  if (it.taxPercentage < 0 || it.taxPercentage > 100) throw badRequest("Tax % must be between 0 and 100");
  return it;
}

const items = {
  list: () => db.items.filter((i) => i.isActive !== false).sort((a, b) => time(b.createdAt) - time(a.createdAt)),
  get: ({ id }) => byId(db.items, id) || (() => { throw notFound("Item not found"); })(),
  create: (_, body) =>
    tx(() => {
      const now = stamp();
      const it = cleanItem(body, { _id: newId(), isActive: true, createdAt: now, updatedAt: now });
      db.items.push(it);
      return [201, it];
    }),
  update: ({ id }, body) =>
    tx(() => {
      const i = db.items.findIndex((x) => x._id === id);
      if (i < 0) throw notFound("Item not found");
      db.items[i] = cleanItem(body, { ...db.items[i], updatedAt: stamp() });
      return db.items[i];
    }),
  remove: ({ id }) =>
    tx(() => {
      if (!byId(db.items, id)) throw notFound("Item not found");
      db.items = db.items.filter((x) => x._id !== id);
      return { message: "Item permanently deleted" };
    }),
};

/* ------------------------------------------------------------------ */
/* Tenders (mirror of server/apis/TenderApi.js)                        */
/* ------------------------------------------------------------------ */

const TENDER_FIELDS = ["department", "tenderNoticeNo", "workName", "placeOfWork", "tenderDate", "tendererName", "tenderValue", "tenderPercentage"];
const OPTIONAL_TENDER_FIELDS = ["emd1", "emd1_5", "fsd", "mbookNumber", "chequeMeasureDate", "liabilityPeriodEnd"];
const calcWorkValue = (value, pct) => round2((Number(value) * (100 - Number(pct))) / 100);
const getTender = (id) => byId(db.tenders, id) || (() => { throw notFound("Tender not found"); })();

function tenderUsage(id) {
  const debits = db.debits.filter((d) => d.tenderId === id);
  const debitIds = new Set(debits.map((d) => d._id));
  const allocs = db.allocations.filter((a) => debitIds.has(a.debitTransactionId));
  return {
    debits: debits.length,
    debitTotal: round2(debits.reduce((s, d) => s + d.grandTotal, 0)),
    paidOnDebits: round2(allocs.reduce((s, a) => s + a.paidAmount, 0)),
    paymentsApplied: new Set(allocs.map((a) => a.creditTransactionId)).size,
    paymentsTagged: db.credits.filter((c) => c.tenderId === id).length,
    canDelete: debits.length === 0,
  };
}

const tenders = {
  list: (_, __, q) => {
    let list = db.tenders;
    if (q.archived === "only") list = list.filter((t) => t.isArchived);
    else if (q.archived !== "include") list = list.filter((t) => !t.isArchived);
    return [...list].sort((a, b) => time(b.createdAt) - time(a.createdAt)).map(tenderOut);
  },
  get: ({ id }) => tenderOut(getTender(id)),
  create: (_, body) =>
    tx(() => {
      for (const f of TENDER_FIELDS) if (body[f] === undefined || body[f] === "") throw badRequest("Please fill in all required tender fields");
      const now = stamp();
      const t = { _id: newId(), createdAt: now, updatedAt: now, amountUtilized: 0, status: "ACTIVE", isArchived: false };
      for (const f of [...TENDER_FIELDS, ...OPTIONAL_TENDER_FIELDS]) if (body[f] !== undefined && body[f] !== null && body[f] !== "") t[f] = body[f];
      t.tenderValue = Number(t.tenderValue);
      t.tenderPercentage = Number(t.tenderPercentage);
      t.tenderDate = toDate(t.tenderDate);
      t.workValue = calcWorkValue(t.tenderValue, t.tenderPercentage);
      db.tenders.push(t);
      return [201, tenderOut(t)];
    }),
  update: ({ id }, body) =>
    tx(() => {
      const t = getTender(id);
      // eslint-disable-next-line no-unused-vars
      const { status, ownerId, completedAt, amountUtilized, isArchived, workValue, balance, _id, id: _x, createdAt, updatedAt, ...safe } = body;
      const changed = (k) => safe[k] !== undefined && Number(safe[k]) !== Number(t[k]);
      let nextWorkValue;
      if (changed("tenderValue") || changed("tenderPercentage")) {
        nextWorkValue = calcWorkValue(safe.tenderValue ?? t.tenderValue, safe.tenderPercentage ?? t.tenderPercentage);
        if (nextWorkValue < t.amountUtilized) throw badRequest(`Work value cannot be lower than the amount already utilized (${t.amountUtilized})`);
      }
      for (const [k, v] of Object.entries(safe)) {
        if (v === null && OPTIONAL_TENDER_FIELDS.includes(k)) delete t[k];
        else if (v !== null) t[k] = v;
      }
      if (nextWorkValue !== undefined) t.workValue = nextWorkValue;
      t.tenderValue = Number(t.tenderValue);
      t.tenderPercentage = Number(t.tenderPercentage);
      t.updatedAt = stamp();
      return tenderOut(t);
    }),
  usage: ({ id }) => (getTender(id), tenderUsage(id)),
  setArchived: (archived) => ({ id }) =>
    tx(() => {
      const t = getTender(id);
      t.isArchived = archived;
      return tenderOut(t);
    }),
  complete: ({ id }) =>
    tx(() => {
      const t = byId(db.tenders, id);
      if (!t || t.status !== "ACTIVE") throw notFound("Tender not found or already completed");
      t.status = "COMPLETED";
      t.completedAt = new Date().toISOString();
      return tenderOut(t);
    }),
  reopen: ({ id }) =>
    tx(() => {
      const t = byId(db.tenders, id);
      if (!t || t.status !== "COMPLETED") throw notFound("Tender not found or already active");
      t.status = "ACTIVE";
      t.completedAt = null;
      return tenderOut(t);
    }),
  remove: ({ id }, body) =>
    tx(() => {
      const t = getTender(id);
      if (String(body?.confirmNoticeNo ?? "").trim() !== String(t.tenderNoticeNo).trim()) {
        throw badRequest("Type the tender notice number exactly to confirm deletion");
      }
      const usage = tenderUsage(id);
      if (usage.debits > 0) {
        throw new HttpError(409, `This tender has ${usage.debits} debit(s), so it can't be deleted. Archive it instead, or delete its debits first.`, { usage });
      }
      let paymentsUnlinked = 0;
      db.credits.forEach((c) => {
        if (c.tenderId === id) {
          delete c.tenderId;
          paymentsUnlinked++;
        }
      });
      db.tenders = db.tenders.filter((x) => x._id !== id);
      return { message: `Tender "${t.workName}" deleted`, workName: t.workName, paymentsUnlinked };
    }),
};

/* ------------------------------------------------------------------ */
/* Debits (mirror of server/apis/TransactionApi.js)                    */
/* ------------------------------------------------------------------ */

const getDebit = (id) => byId(db.debits, id) || (() => { throw notFound("Transaction not found"); })();

const debits = {
  list: () => [...db.debits].sort((a, b) => time(b.transactionDate) - time(a.transactionDate)).map(debitOut),
  get: ({ id }) => debitOut(getDebit(id)),
  credits: ({ id }) => {
    getDebit(id);
    return db.allocations
      .filter((a) => a.debitTransactionId === id)
      .map((a) => {
        const c = byId(db.credits, a.creditTransactionId);
        return c && { creditId: c._id, paymentDate: c.paymentDate, paymentMode: c.paymentMode, referenceNo: c.referenceNo, paidAmount: a.paidAmount, totalPaidAmount: c.totalPaidAmount };
      })
      .filter(Boolean);
  },
  create: (_, body) =>
    tx(() => {
      const { tenderId, vendorId, items: lines, notes, transactionDate, referenceNumber, paymentType, paidAmount, paymentDate, paymentMode } = body;
      const isInstant = paymentType === "INSTANT";
      const instantAmount = round2(paidAmount);
      if (!transactionDate) throw badRequest("Transaction date is required");
      if (isInstant) {
        if (!isPositive(instantAmount)) throw badRequest("Invalid payment amount");
        if (!paymentDate) throw badRequest("Payment date is required");
        if (!paymentMode) throw badRequest("Payment mode is required");
      }
      findActiveTender(tenderId);
      findActiveVendor(vendorId);
      const totals = computeDebitItems(lines);
      adjustTenderUtilization(tenderId, totals.grandTotal);

      const now = stamp();
      const debit = {
        _id: newId(),
        tenderId: String(tenderId),
        vendorId: String(vendorId),
        referenceNumber: referenceNumber || undefined,
        items: totals.processedItems,
        totalTaxableAmount: totals.totalTaxableAmount,
        totalCgst: totals.totalCgst,
        totalSgst: totals.totalSgst,
        grandTotal: totals.grandTotal,
        transactionDate: toDate(transactionDate),
        paidAmount: 0,
        paymentStatus: "UNPAID",
        isInstant,
        notes,
        createdAt: now,
        updatedAt: now,
      };
      db.debits.push(debit);

      if (isInstant) {
        const credit = {
          _id: newId(),
          vendorId: debit.vendorId,
          tenderId: debit.tenderId,
          paymentDate: toDate(paymentDate),
          paymentMode,
          status: "COMPLETED",
          totalPaidAmount: instantAmount,
          allocatedAmount: 0,
          unallocatedAmount: instantAmount,
          isInstant: true,
          sourceDebitId: debit._id,
          createdAt: stamp(),
          updatedAt: stamp(),
        };
        db.credits.push(credit);
        const amount = round2(Math.min(instantAmount, debit.grandTotal));
        if (isPositive(amount)) {
          debit.paidAmount = amount;
          setDebitStatus(debit);
          createAllocation(credit, debit, amount);
          credit.allocatedAmount = amount;
          syncCreditTotals(credit);
        }
      }
      reallocateVendorCredits(debit.vendorId);
      return [201, { message: "Debit transaction created successfully", debit }];
    }),
  update: ({ id }, body) =>
    tx(() => {
      const { tenderId, vendorId, items: lines, notes, transactionDate, referenceNumber } = body;
      if (!transactionDate) throw badRequest("Transaction date is required");
      const existing = byId(db.debits, id);
      if (!existing) throw notFound("Debit not found");
      if (existing.isInstant) throw badRequest("Instant transactions cannot be edited");

      const oldTenderId = existing.tenderId;
      const oldVendorId = existing.vendorId;
      const oldTotal = existing.grandTotal;
      const tenderChanged = oldTenderId !== String(tenderId);
      const vendorChanged = oldVendorId !== String(vendorId);
      if (tenderChanged) findActiveTender(tenderId);
      findActiveVendor(vendorId);
      const totals = computeDebitItems(lines);

      reverseAllocations(db.allocations.filter((a) => a.debitTransactionId === id), { adjustDebits: false });
      existing.paidAmount = 0;

      if (tenderChanged) {
        adjustTenderUtilization(oldTenderId, -oldTotal);
        adjustTenderUtilization(tenderId, totals.grandTotal);
      } else {
        adjustTenderUtilization(tenderId, totals.grandTotal - oldTotal);
      }

      Object.assign(existing, {
        tenderId: String(tenderId),
        vendorId: String(vendorId),
        items: totals.processedItems,
        totalTaxableAmount: totals.totalTaxableAmount,
        totalCgst: totals.totalCgst,
        totalSgst: totals.totalSgst,
        grandTotal: totals.grandTotal,
        transactionDate: toDate(transactionDate),
        referenceNumber: referenceNumber || undefined,
        notes,
        updatedAt: stamp(),
      });
      setDebitStatus(existing);
      reallocateVendorCredits(vendorId);
      if (vendorChanged) reallocateVendorCredits(oldVendorId);
      return { message: "Debit updated successfully", debit: existing };
    }),
  remove: ({ id }) =>
    tx(() => {
      const debit = byId(db.debits, id);
      if (!debit) throw notFound("Transaction not found");

      const instantIds = new Set(db.credits.filter((c) => c.isInstant && c.sourceDebitId === id).map((c) => c._id));
      if (instantIds.size) {
        const instantAllocs = db.allocations.filter((a) => instantIds.has(a.creditTransactionId));
        reverseAllocations(instantAllocs.filter((a) => a.debitTransactionId !== id), { adjustCredits: false });
        db.allocations = db.allocations.filter((a) => !instantIds.has(a.creditTransactionId));
        db.credits = db.credits.filter((c) => !instantIds.has(c._id));
      }
      reverseAllocations(db.allocations.filter((a) => a.debitTransactionId === id), { adjustDebits: false });
      adjustTenderUtilization(debit.tenderId, -debit.grandTotal);
      db.debits = db.debits.filter((d) => d._id !== id);
      reallocateVendorCredits(debit.vendorId);
      return { message: "Debit deleted successfully (instant credits removed, normal credits restored)" };
    }),
};

/* ------------------------------------------------------------------ */
/* Payments (mirror of server/apis/CreditTransactionApi.js)            */
/* ------------------------------------------------------------------ */

function readPaymentBody(body) {
  const { vendorId, tenderId, paymentDate, paymentMode, referenceNo, notes } = body;
  const totalPaidAmount = round2(body.totalPaidAmount);
  if (!isPositive(totalPaidAmount)) throw badRequest("Payment amount must be greater than 0");
  if (!vendorId) throw badRequest("Vendor is required");
  if (!paymentDate || Number.isNaN(new Date(paymentDate).getTime())) throw badRequest("Valid payment date is required");
  if (!paymentMode) throw badRequest("Payment mode is required");
  return {
    vendorId: String(vendorId),
    ...(tenderId ? { tenderId: String(tenderId) } : {}),
    paymentDate: toDate(paymentDate),
    paymentMode,
    referenceNo,
    notes,
    totalPaidAmount,
  };
}

const getCredit = (id, msg = "Credit not found") => byId(db.credits, id) || (() => { throw notFound(msg); })();
const LIST_FIELDS = ["_id", "paymentDate", "paymentMode", "totalPaidAmount", "allocatedAmount", "unallocatedAmount", "referenceNo", "notes", "isInstant", "status"];

const credits = {
  list: () =>
    [...db.credits]
      .sort((a, b) => time(b.paymentDate) - time(a.paymentDate))
      .map((c) => ({ ...Object.fromEntries(LIST_FIELDS.map((f) => [f, c[f]])), vendorId: vendorRef(c.vendorId) })),
  get: ({ id }) => {
    const c = getCredit(id);
    const allocations = db.allocations
      .filter((a) => a.creditTransactionId === id)
      .map((a) => {
        const d = byId(db.debits, a.debitTransactionId);
        return { ...a, debitTransactionId: d ? { _id: d._id, grandTotal: d.grandTotal, paidAmount: d.paidAmount, transactionDate: d.transactionDate } : null };
      });
    return { credit: { ...c, vendorId: vendorRef(c.vendorId) }, allocations };
  },
  create: (_, body) =>
    tx(() => {
      const p = readPaymentBody(body);
      findActiveVendor(p.vendorId);
      const credit = { _id: newId(), ...p, status: "COMPLETED", isInstant: false, allocatedAmount: 0, unallocatedAmount: p.totalPaidAmount, createdAt: stamp(), updatedAt: stamp() };
      db.credits.push(credit);
      reallocateVendorCredits(p.vendorId);
      return [201, { message: "Payment recorded successfully", creditTransactionId: credit._id }];
    }),
  update: ({ id }, body) =>
    tx(() => {
      const p = readPaymentBody(body);
      const credit = getCredit(id);
      if (credit.isInstant) throw badRequest("This payment cannot be edited because it was created from an instant transaction.");
      const oldVendorId = credit.vendorId;
      if (oldVendorId !== p.vendorId) findActiveVendor(p.vendorId);
      reverseAllocations(db.allocations.filter((a) => a.creditTransactionId === id), { adjustCredits: false });
      Object.assign(credit, p, { allocatedAmount: 0, unallocatedAmount: p.totalPaidAmount, updatedAt: stamp() });
      reallocateVendorCredits(p.vendorId);
      if (oldVendorId && oldVendorId !== p.vendorId) reallocateVendorCredits(oldVendorId);
      return { message: "Credit updated successfully", creditId: credit._id };
    }),
  remove: ({ id }) =>
    tx(() => {
      const credit = getCredit(id, "Credit transaction not found");
      if (credit.isInstant) {
        throw badRequest("This payment cannot be deleted because it was created from an instant transaction. Delete the related debit instead.");
      }
      reverseAllocations(db.allocations.filter((a) => a.creditTransactionId === id), { adjustCredits: false });
      db.credits = db.credits.filter((c) => c._id !== id);
      reallocateVendorCredits(credit.vendorId);
      return { message: "Credit transaction deleted successfully" };
    }),
  receipt: async ({ id }) => {
    const c = getCredit(id, "Receipt not found");
    const { demoReceiptPdf } = await import("./receipt");
    return demoReceiptPdf({ ...c, vendor: vendorRef(c.vendorId, ["name", "phone", "gstin", "address"]) || {} });
  },
};

/* ------------------------------------------------------------------ */
/* Ledgers (mirror of server/apis/LedgerApi.js)                        */
/* ------------------------------------------------------------------ */

const MODE_LABELS = { CASH: "Cash", UPI: "UPI", BANK: "Bank transfer", CHEQUE: "Cheque" };

const ledgers = {
  vendor: ({ id }, _, q) => {
    const from = q.from ? new Date(q.from).getTime() : null;
    let to = null;
    if (q.to) {
      const end = new Date(q.to);
      end.setHours(23, 59, 59, 999);
      to = end.getTime();
    }
    const inRange = (v) => (from === null || time(v) >= from) && (to === null || time(v) <= to);
    const ds = db.debits.filter((d) => d.vendorId === id && inRange(d.transactionDate));
    const cs = db.credits.filter((c) => c.vendorId === id && inRange(c.paymentDate));

    let openingBalance = 0;
    if (from !== null) {
      const owed = db.debits.filter((d) => d.vendorId === id && time(d.transactionDate) < from).reduce((s, d) => s + d.grandTotal, 0);
      const paid = db.credits.filter((c) => c.vendorId === id && time(c.paymentDate) < from).reduce((s, c) => s + c.totalPaidAmount, 0);
      openingBalance = round2(owed - paid);
    }

    const entries = [
      ...ds.map((d) => ({
        id: d._id,
        date: d.transactionDate,
        type: "DEBIT",
        reference: d.referenceNumber || "",
        items: d.items.map((i) => ({ name: i.itemName, quantity: i.quantity, unit: i.unit })),
        workName: byId(db.tenders, d.tenderId)?.workName,
        debit: d.grandTotal,
        credit: 0,
      })),
      ...cs.map((c) => ({
        id: c._id,
        date: c.paymentDate,
        type: "CREDIT",
        paymentMode: c.paymentMode,
        reference: c.referenceNo || "",
        receiptNo: c._id.slice(-8).toUpperCase(),
        isInstant: !!c.isInstant,
        description: `Payment (${MODE_LABELS[c.paymentMode] || c.paymentMode})`,
        debit: 0,
        credit: c.totalPaidAmount,
      })),
    ].sort((a, b) => time(a.date) - time(b.date) || (a.type === b.type ? 0 : a.type === "DEBIT" ? -1 : 1));

    let balance = openingBalance;
    const ledger = entries.map((e) => {
      balance = round2(balance + e.debit - e.credit);
      return { ...e, balance };
    });
    const totalPayable = round2(ds.reduce((s, d) => s + d.grandTotal, 0));
    const totalPaid = round2(cs.reduce((s, c) => s + c.totalPaidAmount, 0));
    const closingBalance = round2(openingBalance + totalPayable - totalPaid);
    return {
      vendorId: id,
      from: q.from,
      to: q.to,
      summary: {
        openingBalance,
        totalPayable,
        totalPaid,
        closingBalance,
        outstandingBalance: Math.max(closingBalance, 0),
        availableCredit: Math.max(-closingBalance, 0),
      },
      ledger,
    };
  },
  vendors: () => {
    const map = new Map();
    const row = (id) => {
      if (!map.has(id)) map.set(id, { vendorId: id, totalPayable: 0, totalPaid: 0 });
      return map.get(id);
    };
    db.debits.forEach((d) => (row(d.vendorId).totalPayable += d.grandTotal));
    db.credits.forEach((c) => (row(c.vendorId).totalPaid += c.totalPaidAmount));
    const vendors = [...map.values()]
      .map((v) => {
        const c = byId(db.contacts, v.vendorId);
        const totalPayable = round2(v.totalPayable);
        const totalPaid = round2(v.totalPaid);
        const diff = round2(totalPayable - totalPaid);
        return {
          vendorId: v.vendorId,
          vendorName: c?.name || "Unknown Vendor",
          phone: c?.phone || "",
          totalPayable,
          totalPaid,
          outstandingBalance: Math.max(diff, 0),
          availableCredit: Math.max(-diff, 0),
        };
      })
      .sort((a, b) => b.outstandingBalance - a.outstandingBalance);
    const sum = (k) => round2(vendors.reduce((s, v) => s + v[k], 0));
    return {
      summary: { totalVendors: vendors.length, totalPayable: sum("totalPayable"), totalPaid: sum("totalPaid"), outstandingBalance: sum("outstandingBalance"), availableCredit: sum("availableCredit") },
      vendors,
    };
  },
  project: (_, __, q) => {
    let projects = db.tenders.filter((t) => !t.isArchived);
    if (q.tenderId) projects = projects.filter((t) => t._id === q.tenderId);
    const ids = new Set(projects.map((p) => p._id));
    const budget = round2(projects.reduce((s, p) => s + p.workValue, 0));
    const spent = round2(projects.reduce((s, p) => s + p.amountUtilized, 0));
    const ds = db.debits.filter(
      (d) => ids.has(d.tenderId) && (!q.vendorId || d.vendorId === q.vendorId) && (!q.itemId || d.items.some((i) => i.itemId === q.itemId)),
    );
    const ledger = [];
    let filteredSpent = 0;
    ds.forEach((d) => {
      d.items.forEach((item) => {
        if (q.itemId && item.itemId !== q.itemId) return;
        ledger.push({
          transactionId: d._id,
          reference: d.referenceNumber || "",
          date: d.transactionDate,
          project: byId(db.tenders, d.tenderId)?.workName || "—",
          vendor: byId(db.contacts, d.vendorId)?.name || "—",
          item: item.itemName,
          quantity: item.quantity,
          unit: item.unit,
          spent: item.grandTotal,
        });
        filteredSpent += item.grandTotal;
      });
    });
    return {
      project: {
        id: q.tenderId || null,
        name: q.tenderId ? projects[0]?.workName || "Project" : "All Projects",
        budget,
        totalSpent: spent,
        remainingBudget: round2(budget - spent),
      },
      filtered: { spent: round2(filteredSpent), transactionCount: ds.length },
      ledger,
    };
  },
};

/* ------------------------------------------------------------------ */
/* Router                                                              */
/* ------------------------------------------------------------------ */

const ID = "([0-9a-f]{24})";
const routes = [
  ["GET", "/user/getUser", () => ({ _id: "demo_user", clerkUserId: "demo_user", name: "Demo User", email: "demo@example.com", isActive: true })],

  ["GET", "/contact", contacts.list],
  ["POST", "/contact/newcontact", contacts.create],
  ["GET", `/contact/${ID}`, contacts.get],
  ["PUT", `/contact/${ID}`, contacts.update],
  ["DELETE", `/contact/${ID}`, contacts.remove],

  ["GET", "/item", items.list],
  ["POST", "/item/newitem", items.create],
  ["GET", `/item/${ID}`, items.get],
  ["PUT", `/item/${ID}`, items.update],
  ["DELETE", `/item/${ID}`, items.remove],

  ["GET", "/tender", tenders.list],
  ["POST", "/tender/newtender", tenders.create],
  ["GET", `/tender/${ID}/usage`, tenders.usage],
  ["PATCH", `/tender/${ID}/archive`, tenders.setArchived(true)],
  ["PATCH", `/tender/${ID}/unarchive`, tenders.setArchived(false)],
  ["PATCH", `/tender/${ID}/complete`, tenders.complete],
  ["PATCH", `/tender/${ID}/reopen`, tenders.reopen],
  ["GET", `/tender/${ID}`, tenders.get],
  ["PUT", `/tender/${ID}`, tenders.update],
  ["DELETE", `/tender/${ID}`, tenders.remove],

  ["GET", "/transaction/debit", debits.list],
  ["POST", "/transaction/debit", debits.create],
  ["GET", `/transaction/debit/${ID}/credits`, debits.credits],
  ["GET", `/transaction/debit/${ID}`, debits.get],
  ["PUT", `/transaction/debit/${ID}`, debits.update],
  ["DELETE", `/transaction/debit/${ID}`, debits.remove],

  ["GET", "/transaction/credit", credits.list],
  ["POST", "/transaction/credit", credits.create],
  ["GET", `/transaction/credit/${ID}/receipt`, credits.receipt],
  ["GET", `/transaction/credit/${ID}`, credits.get],
  ["PUT", `/transaction/credit/${ID}`, credits.update],
  ["DELETE", `/transaction/credit/${ID}`, credits.remove],

  ["GET", `/ledger/vendor/${ID}`, ledgers.vendor],
  ["GET", "/ledger/vendors", ledgers.vendors],
  ["GET", "/ledger/project", ledgers.project],
].map(([method, path, handler]) => [method, new RegExp(`^${path}/?$`), handler]);

/**
 * Runs one request against the demo database. Returns [status, data]
 * (data is a Promise only for the receipt PDF).
 */
function dispatch(method, url, body, params = {}) {
  const u = new URL(url, "http://demo.local");
  const query = { ...Object.fromEntries(u.searchParams), ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")) };
  for (const [m, re, handler] of routes) {
    if (m !== method) continue;
    const match = u.pathname.match(re);
    if (!match) continue;
    const result = handler({ id: match[1] }, body || {}, query);
    return Array.isArray(result) && typeof result[0] === "number" ? result : [200, result];
  }
  throw notFound("Not available in the demo");
}

async function call(method, url, body, params) {
  const [status, data] = dispatch(method, url, body, params);
  return [status, await data];
}

/* ------------------------------------------------------------------ */
/* Axios adapter                                                       */
/* ------------------------------------------------------------------ */

const clone = (v) => (v instanceof Blob ? v : JSON.parse(JSON.stringify(v ?? null)));

async function demoAdapter(config) {
  load();
  const method = (config.method || "get").toUpperCase();
  let body = config.data;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      /* not JSON */
    }
  }
  // A short pause so loading states look like the real app.
  await new Promise((r) => setTimeout(r, 120));
  try {
    const [status, data] = await call(method, config.url, body, config.params);
    return { data: clone(data), status, statusText: "OK", headers: {}, config, request: {} };
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error("Demo API error:", err);
    const response = {
      data: { message: err.message || "Something went wrong", ...(err.extra || {}) },
      status,
      statusText: "Error",
      headers: {},
      config,
      request: {},
    };
    throw new AxiosError(err.message, status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response);
  }
}

/** Routes every request of `instance` to the demo database. */
export function installDemoApi(instance) {
  instance.defaults.adapter = demoAdapter;
}

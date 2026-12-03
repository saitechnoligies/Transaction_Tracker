/**
 * End-to-end tests for the Transaction Tracker API.
 *
 * Real Express routers + real Mongoose models + an in-memory MongoDB replica
 * set (transactions need a replica set). Clerk is mocked: the `x-user`
 * request header picks the signed-in user.
 *
 * After EVERY test, checkInvariants() verifies across the whole database that
 * debit/payment/allocation/tender totals agree and no amount has more than
 * 2 decimals.
 *
 * Run from server/:  npm test      (Node 22.3+; first run downloads a MongoDB
 * test binary into node_modules/.cache)
 */
import { test, mock, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";

/* ---------------- Mock Clerk (before importing any route) ---------------- */
mock.module(import.meta.resolve("@clerk/express"), {
  namedExports: {
    requireAuth: () => (req, res, next) => next(),
    clerkMiddleware: () => (req, res, next) => next(),
  },
});

const { MongoMemoryReplSet } = await import("mongodb-memory-server");
const { default: express } = await import("express");
const { default: mongoose } = await import("mongoose");

const srv = (p) => new URL(`../${p}`, import.meta.url).href;

const routers = {
  contact: (await import(srv("apis/ContactApi.js"))).default,
  tender: (await import(srv("apis/TenderApi.js"))).default,
  item: (await import(srv("apis/ItemApi.js"))).default,
  debit: (await import(srv("apis/TransactionApi.js"))).default,
  credit: (await import(srv("apis/CreditTransactionApi.js"))).default,
  ledger: (await import(srv("apis/LedgerApi.js"))).default,
};
const Debit = (await import(srv("models/DebitTransactionSchema.js"))).default;
const Credit = (await import(srv("models/CreditTransactionSchema.js"))).default;
const Alloc = (await import(srv("models/PaymentAllocationSchema.js"))).default;
const Tender = (await import(srv("models/TenderSchema.js"))).default;

// The client form's calculator – tests assert it matches the server exactly.
const clientMoney = await import(srv("../client/src/utils/money.js"));

let replSet, httpServer, baseUrl;

before(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  await mongoose.connect(replSet.getUri("tracker_test"));
  await Promise.all(
    [Debit, Credit, Alloc, Tender].map((m) => m.createCollection().catch(() => {})),
  );
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));

  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const userId = req.get("x-user") || "user_1";
    req.auth = () => ({ userId });
    next();
  });
  app.use("/contact", routers.contact);
  app.use("/tender", routers.tender);
  app.use("/item", routers.item);
  app.use("/transaction", routers.debit);
  app.use("/transaction", routers.credit);
  app.use("/ledger", routers.ledger);

  await new Promise((resolve) => {
    httpServer = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

after(async () => {
  await new Promise((r) => httpServer?.close(r));
  await mongoose.disconnect();
  await replSet?.stop();
});

/* ------------------------------------------------------------------ */
/* Ledgers                                                            */
/* ------------------------------------------------------------------ */

test("vendor ledger with a From date carries the opening balance", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(1000)], date: "2026-01-10" });
  await pay(vendor, 400, "2026-02-01");
  await createDebit({ tender, vendor, items: [line(500)], date: "2026-03-01" });
  await pay(vendor, 1500, "2026-03-20");

  const all = await api("GET", `/ledger/vendor/${vendor._id}`);
  assert.equal(all.status, 200);
  assert.equal(all.data.summary.openingBalance, 0);
  assert.deepEqual(all.data.ledger.map((e) => e.balance), [1000, 600, 1100, -400]);
  assert.equal(all.data.summary.availableCredit, 400, "paid ahead is kept as advance");

  const r = await api("GET", `/ledger/vendor/${vendor._id}?from=2026-02-15`);
  assert.equal(r.status, 200);
  assert.equal(r.data.summary.openingBalance, 600, "owed before the From date");
  assert.deepEqual(r.data.ledger.map((e) => e.balance), [1100, -400], "running balance continues from it");
  assert.equal(r.data.summary.totalPayable, 500);
  assert.equal(r.data.summary.totalPaid, 1500);
  assert.equal(r.data.summary.closingBalance, -400);
  assert.equal(r.data.summary.outstandingBalance, 0);
  assert.equal(r.data.summary.availableCredit, 400);

  const payment = r.data.ledger.find((e) => e.type === "CREDIT");
  assert.equal(payment.description, "Payment (Bank transfer)");
  assert.match(payment.receiptNo, /^[0-9A-F]{8}$/);
});

test("project ledger includes completed tenders but not archived ones", async () => {
  const vendor = await makeVendor();
  const done = await makeTender();
  const archived = await makeTender();
  await createDebit({ tender: done, vendor, items: [line(700)], extra: { referenceNumber: "INV-9" } });
  await createDebit({ tender: archived, vendor, items: [line(300)] });
  assert.equal((await api("PATCH", `/tender/${done._id}/complete`)).status, 200);
  assert.equal((await api("PATCH", `/tender/${archived._id}/archive`)).status, 200);

  const one = await api("GET", `/ledger/project?tenderId=${done._id}`);
  assert.equal(one.status, 200);
  assert.equal(one.data.ledger.length, 1, "completed tender still has its ledger");
  assert.equal(one.data.ledger[0].reference, "INV-9");
  assert.equal(one.data.project.name, done.workName);

  const all = await api("GET", "/ledger/project");
  const ids = new Set(all.data.ledger.map((l) => l.project));
  assert.ok(ids.has(done.workName));
  assert.ok(!ids.has(archived.workName), "archived tender stays out");
});

/* ---------------- Helpers ---------------- */

async function api(method, url, body, user = "user_1") {
  const res = await fetch(baseUrl + url, {
    method,
    headers: { "content-type": "application/json", "x-user": user },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

let seq = 0;
async function makeVendor(user = "user_1", name) {
  seq += 1;
  const r = await api(
    "POST",
    "/contact/newcontact",
    {
      name: name || `Vendor ${seq}`,
      contactType: "Vendor",
      phone: `90000${String(seq).padStart(5, "0")}`,
      address: "Somewhere",
    },
    user,
  );
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}

async function makeTender(tenderValue = 100000, user = "user_1", pct = 0) {
  seq += 1;
  const r = await api(
    "POST",
    "/tender/newtender",
    {
      department: "PWD",
      tenderNoticeNo: `TN-${seq}`,
      workName: `Work ${seq}`,
      placeOfWork: "Town",
      tenderDate: "2026-01-01",
      tendererName: "Me",
      tenderValue,
      tenderPercentage: pct,
    },
    user,
  );
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}

const line = (price, quantity = 1, taxPercentage = 0, itemName = "Material") => ({
  itemId: null,
  itemName,
  unit: "nos",
  price,
  quantity,
  taxPercentage,
});

async function createDebit({ tender, vendor, items, date = "2026-02-01", user, extra = {} }) {
  return api(
    "POST",
    "/transaction/debit",
    {
      tenderId: tender._id,
      vendorId: vendor._id,
      items,
      transactionDate: date,
      ...extra,
    },
    user,
  );
}

async function pay(vendor, amount, date = "2026-03-01", user) {
  return api(
    "POST",
    "/transaction/credit",
    {
      vendorId: vendor._id,
      paymentDate: date,
      paymentMode: "BANK",
      totalPaidAmount: amount,
    },
    user,
  );
}

const getDebit = (id) => Debit.findById(id).lean();
const getCredit = (id) => Credit.findById(id).lean();
const getTender = (id) => Tender.findById(id).lean();

const hasAtMost2Decimals = (n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

/** The core invariants – checked after every test across the whole DB. */
async function checkInvariants() {
  const [debits, credits, allocs, tenders] = await Promise.all([
    Debit.find().lean(),
    Credit.find().lean(),
    Alloc.find().lean(),
    Tender.find().lean(),
  ]);

  const debitIds = new Set(debits.map((d) => String(d._id)));
  const creditIds = new Set(credits.map((c) => String(c._id)));
  const r2 = clientMoney.round2;

  for (const a of allocs) {
    assert.ok(debitIds.has(String(a.debitTransactionId)), `orphan allocation → missing debit ${a.debitTransactionId}`);
    assert.ok(creditIds.has(String(a.creditTransactionId)), `orphan allocation → missing credit ${a.creditTransactionId}`);
    assert.ok(a.paidAmount > 0, "allocation amount must be > 0");
  }

  for (const d of debits) {
    const sum = r2(allocs.filter((a) => String(a.debitTransactionId) === String(d._id)).reduce((s, a) => s + a.paidAmount, 0));
    assert.equal(r2(d.paidAmount), sum, `debit ${d._id} paidAmount ${d.paidAmount} != allocations ${sum}`);
    assert.ok(r2(d.paidAmount) <= r2(d.grandTotal), `debit ${d._id} overpaid`);
    const expected = r2(d.paidAmount) >= r2(d.grandTotal) && d.grandTotal > 0 ? "PAID" : d.paidAmount > 0 ? "PARTIALLY_PAID" : "UNPAID";
    assert.equal(d.paymentStatus, expected, `debit ${d._id} status`);
    for (const k of ["grandTotal", "totalTaxableAmount", "totalCgst", "totalSgst", "paidAmount"]) {
      assert.ok(hasAtMost2Decimals(d[k]), `debit ${k}=${d[k]} has more than 2 decimals`);
    }
  }

  for (const c of credits) {
    const sum = r2(allocs.filter((a) => String(a.creditTransactionId) === String(c._id)).reduce((s, a) => s + a.paidAmount, 0));
    assert.equal(r2(c.allocatedAmount), sum, `credit ${c._id} allocated ${c.allocatedAmount} != allocations ${sum}`);
    assert.equal(r2(c.unallocatedAmount), r2(c.totalPaidAmount - c.allocatedAmount), `credit ${c._id} unallocated mismatch`);
    assert.ok(c.allocatedAmount <= c.totalPaidAmount + 0.001, `credit ${c._id} over-allocated`);
  }

  // A vendor can't have both money waiting AND an unpaid debit (FIFO would have matched them).
  for (const c of credits.filter((c) => c.unallocatedAmount > 0)) {
    const open = debits.filter((d) => d.ownerId === c.ownerId && String(d.vendorId) === String(c.vendorId) && d.paymentStatus !== "PAID");
    assert.equal(open.length, 0, `credit ${c._id} has unallocated money while vendor has open debits`);
  }

  for (const t of tenders) {
    const sum = r2(debits.filter((d) => String(d.tenderId) === String(t._id)).reduce((s, d) => s + d.grandTotal, 0));
    assert.equal(r2(t.amountUtilized), sum, `tender ${t._id} amountUtilized ${t.amountUtilized} != debits ${sum}`);
    assert.ok(hasAtMost2Decimals(t.workValue), `tender workValue ${t.workValue} has more than 2 decimals`);
  }
}

afterEach(checkInvariants);

/* ================================================================== */
/* Decimals & tax                                                      */
/* ================================================================== */

test("decimal prices, quantities and tax are rounded per line and match the client form", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const items = [
    line(333.33, 3, 18, "Cement"),
    line(12.345, 0.125, 5, "Sand"),
    line(0.1, 3, 12.5, "Nails"),
    line(99.99, 1.5, 28, "Steel"),
  ];

  const r = await createDebit({ tender, vendor, items });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const d = r.data.debit;

  const client = clientMoney.calcDebitTotals(items);
  assert.equal(d.totalTaxableAmount, client.taxableAmount, "taxable: server vs client form");
  assert.equal(d.totalCgst, client.cgst, "CGST: server vs client form");
  assert.equal(d.totalSgst, client.sgst, "SGST: server vs client form");
  assert.equal(d.grandTotal, client.grandTotal, "grand total: server vs client form");

  // Cement: 999.99 taxable, 179.9982 tax → 180.00 → 90 + 90
  assert.deepEqual(
    { t: d.items[0].taxableAmount, c: d.items[0].cgst, s: d.items[0].sgst, g: d.items[0].grandTotal },
    { t: 999.99, c: 90, s: 90, g: 1179.99 },
  );
  for (const it of d.items) {
    assert.equal(clientMoney.round2(it.cgst + it.sgst + it.taxableAmount), it.grandTotal);
  }
});

test("odd-paisa tax splits so CGST + SGST equals the tax exactly", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  // 10.10 * 1 at 5% = 0.505 → 0.51 tax → CGST 0.26 (0.255 rounds up) + SGST 0.25
  const r = await createDebit({ tender, vendor, items: [line(10.1, 1, 5)] });
  assert.equal(r.status, 201);
  const it = r.data.debit.items[0];
  assert.equal(clientMoney.round2(it.cgst + it.sgst), 0.51);
  assert.equal(it.grandTotal, 10.61);
});

test("client-side calcDebitTotals matches the server for 200 random decimal invoices", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender(1e12);
  let rnd = 42;
  const rand = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let n = 0; n < 200; n++) {
    const items = Array.from({ length: 1 + Math.floor(rand() * 4) }, () =>
      line(
        Math.round(rand() * 100000) / 1000, // up to 3 decimals
        Math.round(rand() * 10000) / 1000 + 0.001,
        [0, 5, 12, 18, 28, 2.5, 0.25][Math.floor(rand() * 7)],
      ),
    );
    const r = await createDebit({ tender, vendor, items });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const client = clientMoney.calcDebitTotals(items);
    assert.equal(r.data.debit.grandTotal, client.grandTotal, `invoice ${n}: ${JSON.stringify(items)}`);
    assert.equal(r.data.debit.totalCgst, client.cgst);
    assert.equal(r.data.debit.totalSgst, client.sgst);
  }
});

test("instant payment of a decimal invoice marks it fully PAID (no ₹0.01 left over)", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const items = [line(333.33, 3, 18), line(0.1, 3, 12.5)];
  const total = clientMoney.calcDebitTotals(items).grandTotal; // what the form sends

  const r = await createDebit({
    tender,
    vendor,
    items,
    extra: { paymentType: "INSTANT", paidAmount: total, paymentDate: "2026-02-01", paymentMode: "CASH" },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.debit.paymentStatus, "PAID");
  assert.equal(r.data.debit.paidAmount, r.data.debit.grandTotal);

  const credit = await Credit.findOne({ sourceDebitId: r.data.debit._id }).lean();
  assert.equal(credit.unallocatedAmount, 0);
});

test("three payments of 0.1 fully pay a 0.30 invoice (float noise)", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const r = await createDebit({ tender, vendor, items: [line(0.3)] });
  for (let i = 0; i < 3; i++) assert.equal((await pay(vendor, 0.1)).status, 201);
  assert.equal((await getDebit(r.data.debit._id)).paymentStatus, "PAID");
});

test("tender work value with decimals is rounded and edits recompute it on the server", async () => {
  const tender = await makeTender(1000.5, "user_1", 7.5); // 925.4625 unrounded
  assert.equal(tender.workValue, 925.46);

  const r = await api("PUT", `/tender/${tender._id}`, { tenderPercentage: 2.25, workValue: 1 });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.workValue, 977.99); // 1000.5 * 0.9775 = 977.98875 → client's 1 ignored
});

/* ================================================================== */
/* FIFO matching                                                       */
/* ================================================================== */

test("payments are matched oldest debit first and leftovers wait as advance", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d1 = (await createDebit({ tender, vendor, items: [line(1000)], date: "2026-01-01" })).data.debit;
  const d2 = (await createDebit({ tender, vendor, items: [line(500)], date: "2026-01-05" })).data.debit;

  const c = await pay(vendor, 1200);
  assert.equal(c.status, 201);
  assert.equal((await getDebit(d1._id)).paymentStatus, "PAID");
  const d2now = await getDebit(d2._id);
  assert.equal(d2now.paidAmount, 200);
  assert.equal(d2now.paymentStatus, "PARTIALLY_PAID");

  // Advance: pay more than owed, then a new debit picks up the advance.
  await pay(vendor, 800); // 300 to d2, 500 advance
  const d3 = (await createDebit({ tender, vendor, items: [line(400)], date: "2026-04-01" })).data.debit;
  assert.equal(d3.paymentStatus, "PAID");
});

test("allocation snapshots store vendor and work names", async () => {
  const vendor = await makeVendor("user_1", "Sri Lakshmi Traders");
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(100)] });
  const c = await pay(vendor, 100);
  const a = await Alloc.findOne({ creditTransactionId: c.data.creditTransactionId }).lean();
  assert.equal(a.debitVendorName, "Sri Lakshmi Traders");
  assert.equal(a.debitWorkName, tender.workName);
});

/* ================================================================== */
/* Issue 1 – deleting a debit with an instant payment                  */
/* ================================================================== */

test("issue 1: deleting an instant debit reverses its leftover on other debits", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const old = (await createDebit({ tender, vendor, items: [line(300)], date: "2026-01-01" })).data.debit;

  const inst = await createDebit({
    tender,
    vendor,
    items: [line(1000)],
    date: "2026-02-01",
    extra: { paymentType: "INSTANT", paidAmount: 1300, paymentDate: "2026-02-01", paymentMode: "UPI" },
  });
  assert.equal(inst.status, 201);
  assert.equal(inst.data.debit.paymentStatus, "PAID");
  assert.equal((await getDebit(old._id)).paymentStatus, "PAID", "leftover 300 paid the old debit");

  const del = await api("DELETE", `/transaction/debit/${inst.data.debit._id}`);
  assert.equal(del.status, 200, JSON.stringify(del.data));

  const oldNow = await getDebit(old._id);
  assert.equal(oldNow.paidAmount, 0);
  assert.equal(oldNow.paymentStatus, "UNPAID");
  assert.equal(await Credit.countDocuments({ sourceDebitId: inst.data.debit._id }), 0);
});

test("issue 1b: instant credit cannot be edited or deleted directly", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const inst = await createDebit({
    tender,
    vendor,
    items: [line(100)],
    extra: { paymentType: "INSTANT", paidAmount: 100, paymentDate: "2026-02-01", paymentMode: "UPI" },
  });
  const credit = await Credit.findOne({ sourceDebitId: inst.data.debit._id }).lean();
  assert.equal((await api("DELETE", `/transaction/credit/${credit._id}`)).status, 400);
  const put = await api("PUT", `/transaction/credit/${credit._id}`, {
    vendorId: vendor._id, paymentDate: "2026-02-01", paymentMode: "UPI", totalPaidAmount: 50,
  });
  assert.equal(put.status, 400);
});

/* ================================================================== */
/* Issue 2 – deleting a partly paid debit                              */
/* ================================================================== */

test("issue 2: deleting a partly paid debit returns the money without leaking it", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor, items: [line(1000)], date: "2026-01-01" })).data.debit;
  const c = (await pay(vendor, 400)).data;

  assert.equal((await api("DELETE", `/transaction/debit/${d._id}`)).status, 200);
  const credit = await getCredit(c.creditTransactionId);
  assert.equal(credit.allocatedAmount, 0);
  assert.equal(credit.unallocatedAmount, 400);
  assert.equal((await getTender(tender._id)).amountUtilized, 0);
});

test("issue 2b: money freed by a deleted debit moves to the vendor's other open debit", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d1 = (await createDebit({ tender, vendor, items: [line(500)], date: "2026-01-01" })).data.debit;
  const d2 = (await createDebit({ tender, vendor, items: [line(500)], date: "2026-01-02" })).data.debit;
  const c = (await pay(vendor, 500)).data; // pays d1 fully

  await api("DELETE", `/transaction/debit/${d1._id}`);
  assert.equal((await getDebit(d2._id)).paymentStatus, "PAID");
  assert.equal((await getCredit(c.creditTransactionId)).unallocatedAmount, 0);
});

/* ================================================================== */
/* Issues 3 & 4 – editing debits                                       */
/* ================================================================== */

test("issue 3: moving a debit to another tender moves the budget usage", async () => {
  const vendor = await makeVendor();
  const t1 = await makeTender(10000);
  const t2 = await makeTender(10000);
  const d = (await createDebit({ tender: t1, vendor, items: [line(2500.5)] })).data.debit;

  const r = await api("PUT", `/transaction/debit/${d._id}`, {
    tenderId: t2._id, vendorId: vendor._id, items: [line(3000.25)], transactionDate: "2026-02-01",
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal((await getTender(t1._id)).amountUtilized, 0);
  assert.equal((await getTender(t2._id)).amountUtilized, 3000.25);
});

test("issue 3b: over-budget debit or edit is rejected and nothing changes", async () => {
  const vendor = await makeVendor();
  const t = await makeTender(1000);
  const bad = await createDebit({ tender: t, vendor, items: [line(1000.01)] });
  assert.equal(bad.status, 400);
  assert.match(bad.data.message, /Insufficient tender balance/);
  assert.equal(await Debit.countDocuments({ tenderId: t._id }), 0);

  const d = (await createDebit({ tender: t, vendor, items: [line(600)] })).data.debit;
  const r = await api("PUT", `/transaction/debit/${d._id}`, {
    tenderId: t._id, vendorId: vendor._id, items: [line(1200)], transactionDate: "2026-02-01",
  });
  assert.equal(r.status, 400);
  assert.equal((await getDebit(d._id)).grandTotal, 600);
  assert.equal((await getTender(t._id)).amountUtilized, 600);
});

test("issue 4: lowering a paid debit below what was paid gives the excess back", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor, items: [line(1000)] })).data.debit;
  const c = (await pay(vendor, 1000)).data;

  const r = await api("PUT", `/transaction/debit/${d._id}`, {
    tenderId: tender._id, vendorId: vendor._id, items: [line(600.4)], transactionDate: "2026-02-01",
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.debit.paymentStatus, "PAID");
  assert.equal(r.data.debit.paidAmount, 600.4);
  const credit = await getCredit(c.creditTransactionId);
  assert.equal(credit.unallocatedAmount, 399.6);
});

test("issue 4b: raising a debit total pulls in unused advance money", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor, items: [line(500)] })).data.debit;
  await pay(vendor, 800); // 300 advance

  const r = await api("PUT", `/transaction/debit/${d._id}`, {
    tenderId: tender._id, vendorId: vendor._id, items: [line(700)], transactionDate: "2026-02-01",
  });
  assert.equal(r.data.debit.paidAmount, 700);
  assert.equal(r.data.debit.paymentStatus, "PAID");
});

test("issue 4c: changing a debit's vendor moves the payments correctly", async () => {
  const vA = await makeVendor();
  const vB = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor: vA, items: [line(500)] })).data.debit;
  const cA = (await pay(vA, 500)).data;
  await pay(vB, 200); // B advance

  const r = await api("PUT", `/transaction/debit/${d._id}`, {
    tenderId: tender._id, vendorId: vB._id, items: [line(500)], transactionDate: "2026-02-01",
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.debit.paidAmount, 200, "B's advance applied");
  assert.equal((await getCredit(cA.creditTransactionId)).unallocatedAmount, 500, "A's money released");
  const allocs = await Alloc.find({ debitTransactionId: d._id }).populate("creditTransactionId").lean();
  assert.ok(allocs.every((a) => String(a.creditTransactionId.vendorId) === String(vB._id)));
});

test("instant debits cannot be edited", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const inst = await createDebit({
    tender, vendor, items: [line(100)],
    extra: { paymentType: "INSTANT", paidAmount: 100, paymentDate: "2026-02-01", paymentMode: "UPI" },
  });
  const r = await api("PUT", `/transaction/debit/${inst.data.debit._id}`, {
    tenderId: tender._id, vendorId: vendor._id, items: [line(50)], transactionDate: "2026-02-01",
  });
  assert.equal(r.status, 400);
});

/* ================================================================== */
/* Issues 5 & 6 – payment validation and sessions                      */
/* ================================================================== */

test("issue 5: invalid payments return 400 and don't leak sessions", async () => {
  const vendor = await makeVendor();
  const results = await Promise.all(
    Array.from({ length: 60 }, () => pay(vendor, 0)),
  );
  assert.ok(results.every((r) => r.status === 400));
  // Server still healthy and transactions still work afterwards.
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(10)] });
  assert.equal((await pay(vendor, 10)).status, 201);
});

test("issue 6: payment without vendor, or with another user's vendor, is rejected", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(100)] });

  const noVendor = await api("POST", "/transaction/credit", {
    paymentDate: "2026-03-01", paymentMode: "CASH", totalPaidAmount: 100,
  });
  assert.equal(noVendor.status, 400);

  const otherUsersVendor = await makeVendor("user_2");
  const r = await pay(otherUsersVendor, 100, "2026-03-01", "user_1");
  assert.equal(r.status, 400);
  assert.equal(await Credit.countDocuments({ vendorId: otherUsersVendor._id }), 0);
});

test("editing a payment amount re-matches debits and other payments", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor, items: [line(1000)], date: "2026-01-01" })).data.debit;
  const c1 = (await pay(vendor, 1000, "2026-02-01")).data;
  const c2 = (await pay(vendor, 300, "2026-02-02")).data; // advance

  const r = await api("PUT", `/transaction/credit/${c1.creditTransactionId}`, {
    vendorId: vendor._id, paymentDate: "2026-02-01", paymentMode: "BANK", totalPaidAmount: 600,
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal((await getDebit(d._id)).paidAmount, 900, "600 from c1 + 300 from c2");
  assert.equal((await getCredit(c2.creditTransactionId)).unallocatedAmount, 0);
});

test("editing a payment keeps its tender when the form doesn't send one", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const created = await api("POST", "/transaction/credit", {
    vendorId: vendor._id, tenderId: tender._id, paymentDate: "2026-02-01", paymentMode: "BANK", totalPaidAmount: 50,
  });
  await api("PUT", `/transaction/credit/${created.data.creditTransactionId}`, {
    vendorId: vendor._id, paymentDate: "2026-02-01", paymentMode: "UPI", totalPaidAmount: 60,
  });
  const c = await getCredit(created.data.creditTransactionId);
  assert.equal(String(c.tenderId), String(tender._id));
  assert.equal(c.paymentMode, "UPI");
});

test("deleting a payment lets other unused payments cover the debit", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const d = (await createDebit({ tender, vendor, items: [line(500)] })).data.debit;
  const c1 = (await pay(vendor, 500, "2026-02-01")).data;
  await pay(vendor, 500, "2026-02-02"); // advance

  assert.equal((await api("DELETE", `/transaction/credit/${c1.creditTransactionId}`)).status, 200);
  assert.equal((await getDebit(d._id)).paymentStatus, "PAID");
});

/* ================================================================== */
/* Tender protection & user isolation                                  */
/* ================================================================== */

test("tender edit ignores amountUtilized and blocks work value below spend", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender(1000);
  await createDebit({ tender, vendor, items: [line(800)] });

  const hack = await api("PUT", `/tender/${tender._id}`, { amountUtilized: 0 });
  assert.equal(hack.status, 200);
  assert.equal((await getTender(tender._id)).amountUtilized, 800);

  const shrink = await api("PUT", `/tender/${tender._id}`, { tenderValue: 500 });
  assert.equal(shrink.status, 400);
});

test("users can't see or change each other's transactions", async () => {
  const vendor = await makeVendor("user_1");
  const tender = await makeTender(10000, "user_1");
  const d = (await createDebit({ tender, vendor, items: [line(100)] })).data.debit;

  assert.equal((await api("GET", `/transaction/debit/${d._id}`, undefined, "user_2")).status, 404);
  assert.equal((await api("DELETE", `/transaction/debit/${d._id}`, undefined, "user_2")).status, 404);
  const list = await api("GET", "/transaction/debit", undefined, "user_2");
  assert.ok(list.data.every((x) => x.ownerId === "user_2"));
});

test("vendor ledger totals and running balance are consistent", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(333.33, 3, 18)], date: "2026-01-01" });
  await pay(vendor, 500.5, "2026-01-10");

  const r = await api("GET", `/ledger/vendor/${vendor._id}`);
  assert.equal(r.status, 200);
  assert.equal(r.data.summary.totalPayable, 1179.99);
  assert.equal(r.data.summary.totalPaid, 500.5);
  assert.equal(clientMoney.round2(r.data.summary.outstandingBalance), 679.49);
  assert.equal(clientMoney.round2(r.data.ledger.at(-1).balance), 679.49);
});

/* ================================================================== */
/* Contacts – email uniqueness (found by these tests)                  */
/* ================================================================== */

test("contacts: many without email, blank email, duplicate real email rejected", async () => {
  const mk = (body) => api("POST", "/contact/newcontact", { contactType: "Vendor", address: "x", ...body }, "user_c");
  assert.equal((await mk({ name: "A", phone: "8000000001" })).status, 201);
  assert.equal((await mk({ name: "B", phone: "8000000002" })).status, 201);
  assert.equal((await mk({ name: "C", phone: "8000000003", email: "" })).status, 201);
  assert.equal((await mk({ name: "D", phone: "8000000004", email: "  " })).status, 201);
  assert.equal((await mk({ name: "E", phone: "8000000005", email: "a@b.com" })).status, 201);
  assert.equal((await mk({ name: "F", phone: "8000000006", email: "A@B.com" })).status, 409, "same email, different case");
  assert.equal((await mk({ name: "G", phone: "8000000001" })).status, 409, "same phone");
  // Another user can reuse the same email/phone.
  const other = await api("POST", "/contact/newcontact", { name: "H", contactType: "Vendor", address: "x", phone: "8000000005", email: "a@b.com" }, "user_d");
  assert.equal(other.status, 201);

  // Clearing an email on edit works and doesn't collide.
  const e = (await api("GET", "/contact", undefined, "user_c")).data.find((c) => c.name === "E");
  const upd = await api("PUT", `/contact/${e._id}`, { email: "" }, "user_c");
  assert.equal(upd.status, 200, JSON.stringify(upd.data));
  assert.equal(upd.data.email, undefined);
});

test("migration replaces the old sparse email index and cleans blank emails", async () => {
  const { fixContactEmailIndex } = await import(srv("utils/migrations.js"));
  const Contact = mongoose.model("Contact");
  const coll = Contact.collection;

  // Recreate the production state: old index + docs with "" emails.
  // (Production can't hold duplicate no-email contacts while the old index exists.)
  await coll.deleteMany({});
  await coll.dropIndex("owner_email_unique");
  await coll.createIndex({ ownerId: 1, email: 1 }, { unique: true, sparse: true, name: "ownerId_1_email_1" });
  await coll.insertOne({ ownerId: "user_m", name: "Old", contactType: "Vendor", phone: "7000000001", address: "x", email: "" });

  await fixContactEmailIndex();
  await fixContactEmailIndex(); // idempotent

  const names = (await coll.indexes()).map((i) => i.name);
  assert.ok(!names.includes("ownerId_1_email_1"));
  assert.ok(names.includes("owner_email_unique"));
  assert.equal(await coll.countDocuments({ email: "" }), 0);
  const r = await api("POST", "/contact/newcontact", { name: "New", contactType: "Vendor", address: "x", phone: "7000000002" }, "user_m");
  assert.equal(r.status, 201);
});

/* ================================================================== */
/* Contact delete guard, tender edit rules                             */
/* ================================================================== */

test("a contact with debits or payments can't be deleted; one without can", async () => {
  const used = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor: used, items: [line(100)] });
  const blocked = await api("DELETE", `/contact/${used._id}`);
  assert.equal(blocked.status, 409);
  assert.match(blocked.data.message, /1 debit/);
  assert.equal((await api("GET", `/contact/${used._id}`)).status, 200, "still there");

  const paidOnly = await makeVendor();
  await pay(paidOnly, 50);
  assert.equal((await api("DELETE", `/contact/${paidOnly._id}`)).status, 409);

  const unused = await makeVendor();
  assert.equal((await api("DELETE", `/contact/${unused._id}`)).status, 200);
  assert.equal((await api("GET", `/contact/${unused._id}`)).status, 404);
});

test("editing a tender without changing value or percentage keeps its stored work value", async () => {
  const tender = await makeTender(7847705, "user_1", 2.79); // exact 7,628,754.03
  await Tender.updateOne({ _id: tender._id }, { $set: { workValue: 7628754 } }); // whole rupees, as entered
  const same = await api("PUT", `/tender/${tender._id}`, { tenderValue: 7847705, tenderPercentage: 2.79, department: "PWD (renamed)" });
  assert.equal(same.status, 200, JSON.stringify(same.data));
  assert.equal(same.data.workValue, 7628754, "kept as stored");
  assert.equal(same.data.department, "PWD (renamed)");

  const changed = await api("PUT", `/tender/${tender._id}`, { tenderValue: 7847705, tenderPercentage: 2.8 });
  assert.equal(changed.data.workValue, 7627969.26, "recalculated when the percentage changes");
});

test("an emptied optional tender field is cleared on edit", async () => {
  const tender = await makeTender();
  await api("PUT", `/tender/${tender._id}`, { emd1: 12500.5, mbookNumber: "MB-9" });
  const r = await api("PUT", `/tender/${tender._id}`, { emd1: null, mbookNumber: null });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.emd1, undefined);
  assert.equal(r.data.mbookNumber, undefined);
  const raw = await Tender.findById(tender._id).lean();
  assert.ok(!("emd1" in raw) && !("mbookNumber" in raw), "fields removed from the record");
});

/* ================================================================== */
/* Payment receipt PDF                                                 */
/* ================================================================== */

test("payment receipt downloads as a complete PDF (also with no debits applied)", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(1000, 1, 18)] });
  const applied = await pay(vendor, 1500.5); // ₹1,180 applied, ₹320.50 advance
  const advanceOnly = await pay(await makeVendor(), 99.99); // vendor with no debits

  for (const id of [applied.data.creditTransactionId, advanceOnly.data.creditTransactionId]) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000); // a stalled PDF fails here
    const res = await fetch(`${baseUrl}/transaction/credit/${id}/receipt`, { headers: { "x-user": "user_1" }, signal: ctrl.signal });
    const buf = Buffer.from(await res.arrayBuffer());
    clearTimeout(timer);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "application/pdf");
    assert.match(res.headers.get("content-disposition"), /Payment-Receipt-[0-9A-F]{8}\.pdf/);
    assert.equal(buf.subarray(0, 5).toString(), "%PDF-");
    assert.ok(buf.subarray(-1024).toString().includes("%%EOF"), "PDF is complete");
    assert.ok(buf.length > 5000, "fonts embedded");
  }
});

test("receipt amount in words uses the Indian system", async () => {
  const { amountInWords } = await import(srv("utils/generatePaymentReceipt.js"));
  assert.equal(amountInWords(125000), "Rupees One Lakh Twenty Five Thousand Only");
  assert.equal(amountInWords(13300.5), "Rupees Thirteen Thousand Three Hundred and Fifty Paise Only");
  assert.equal(amountInWords(37319978), "Rupees Three Crore Seventy Three Lakh Nineteen Thousand Nine Hundred Seventy Eight Only");
  assert.equal(amountInWords(0.07), "Rupees Zero and Seven Paise Only");
});

/* ================================================================== */
/* Tender delete / archive                                             */
/* ================================================================== */

test("tender usage reports debits and payments", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(1000)] });
  await createDebit({ tender, vendor, items: [line(500.5)] });
  await pay(vendor, 1200);
  const r = await api("GET", `/tender/${tender._id}/usage`);
  assert.equal(r.status, 200);
  assert.deepEqual(
    { debits: r.data.debits, debitTotal: r.data.debitTotal, paidOnDebits: r.data.paidOnDebits, paymentsApplied: r.data.paymentsApplied, canDelete: r.data.canDelete },
    { debits: 2, debitTotal: 1500.5, paidOnDebits: 1200, paymentsApplied: 1, canDelete: false },
  );
});

test("a tender with debits can't be deleted, and nothing changes", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  await createDebit({ tender, vendor, items: [line(250)] });
  const r = await api("DELETE", `/tender/${tender._id}`, { confirmNoticeNo: tender.tenderNoticeNo });
  assert.equal(r.status, 409);
  assert.match(r.data.message, /1 debit/);
  assert.equal(r.data.usage.debits, 1);
  assert.equal((await api("GET", `/tender/${tender._id}`)).status, 200, "still there");
});

test("deleting a tender needs the exact notice number", async () => {
  const tender = await makeTender();
  const wrong = await api("DELETE", `/tender/${tender._id}`, { confirmNoticeNo: "nope" });
  assert.equal(wrong.status, 400);
  const missing = await api("DELETE", `/tender/${tender._id}`);
  assert.equal(missing.status, 400);
  assert.equal((await api("GET", `/tender/${tender._id}`)).status, 200);
});

test("an unused tender is deleted permanently; payments that named it keep their money", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const p = await api("POST", "/transaction/credit", {
    vendorId: vendor._id, tenderId: tender._id, paymentDate: "2026-03-01", paymentMode: "CASH", totalPaidAmount: 75,
  });
  const r = await api("DELETE", `/tender/${tender._id}`, { confirmNoticeNo: ` ${tender.tenderNoticeNo} ` });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.paymentsUnlinked, 1);
  assert.equal((await api("GET", `/tender/${tender._id}`)).status, 404);
  const credit = await getCredit(p.data.creditTransactionId);
  assert.equal(credit.totalPaidAmount, 75);
  assert.equal(credit.tenderId, undefined);
  // another user's tender can't be deleted
  const other = await makeTender(1000, "user_2");
  assert.equal((await api("DELETE", `/tender/${other._id}`, { confirmNoticeNo: other.tenderNoticeNo })).status, 404);
});

test("archived tenders are hidden by default, blocked for new debits, and can be restored", async () => {
  const vendor = await makeVendor();
  const tender = await makeTender();
  const a = await api("PATCH", `/tender/${tender._id}/archive`);
  assert.equal(a.status, 200);
  assert.equal(a.data.isArchived, true);

  const ids = async (q = "") => (await api("GET", `/tender${q}`)).data.map((t) => t._id);
  assert.ok(!(await ids()).includes(tender._id), "hidden by default");
  assert.ok((await ids("?archived=include")).includes(tender._id));
  assert.ok((await ids("?archived=only")).includes(tender._id));

  const blocked = await createDebit({ tender, vendor, items: [line(10)] });
  assert.equal(blocked.status, 400, "no new debits on an archived tender");

  const u = await api("PATCH", `/tender/${tender._id}/unarchive`);
  assert.equal(u.data.isArchived, false);
  assert.ok((await ids()).includes(tender._id));
  assert.equal((await createDebit({ tender, vendor, items: [line(10)] })).status, 201);
});

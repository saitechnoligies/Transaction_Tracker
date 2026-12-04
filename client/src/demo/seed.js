/**
 * Sample company for demo mode: a small civil contractor with three works,
 * five suppliers, ~5 months of purchases and payments.
 *
 * Built through the demo API itself (same rules as the real server), so
 * every total, payment match and ledger balance is consistent. Dates are
 * relative to today, so "this month" figures always have something in them.
 */
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function seedDemo(dispatch) {
  const post = (url, body) => dispatch("POST", url, body)[1];

  /* Contacts */
  const v = {};
  [
    ["steel", { name: "Sri Lakshmi Steel Traders", contactType: "Vendor", phone: "9848012345", email: "accounts@srilakshmisteel.example", gstin: "36AABCS1429B1Z5", address: "Plot 14, Industrial Estate, Kukatpally, Hyderabad" }],
    ["cement", { name: "Mohan Cement Agencies", contactType: "Vendor", phone: "9849023456", gstin: "36AAFCM5521K1Z2", address: "Station Road, Warangal" }],
    ["sand", { name: "Ganesh Sand & Aggregates", contactType: "Vendor", phone: "9866034567", address: "NH-65, Nalgonda" }],
    ["elec", { name: "Bharat Electricals", contactType: "Vendor", phone: "9959045678", email: "sales@bharatelectricals.example", address: "MG Road, Secunderabad" }],
    ["labour", { name: "Ravi Kumar (Mason)", contactType: "Contractor", phone: "9701056789", address: "Ward 7, Suryapet" }],
  ].forEach(([key, body]) => (v[key] = post("/contact/newcontact", body)._id));
  post("/contact/newcontact", { name: "District Panchayat Office", contactType: "Client", phone: "08682224455", address: "Collectorate Complex, Nalgonda" });

  /* Items */
  const it = {};
  [
    ["cement", { itemName: "Cement OPC 53 grade", itemCode: "CEM-53", unit: "bags", price: 385, taxPercentage: 28 }],
    ["tmt", { itemName: "TMT steel bar 12 mm", itemCode: "TMT-12", unit: "kg", price: 68, taxPercentage: 18 }],
    ["sand", { itemName: "River sand", itemCode: "SND-R", unit: "tons", price: 1450, taxPercentage: 5 }],
    ["agg", { itemName: "Aggregate 20 mm", itemCode: "AGG-20", unit: "tons", price: 1200, taxPercentage: 5 }],
    ["brick", { itemName: "Red bricks", itemCode: "BRK-RED", unit: "nos", price: 9.2, taxPercentage: 12 }],
    ["conduit", { itemName: "PVC conduit 25 mm", itemCode: "PVC-25", unit: "m", price: 42, taxPercentage: 18 }],
    ["wire", { itemName: "Copper wire 2.5 sq mm", itemCode: "CU-2.5", unit: "coil", price: 2350, taxPercentage: 18 }],
    ["mason", { itemName: "Masonry labour", itemCode: "LAB-MAS", unit: "day", price: 900, taxPercentage: 0 }],
  ].forEach(([key, body]) => (it[key] = post("/item/newitem", body)._id));

  /* Tenders */
  const tender = (body) => post("/tender/newtender", { tendererName: "Demo Constructions", ...body })._id;
  const road = tender({ department: "Roads & Buildings", tenderNoticeNo: "R&B/NLG/2026/014", workName: "Road widening, NH-65 Suryapet stretch", placeOfWork: "Suryapet", tenderDate: daysAgo(190), tenderValue: 4800000, tenderPercentage: 2.5, emd1: 48000, fsd: 96000, mbookNumber: "MB-2231" });
  const school = tender({ department: "School Education", tenderNoticeNo: "SE/NLG/2026/007", workName: "Govt. High School building, Nalgonda", placeOfWork: "Nalgonda", tenderDate: daysAgo(175), tenderValue: 2600000, tenderPercentage: 0, emd1: 26000 });
  const water = tender({ department: "Panchayat Raj", tenderNoticeNo: "PR/MLG/2026/031", workName: "Village water tank & pipeline, Miryalaguda", placeOfWork: "Miryalaguda", tenderDate: daysAgo(130), tenderValue: 1450000, tenderPercentage: 1.2 });

  /* Purchases */
  const line = (key, quantity) => ({ itemId: it[key], quantity, price: undefined, taxPercentage: undefined });
  const withRates = (lines) =>
    lines.map((l) => {
      if (!l.itemId) return l;
      const master = dispatch("GET", `/item/${l.itemId}`)[1];
      return { ...l, price: master.price, taxPercentage: master.taxPercentage };
    });
  const debit = (days, tenderId, vendor, lines, extra = {}) =>
    post("/transaction/debit", { tenderId, vendorId: v[vendor], transactionDate: daysAgo(days), items: withRates(lines), ...extra });

  debit(160, road, "cement", [line("cement", 400)], { referenceNumber: "MCA-1041" });
  debit(152, road, "steel", [line("tmt", 3500), { itemName: "Binding wire", unit: "kg", quantity: 60, price: 85, taxPercentage: 18 }], { referenceNumber: "SLS-2207" });
  debit(140, school, "sand", [line("sand", 40), line("agg", 30)], { referenceNumber: "GSA-118" });
  debit(128, school, "cement", [line("cement", 300), line("brick", 6000)], { referenceNumber: "MCA-1088" });
  debit(115, school, "labour", [line("mason", 120)], { referenceNumber: "RK-07", notes: "Foundation and plinth masonry" });
  debit(101, water, "steel", [line("tmt", 1800)], { referenceNumber: "SLS-2290" });
  debit(92, school, "elec", [line("conduit", 600), line("wire", 12)], { referenceNumber: "BE-554" });
  debit(80, water, "sand", [line("sand", 18), line("agg", 25)], { referenceNumber: "GSA-131", paymentType: "INSTANT", paidAmount: 58905, paymentDate: daysAgo(80), paymentMode: "CASH" });
  debit(66, road, "cement", [line("cement", 500)], { referenceNumber: "MCA-1132" });
  debit(51, water, "labour", [line("mason", 60)], { referenceNumber: "RK-11" });
  debit(38, road, "steel", [line("tmt", 4200)], { referenceNumber: "SLS-2344" });
  debit(24, school, "elec", [line("wire", 8), { itemName: "LED panel 2x2 ft", unit: "nos", quantity: 40, price: 1150, taxPercentage: 18 }], { referenceNumber: "BE-601" });
  debit(12, road, "sand", [line("agg", 60)], { referenceNumber: "GSA-163" });
  debit(4, water, "cement", [line("cement", 150)], { referenceNumber: "MCA-1170" });

  /* Payments (matched to the oldest unpaid bills automatically) */
  const pay = (days, vendor, mode, amount, referenceNo, notes) =>
    post("/transaction/credit", { vendorId: v[vendor], paymentDate: daysAgo(days), paymentMode: mode, totalPaidAmount: amount, referenceNo, notes });

  pay(145, "cement", "BANK", 100000, "UTR2604118812");
  pay(135, "steel", "BANK", 200000, "UTR2604229034");
  pay(120, "sand", "UPI", 120000, "UPI-55120931");
  pay(110, "cement", "CHEQUE", 150000, "CHQ 004512");
  pay(95, "labour", "CASH", 60000, "", "Weekly wages, weeks 1–8");
  pay(70, "steel", "BANK", 150000, "UTR2606041177");
  pay(45, "elec", "BANK", 50000, "UTR2606280451");
  pay(30, "cement", "UPI", 200000, "UPI-55302214");
  pay(15, "labour", "CASH", 54000, "", "Wages up to date");
  pay(8, "steel", "CHEQUE", 100000, "CHQ 004588", "Part payment against SLS-2344");
  pay(3, "sand", "BANK", 90000, "UTR2607190020", "Advance for next aggregate load");

  /* The school building is finished */
  dispatch("PATCH", `/tender/${school}/complete`);
}

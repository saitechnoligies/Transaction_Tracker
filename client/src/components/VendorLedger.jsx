// // import { useEffect, useState } from "react";
// // import axiosInstance from "../apis/axiosInstance";

// // function VendorLedger() {
// //   const [vendors, setVendors] = useState([]);
// //   const [vendorId, setVendorId] = useState("");
// //   const [ledger, setLedger] = useState([]);
// //   const [balance, setBalance] = useState(0);
// //   const [loading, setLoading] = useState(false);

// //   useEffect(() => {
// //     axiosInstance.get("/contact").then(res =>
// //       setVendors(res.data.filter(v => v.contactType === "Vendor"))
// //     );
// //   }, []);

// //   const loadLedger = async () => {
// //     if (!vendorId) return;

// //     try {
// //       setLoading(true);
// //       const res = await axiosInstance.get(
// //         `/ledger/vendor/${vendorId}`
// //       );
// //       setLedger(res.data.ledger);
// //       setBalance(res.data.balance);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6">
// //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">

// //         <h1 className="text-2xl font-semibold mb-6">
// //           Vendor Ledger
// //         </h1>

// //         {/* Vendor Selector */}
// //         <div className="flex gap-4 mb-6">
// //           <select
// //             className="border rounded-lg p-2 w-72"
// //             value={vendorId}
// //             onChange={e => setVendorId(e.target.value)}
// //           >
// //             <option value="">Select Vendor</option>
// //             {vendors.map(v => (
// //               <option key={v._id} value={v._id}>
// //                 {v.name}
// //               </option>
// //             ))}
// //           </select>

// //           <button
// //             onClick={loadLedger}
// //             className="bg-blue-600 text-white px-6 rounded-lg"
// //           >
// //             View Ledger
// //           </button>
// //         </div>

// //         {/* Balance */}
// //         {vendorId && (
// //           <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
// //             <p className="text-sm text-yellow-700">Current Payable</p>
// //             <p className="text-3xl font-bold text-yellow-800">
// //               ₹{balance.toFixed(2)}
// //             </p>
// //           </div>
// //         )}

// //         {/* Ledger Table */}
// //         {loading && <p>Loading ledger…</p>}

// //         {!loading && ledger.length > 0 && (
// //           <table className="w-full border rounded-xl text-sm">
// //             <thead className="bg-gray-100">
// //               <tr>
// //                 <th className="p-3 text-left">Date</th>
// //                 <th className="p-3 text-left">Description</th>
// //                 <th className="p-3 text-right">Debit</th>
// //                 <th className="p-3 text-right">Credit</th>
// //                 <th className="p-3 text-right">Balance</th>
// //               </tr>
// //             </thead>

// //             {/* <tbody className="divide-y">
// //               {ledger.map((l, idx) => (
// //                 <tr key={idx} className="hover:bg-gray-50">
// //                   <td className="p-3">
// //                     {new Date(l.date).toLocaleDateString()}
// //                   </td>

// //                   <td className="p-3">{l.description}</td>

// //                   <td className="p-3 text-right text-red-600">
// //                     {l.debit ? `₹${l.debit}` : "—"}
// //                   </td>

// //                   <td className="p-3 text-right text-green-600">
// //                     {l.credit ? `₹${l.credit}` : "—"}
// //                   </td>

// //                   <td className="p-3 text-right font-semibold">
// //                     ₹{l.balance.toFixed(2)}
// //                   </td>
// //                 </tr>
// //               ))}
// //             </tbody> */}
// //           <tbody className="divide-y">
// //   {ledger.map((l, idx) => (
// //     <tr key={idx} className="hover:bg-gray-50 align-top">
// //       {/* Date */}
// //       <td className="p-3">
// //         {new Date(l.date).toLocaleDateString()}
// //       </td>

// //       {/* Description */}
// //       <td className="p-3">
// //         {l.type === "DEBIT" ? (
// //           <div className="space-y-1">
// //             <p className="font-semibold text-gray-800">
// //               {l.itemName}
// //             </p>
// //             <p className="text-xs text-gray-500">
// //               Qty: {l.quantity} {l.unit}
// //             </p>
// //             {/* <p className="text-xs text-gray-500">
// //               Vendor: {l.vendorName}
// //             </p> */}
// //             <p className="text-xs text-gray-500">
// //               Work: {l.workName || "General"}
// //             </p>
// //           </div>
// //         ) : (
// //           <span className="text-green-700 font-medium">
// //             {l.description}
// //           </span>
// //         )}
// //       </td>

// //       {/* Debit */}
// //       <td className="p-3 text-right text-red-600">
// //         {l.debit ? `₹${l.debit}` : "—"}
// //       </td>

// //       {/* Credit */}
// //       <td className="p-3 text-right text-green-600">
// //         {l.credit ? `₹${l.credit}` : "—"}
// //       </td>

// //       {/* Balance */}
// //       <td className="p-3 text-right font-semibold">
// //         ₹{l.balance.toFixed(2)}
// //       </td>
// //     </tr>
// //   ))}
// // </tbody>

// //           </table>
// //         )}

// //         {!loading && vendorId && ledger.length === 0 && (
// //           <p className="text-gray-400">
// //             No transactions for this vendor
// //           </p>
// //         )}
// //       </div>
// //     </div>
// //   );
// // }

// // export default VendorLedger;

// import { useEffect, useState } from "react";
// import axiosInstance from "../apis/axiosInstance";

// /* ---------------- Summary Cards ---------------- */

// function LedgerSummaryCards({
//   totalPayable = 0,
//   totalPaid = 0,
//   outstandingBalance = 0,
// }) {
//   return (
//     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
//       <div className="bg-red-50 border border-red-200 rounded-xl p-4">
//         <p className="text-sm text-red-700">Total Payable</p>
//         <p className="text-2xl font-bold text-red-800">
//           ₹{totalPayable.toFixed(2)}
//         </p>
//       </div>

//       <div className="bg-green-50 border border-green-200 rounded-xl p-4">
//         <p className="text-sm text-green-700">Total Paid</p>
//         <p className="text-2xl font-bold text-green-800">
//           ₹{totalPaid.toFixed(2)}
//         </p>
//       </div>

//       <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
//         <p className="text-sm text-yellow-700">Outstanding Balance</p>
//         <p className="text-2xl font-bold text-yellow-800">
//           ₹{outstandingBalance.toFixed(2)}
//         </p>
//       </div>
//     </div>
//   );
// }

// /* ---------------- Vendor Ledger Page ---------------- */

// function VendorLedger() {
//   const [fromDate, setFromDate] = useState("");
//   const [toDate, setToDate] = useState("");

//   const [vendors, setVendors] = useState([]);
//   const [vendorId, setVendorId] = useState("");
//   const [ledger, setLedger] = useState([]);
//   const [summary, setSummary] = useState({
//     totalPayable: 0,
//     totalPaid: 0,
//     outstandingBalance: 0,
//   });

//   const [loading, setLoading] = useState(false);

//   /* Load vendors */
//   useEffect(() => {
//     axiosInstance
//       .get("/contact")
//       .then((res) =>
//         setVendors(res.data.filter((v) => v.contactType === "Vendor"))
//       );
//   }, []);

//   /* Load ledger */
//   //     if (!vendorId) return;

//   //     try {
//   //       setLoading(true);
//   //       const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`);

//   //       setLedger(res.data.ledger);
//   //       setSummary({
//   //         totalPayable: res.data.totalPayable,
//   //         totalPaid: res.data.totalPaid,
//   //         outstandingBalance: res.data.outstandingBalance,
//   //       });
//   //     } finally {
//   //       setLoading(false);
//   //     }
//   //   };

//   const loadLedger = async () => {
//     if (!vendorId) return;

//     try {
//       setLoading(true);

//       const params = {};
//       if (fromDate) params.from = fromDate;
//       if (toDate) params.to = toDate;

//       const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`, {
//         params,
//       });

//       setLedger(res.data.ledger);
//       setSummary({
//         totalPayable: Number(res.data.totalPayable || 0),
//         totalPaid: Number(res.data.totalPaid || 0),
//         outstandingBalance: Number(res.data.outstandingBalance || 0),
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gray-100 p-6">
//       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">
//         <h1 className="text-2xl font-semibold mb-6">Vendor Ledger</h1>

//         {/* Vendor Selection */}
        

//         <div className="flex flex-wrap gap-4 mb-6 items-end">
//           {/* Vendor */}
//           <select
//             className="border rounded-lg p-2 w-72"
//             value={vendorId}
//             onChange={(e) => setVendorId(e.target.value)}
//           >
//             <option value="">Select Vendor</option>
//             {vendors.map((v) => (
//               <option key={v._id} value={v._id}>
//                 {v.name}
//               </option>
//             ))}
//           </select>

//           {/* From Date */}
//           <div>
//             <label className="text-xs text-gray-500">From</label>
//             <input
//               type="date"
//               value={fromDate}
//               onChange={(e) => setFromDate(e.target.value)}
//               className="border rounded-lg p-2"
//             />
//           </div>

//           {/* To Date */}
//           <div>
//             <label className="text-xs text-gray-500">To</label>
//             <input
//               type="date"
//               value={toDate}
//               onChange={(e) => setToDate(e.target.value)}
//               className="border rounded-lg p-2"
//             />
//           </div>

//           {/* Apply */}
//           <button
//             onClick={loadLedger}
//             className="bg-blue-600 text-white px-6 py-2 rounded-lg"
//           >
//             Apply Filter
//           </button>
//         </div>

//         {/* Summary Cards */}
//         {vendorId && (
//           <LedgerSummaryCards
//             totalPayable={summary.totalPayable}
//             totalPaid={summary.totalPaid}
//             outstandingBalance={summary.outstandingBalance}
//           />
//         )}

//         {/* Ledger Table */}
//         {loading && (
//           <p className="text-center text-gray-500">Loading ledger…</p>
//         )}

//         {!loading && ledger.length > 0 && (
//           <table className="w-full border rounded-xl text-sm">
//             <thead className="bg-gray-100">
//               <tr>
//                 <th className="p-3 text-left">Date</th>
//                 <th className="p-3 text-left">Details</th>
//                 <th className="p-3 text-right">Debit</th>
//                 <th className="p-3 text-right">Credit</th>
//                 <th className="p-3 text-right">Balance</th>
//               </tr>
//             </thead>

//             <tbody className="divide-y">
//               {ledger.map((l, idx) => (
//                 <tr key={idx} className="hover:bg-gray-50 align-top">
//                   {/* Date */}
//                   <td className="p-3">
//                     {new Date(l.date).toLocaleDateString()}
//                   </td>

//                   {/* Details */}
//                   <td className="p-3">
//                     {l.type === "DEBIT" ? (
//                       <div className="space-y-1">
//                         <p className="font-semibold text-gray-800">
//                           {l.itemName}
//                         </p>
//                         <p className="text-xs text-gray-500">
//                           Qty: {l.quantity} {l.unit}
//                         </p>
//                         <p className="text-xs text-gray-500">
//                           Vendor: {l.vendorName}
//                         </p>
//                         <p className="text-xs text-gray-500">
//                           Work: {l.workName || "General"}
//                         </p>
//                       </div>
//                     ) : (
//                       <span className="font-medium text-green-700">
//                         {l.description}
//                       </span>
//                     )}
//                   </td>

//                   {/* Debit */}
//                   <td className="p-3 text-right text-red-600">
//                     {l.debit ? `₹${l.debit}` : "—"}
//                   </td>

//                   {/* Credit */}
//                   <td className="p-3 text-right text-green-600">
//                     {l.credit ? `₹${l.credit}` : "—"}
//                   </td>

//                   {/* Balance */}
//                   <td className="p-3 text-right font-semibold">
//                     ₹{l.balance.toFixed(2)}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         )}

//         {!loading && vendorId && ledger.length === 0 && (
//           <p className="text-gray-400">No transactions for this vendor</p>
//         )}
//       </div>
//     </div>
//   );
// }

// export default VendorLedger;


import { useEffect, useState } from "react";
import axiosInstance from "../apis/axiosInstance";

/* ---------------- Summary Cards ---------------- */

function LedgerSummaryCards({
  totalPayable = 0,
  totalPaid = 0,
  outstandingBalance = 0,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <p className="text-sm text-red-700">Total Payable</p>
        <p className="text-2xl font-bold text-red-800">
          ₹{Number(totalPayable).toFixed(2)}
        </p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <p className="text-sm text-green-700">Total Paid</p>
        <p className="text-2xl font-bold text-green-800">
          ₹{Number(totalPaid).toFixed(2)}
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-sm text-yellow-700">Outstanding Balance</p>
        <p className="text-2xl font-bold text-yellow-800">
          ₹{Number(outstandingBalance).toFixed(2)}
        </p>
      </div>
    </div>
  );
}

/* ---------------- Vendor Ledger Page ---------------- */

function VendorLedger() {
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState("");
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [summary, setSummary] = useState({
    totalPayable: 0,
    totalPaid: 0,
    outstandingBalance: 0,
  });

  // 🔹 Entry filter: ALL | DEBIT | CREDIT
  const [entryFilter, setEntryFilter] = useState("ALL");

  /* ---------------- Load Vendors ---------------- */
  useEffect(() => {
    axiosInstance.get("/contact").then((res) =>
      setVendors(res.data.filter((v) => v.contactType === "Vendor"))
    );
  }, []);

  /* ---------------- Load Ledger ---------------- */
  const loadLedger = async () => {
    if (!vendorId) return;

    try {
      setLoading(true);

      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`, {
        params,
      });

      setLedger(res.data.ledger || []);
      setSummary({
        totalPayable: Number(res.data.totalPayable || 0),
        totalPaid: Number(res.data.totalPaid || 0),
        outstandingBalance: Number(res.data.outstandingBalance || 0),
      });
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Filtered Ledger (UI only) ---------------- */
  const visibleLedger = ledger.filter((l) => {
    if (entryFilter === "DEBIT") return l.type === "DEBIT";
    if (entryFilter === "CREDIT") return l.type === "CREDIT";
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-6">Vendor Ledger</h1>

        {/* ---------------- Filters ---------------- */}
        <div className="flex flex-wrap gap-4 mb-6 items-end">
          <select
            className="border rounded-lg p-2 w-72"
            value={vendorId}
            onChange={(e) => setVendorId(e.target.value)}
          >
            <option value="">Select Vendor</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>

          <div>
            <label className="text-xs text-gray-500">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border rounded-lg p-2"
            />
          </div>

          <div>
            <label className="text-xs text-gray-500">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border rounded-lg p-2"
            />
          </div>

          <button
            onClick={loadLedger}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg"
          >
            Apply Filter
          </button>
        </div>

        {/* ---------------- Summary ---------------- */}
        {vendorId && (
          <LedgerSummaryCards
            totalPayable={summary.totalPayable}
            totalPaid={summary.totalPaid}
            outstandingBalance={summary.outstandingBalance}
          />
        )}

        {/* ---------------- Entry Type Toggle ---------------- */}
        {vendorId && (
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setEntryFilter("ALL")}
              className={`px-4 py-2 rounded-lg text-sm font-medium border
                ${
                  entryFilter === "ALL"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
            >
              All Entries
            </button>

            <button
              onClick={() => setEntryFilter("DEBIT")}
              className={`px-4 py-2 rounded-lg text-sm font-medium border
                ${
                  entryFilter === "DEBIT"
                    ? "bg-red-600 text-white border-red-600"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
            >
              Expenses (Debits)
            </button>

            <button
              onClick={() => setEntryFilter("CREDIT")}
              className={`px-4 py-2 rounded-lg text-sm font-medium border
                ${
                  entryFilter === "CREDIT"
                    ? "bg-green-600 text-white border-green-600"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
            >
              Payments (Credits)
            </button>
          </div>
        )}

        {/* ---------------- Ledger Table ---------------- */}
        {loading && (
          <p className="text-center text-gray-500">Loading ledger…</p>
        )}

        {!loading && visibleLedger.length > 0 && (
          <table className="w-full border rounded-xl text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Details</th>
                <th className="p-3 text-right">Debit</th>
                <th className="p-3 text-right">Credit</th>
                <th className="p-3 text-right">Balance</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {visibleLedger.map((l, idx) => (
                <tr key={idx} className="hover:bg-gray-50 align-top">
                  <td className="p-3">
                    {new Date(l.date).toLocaleDateString()}
                  </td>

                  <td className="p-3">
                    {l.type === "DEBIT" ? (
                      <div className="space-y-1">
                        <p className="font-semibold">{l.itemName}</p>
                        <p className="text-xs text-gray-500">
                          Qty: {l.quantity} {l.unit}
                        </p>
                        <p className="text-xs text-gray-500">
                          Work: {l.workName || "General"}
                        </p>
                      </div>
                    ) : (
                      <span className="font-medium text-green-700">
                        {l.description}
                      </span>
                    )}
                  </td>

                  <td className="p-3 text-right text-red-600">
                    {l.debit ? `₹${l.debit}` : "—"}
                  </td>

                  <td className="p-3 text-right text-green-600">
                    {l.credit ? `₹${l.credit}` : "—"}
                  </td>

                  <td className="p-3 text-right font-semibold">
                    ₹{Number(l.balance || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && vendorId && visibleLedger.length === 0 && (
          <p className="text-gray-400">
            No{" "}
            {entryFilter === "DEBIT"
              ? "debit"
              : entryFilter === "CREDIT"
              ? "credit"
              : ""}{" "}
            entries found
          </p>
        )}
      </div>
    </div>
  );
}

export default VendorLedger;

// // // // // // // // // // import { useEffect, useState } from "react";
// // // // // // // // // // import { useNavigate } from "react-router-dom";
// // // // // // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // // // // // function CreditTransactionList() {
// // // // // // // // // //   const [credits, setCredits] = useState([]);
// // // // // // // // // //   const navigate = useNavigate();

// // // // // // // // // //   useEffect(() => {
// // // // // // // // // //     axiosInstance.get("/transaction/credit").then((res) => setCredits(res.data));
// // // // // // // // // //   }, []);

// // // // // // // // // //   return (
// // // // // // // // // //     <div className="p-6 bg-gray-100 min-h-screen">
// // // // // // // // // //       <div className="bg-white rounded-2xl shadow-xl">
// // // // // // // // // //         <div className="px-6 py-4 border-b flex justify-between">
// // // // // // // // // //           <h2 className="text-xl font-semibold">Credit Transactions</h2>
// // // // // // // // // //           <button
// // // // // // // // // //             onClick={() => navigate("/transactions/credit/settle")}
// // // // // // // // // //             className="bg-blue-600 text-white px-4 py-2 rounded"
// // // // // // // // // //           >
// // // // // // // // // //             New Payment
// // // // // // // // // //           </button>
// // // // // // // // // //         </div>

// // // // // // // // // //         <table className="w-full">
// // // // // // // // // //           <thead className="bg-gray-50">
// // // // // // // // // //             <tr>
// // // // // // // // // //               <th>Date</th>
// // // // // // // // // //               <th>Vendor</th>
// // // // // // // // // //               <th>Amount</th>
// // // // // // // // // //               <th>Mode</th>
// // // // // // // // // //             </tr>
// // // // // // // // // //           </thead>
// // // // // // // // // //           <tbody>
// // // // // // // // // //             {credits.map((c) => (
// // // // // // // // // //               <tr
// // // // // // // // // //                 key={c._id}
// // // // // // // // // //                 className="hover:bg-gray-50 cursor-pointer"
// // // // // // // // // //                 onClick={() => navigate(`/transactions/credit/${c._id}`)}
// // // // // // // // // //               >
// // // // // // // // // //                 <td>{new Date(c.createdAt).toLocaleDateString()}</td>
// // // // // // // // // //                 <td>{c.contactId?.name}</td>
// // // // // // // // // //                 <td className="text-green-600 font-medium">₹{c.amountPaid}</td>
// // // // // // // // // //                 <td>{c.paymentMode}</td>
// // // // // // // // // //               </tr>
// // // // // // // // // //             ))}
// // // // // // // // // //           </tbody>
// // // // // // // // // //         </table>
// // // // // // // // // //       </div>
// // // // // // // // // //     </div>
// // // // // // // // // //   );
// // // // // // // // // // }

// // // // // // // // // // export default CreditTransactionList;

// // // // // // // // // // function CreditTransactionList() {
// // // // // // // // // //   const [credits, setCredits] = useState([]);

// // // // // // // // // //   useEffect(() => {
// // // // // // // // // //     axiosInstance.get("/transaction/credit").then(res => setCredits(res.data));
// // // // // // // // // //   }, []);

// // // // // // // // // //   return (
// // // // // // // // // //     <div className="p-6 bg-gray-100 min-h-screen">
// // // // // // // // // //       <div className="bg-white p-6 rounded-2xl shadow-xl">

// // // // // // // // // //         <h1 className="text-2xl font-semibold mb-6">Payments</h1>

// // // // // // // // // //         <table className="w-full">
// // // // // // // // // //           <thead className="bg-gray-50">
// // // // // // // // // //             <tr>
// // // // // // // // // //               <th>Date</th>
// // // // // // // // // //               <th>Vendor</th>
// // // // // // // // // //               <th>Amount</th>
// // // // // // // // // //               <th>Mode</th>
// // // // // // // // // //               <th></th>
// // // // // // // // // //             </tr>
// // // // // // // // // //           </thead>
// // // // // // // // // //           <tbody>
// // // // // // // // // //             {credits.map(c => (
// // // // // // // // // //               <tr key={c._id} className="border-t">
// // // // // // // // // //                 <td>{new Date(c.paymentDate).toDateString()}</td>
// // // // // // // // // //                 <td>{c.vendorId?.name || "-"}</td>
// // // // // // // // // //                 <td className="font-semibold">₹ {c.totalPaidAmount}</td>
// // // // // // // // // //                 <td>{c.paymentMode}</td>
// // // // // // // // // //                 <td>
// // // // // // // // // //                   <Link
// // // // // // // // // //                     to={`/transactions/credit/${c._id}`}
// // // // // // // // // //                     className="text-blue-600">
// // // // // // // // // //                     View
// // // // // // // // // //                   </Link>
// // // // // // // // // //                 </td>
// // // // // // // // // //               </tr>
// // // // // // // // // //             ))}
// // // // // // // // // //           </tbody>
// // // // // // // // // //         </table>

// // // // // // // // // //       </div>
// // // // // // // // // //     </div>
// // // // // // // // // //   );
// // // // // // // // // // }

// // // // // // // // // import { useEffect, useState } from "react";
// // // // // // // // // import { Link } from "react-router-dom";
// // // // // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // // // // function CreditTransactionList() {
// // // // // // // // //   const [credits, setCredits] = useState([]);

// // // // // // // // //   useEffect(() => {
// // // // // // // // //     axiosInstance.get("/transaction/credit").then(res => setCredits(res.data));
// // // // // // // // //   }, []);

// // // // // // // // //   return (
// // // // // // // // //     <div className="p-6 bg-gray-100 min-h-screen">
// // // // // // // // //       <div className="bg-white p-6 rounded-2xl shadow-xl">

// // // // // // // // //         {/* Header */}
// // // // // // // // //         <div className="flex justify-between items-center mb-6">
// // // // // // // // //           <h1 className="text-2xl font-semibold">Payments</h1>

// // // // // // // // //           <Link
// // // // // // // // //             to="/transactions/credit"
// // // // // // // // //             className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
// // // // // // // // //           >
// // // // // // // // //             ➕ Make Payment
// // // // // // // // //           </Link>
// // // // // // // // //         </div>

// // // // // // // // //         <table className="w-full">
// // // // // // // // //           <thead className="bg-gray-50">
// // // // // // // // //             <tr>
// // // // // // // // //               <th>Date</th>
// // // // // // // // //               <th>Vendor</th>
// // // // // // // // //               <th>Amount</th>
// // // // // // // // //               <th>Mode</th>
// // // // // // // // //               <th></th>
// // // // // // // // //             </tr>
// // // // // // // // //           </thead>
// // // // // // // // //           <tbody>
// // // // // // // // //             {credits.map(c => (
// // // // // // // // //               <tr key={c._id} className="border-t">
// // // // // // // // //                 <td>{new Date(c.paymentDate).toDateString()}</td>
// // // // // // // // //                 <td>{c.vendorId?.name || "-"}</td>
// // // // // // // // //                 <td className="font-semibold">₹ {c.totalPaidAmount}</td>
// // // // // // // // //                 <td>{c.paymentMode}</td>
// // // // // // // // //                 <td>
// // // // // // // // //                   <Link
// // // // // // // // //                     to={`/transactions/credit/${c._id}`}
// // // // // // // // //                     className="text-blue-600 hover:underline"
// // // // // // // // //                   >
// // // // // // // // //                     View
// // // // // // // // //                   </Link>
// // // // // // // // //                 </td>
// // // // // // // // //               </tr>
// // // // // // // // //             ))}
// // // // // // // // //           </tbody>
// // // // // // // // //         </table>

// // // // // // // // //       </div>
// // // // // // // // //     </div>
// // // // // // // // //   );
// // // // // // // // // }

// // // // // // // // // export default CreditTransactionList;

// // // // // // // // import { useEffect, useState } from "react";
// // // // // // // // import { Link } from "react-router-dom";
// // // // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // // // function CreditTransactionList() {
// // // // // // // //   const [credits, setCredits] = useState([]);
// // // // // // // //   const [loading, setLoading] = useState(true);

// // // // // // // //   useEffect(() => {
// // // // // // // //     axiosInstance
// // // // // // // //       .get("/transaction/credit")
// // // // // // // //       .then(res => setCredits(res.data))
// // // // // // // //       .finally(() => setLoading(false));
// // // // // // // //   }, []);

// // // // // // // //   return (
// // // // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-6">

// // // // // // // //         {/* Header */}
// // // // // // // //         <div className="flex justify-between items-center">
// // // // // // // //           <div>
// // // // // // // //             <h1 className="text-2xl font-semibold text-gray-800">
// // // // // // // //               Payments
// // // // // // // //             </h1>
// // // // // // // //             <p className="text-sm text-gray-500">
// // // // // // // //               All recorded payment transactions
// // // // // // // //             </p>
// // // // // // // //           </div>

// // // // // // // //           <Link
// // // // // // // //             to="/transactions/credit"
// // // // // // // //             className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
// // // // // // // //           >
// // // // // // // //             + Make Payment
// // // // // // // //           </Link>
// // // // // // // //         </div>

// // // // // // // //         {/* Loading */}
// // // // // // // //         {loading && (
// // // // // // // //           <div className="text-center py-12 text-gray-500">
// // // // // // // //             Loading payments…
// // // // // // // //           </div>
// // // // // // // //         )}

// // // // // // // //         {/* Empty */}
// // // // // // // //         {!loading && credits.length === 0 && (
// // // // // // // //           <div className="text-center py-12 text-gray-400">
// // // // // // // //             No payments recorded yet.
// // // // // // // //           </div>
// // // // // // // //         )}

// // // // // // // //         {/* Table */}
// // // // // // // //         {!loading && credits.length > 0 && (
// // // // // // // //           <div className="overflow-x-auto">
// // // // // // // //             <table className="w-full border rounded-xl overflow-hidden text-sm">
// // // // // // // //               <thead className="bg-gray-100 text-gray-700">
// // // // // // // //                 <tr>
// // // // // // // //                   <th className="p-3 text-left">Date</th>
// // // // // // // //                   <th className="p-3 text-left">Vendor</th>
// // // // // // // //                   <th className="p-3 text-left">Work / Tender</th>
// // // // // // // //                   <th className="p-3 text-left">Mode</th>
// // // // // // // //                   <th className="p-3 text-left">Reference</th>
// // // // // // // //                   <th className="p-3 text-right">Amount</th>
// // // // // // // //                   <th className="p-3 text-center">Action</th>
// // // // // // // //                 </tr>
// // // // // // // //               </thead>

// // // // // // // //               <tbody className="divide-y">
// // // // // // // //                 {credits.map((c, idx) => (
// // // // // // // //                   <tr
// // // // // // // //                     key={c._id}
// // // // // // // //                     className={`hover:bg-blue-50 transition ${
// // // // // // // //                       idx % 2 === 0 ? "bg-white" : "bg-gray-50"
// // // // // // // //                     }`}
// // // // // // // //                   >
// // // // // // // //                     {/* Date */}
// // // // // // // //                     <td className="p-3 whitespace-nowrap">
// // // // // // // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Vendor */}
// // // // // // // //                     <td className="p-3">
// // // // // // // //                       {c.vendorId?.name || "—"}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Tender */}
// // // // // // // //                     <td className="p-3">
// // // // // // // //                       {c.tenderId?.workName || "General"}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Mode */}
// // // // // // // //                     <td className="p-3">
// // // // // // // //                       {c.paymentMode}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Reference */}
// // // // // // // //                     <td className="p-3">
// // // // // // // //                       {c.referenceNo || "—"}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Amount */}
// // // // // // // //                     <td className="p-3 text-right font-semibold text-green-700">
// // // // // // // //                       ₹{c.totalPaidAmount}
// // // // // // // //                     </td>

// // // // // // // //                     {/* Action */}
// // // // // // // //                     <td className="p-3 text-center">
// // // // // // // //                       <Link
// // // // // // // //                         to={`/transactions/credit/${c._id}`}
// // // // // // // //                         className="text-blue-600 hover:underline"
// // // // // // // //                       >
// // // // // // // //                         View
// // // // // // // //                       </Link>
// // // // // // // //                     </td>
// // // // // // // //                   </tr>
// // // // // // // //                 ))}
// // // // // // // //               </tbody>
// // // // // // // //             </table>
// // // // // // // //           </div>
// // // // // // // //         )}

// // // // // // // //       </div>
// // // // // // // //     </div>
// // // // // // // //   );
// // // // // // // // }

// // // // // // // // export default CreditTransactionList;

// // // // // // // import { useEffect, useState } from "react";
// // // // // // // import { Link } from "react-router-dom";
// // // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // // function CreditTransactionList() {
// // // // // // //   const [credits, setCredits] = useState([]);
// // // // // // //   const [loading, setLoading] = useState(true);

// // // // // // //   useEffect(() => {
// // // // // // //     axiosInstance
// // // // // // //       .get("/transaction/credit")
// // // // // // //       .then(res => setCredits(res.data))
// // // // // // //       .finally(() => setLoading(false));
// // // // // // //   }, []);

// // // // // // //   return (
// // // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-6">

// // // // // // //         {/* Header */}
// // // // // // //         <div className="flex justify-between items-center">
// // // // // // //           <div>
// // // // // // //             <h1 className="text-2xl font-semibold text-gray-800">
// // // // // // //               Payments
// // // // // // //             </h1>
// // // // // // //             <p className="text-sm text-gray-500">
// // // // // // //               All recorded payment transactions
// // // // // // //             </p>
// // // // // // //           </div>

// // // // // // //           <Link
// // // // // // //             to="/transactions/credit"
// // // // // // //             className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
// // // // // // //           >
// // // // // // //             + Make Payment
// // // // // // //           </Link>
// // // // // // //         </div>

// // // // // // //         {/* Loading */}
// // // // // // //         {loading && (
// // // // // // //           <div className="text-center py-12 text-gray-500">
// // // // // // //             Loading payments…
// // // // // // //           </div>
// // // // // // //         )}

// // // // // // //         {/* Empty */}
// // // // // // //         {!loading && credits.length === 0 && (
// // // // // // //           <div className="text-center py-12 text-gray-400">
// // // // // // //             No payments recorded yet.
// // // // // // //           </div>
// // // // // // //         )}

// // // // // // //         {/* Table */}
// // // // // // //         {!loading && credits.length > 0 && (
// // // // // // //           <div className="overflow-x-auto">
// // // // // // //             <table className="w-full border rounded-xl overflow-hidden text-sm">
// // // // // // //               <thead className="bg-gray-100 text-gray-700">
// // // // // // //                 <tr>
// // // // // // //                   <th className="p-3 text-left">Date</th>
// // // // // // //                   <th className="p-3 text-left">Vendor</th>
// // // // // // //                   <th className="p-3 text-left">Work / Tender</th>
// // // // // // //                   <th className="p-3 text-left">Mode</th>
// // // // // // //                   <th className="p-3 text-left">Reference</th>
// // // // // // //                   <th className="p-3 text-center">Debits</th>
// // // // // // //                   <th className="p-3 text-center">Status</th>
// // // // // // //                   <th className="p-3 text-right">Amount</th>
// // // // // // //                   <th className="p-3 text-center">Action</th>
// // // // // // //                 </tr>
// // // // // // //               </thead>

// // // // // // //               <tbody className="divide-y">
// // // // // // //                 {credits.map((c, idx) => (
// // // // // // //                   <tr
// // // // // // //                     key={c._id}
// // // // // // //                     className={`hover:bg-blue-50 transition ${
// // // // // // //                       idx % 2 === 0 ? "bg-white" : "bg-gray-50"
// // // // // // //                     }`}
// // // // // // //                   >
// // // // // // //                     {/* Date */}
// // // // // // //                     <td className="p-3 whitespace-nowrap">
// // // // // // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // // // // // //                     </td>

// // // // // // //                     {/* Vendor */}
// // // // // // //                     <td className="p-3">
// // // // // // //                       {c.vendorId?.name || "—"}
// // // // // // //                     </td>

// // // // // // //                     {/* Tender */}
// // // // // // //                     <td className="p-3">
// // // // // // //                       {c.tenderId?.workName || "General"}
// // // // // // //                     </td>

// // // // // // //                     {/* Mode */}
// // // // // // //                     <td className="p-3">
// // // // // // //                       {c.paymentMode}
// // // // // // //                     </td>

// // // // // // //                     {/* Reference */}
// // // // // // //                     <td className="p-3">
// // // // // // //                       {c.referenceNo || "—"}
// // // // // // //                     </td>

// // // // // // //                     {/* Allocation count */}
// // // // // // //                     <td className="p-3 text-center">
// // // // // // //                       {c.allocationCount ?? 1}
// // // // // // //                     </td>

// // // // // // //                     {/* Status */}
// // // // // // //                     <td className="p-3 text-center">
// // // // // // //                       <StatusPill status={c.status || "COMPLETED"} />
// // // // // // //                     </td>

// // // // // // //                     {/* Amount */}
// // // // // // //                     <td className="p-3 text-right font-semibold text-green-700">
// // // // // // //                       ₹{Number(c.totalPaidAmount).toFixed(2)}
// // // // // // //                     </td>

// // // // // // //                     {/* Action */}
// // // // // // //                     <td className="p-3 text-center">
// // // // // // //                       <Link
// // // // // // //                         to={`/transactions/credit/${c._id}`}
// // // // // // //                         className="text-blue-600 hover:underline"
// // // // // // //                       >
// // // // // // //                         View
// // // // // // //                       </Link>
// // // // // // //                     </td>
// // // // // // //                   </tr>
// // // // // // //                 ))}
// // // // // // //               </tbody>
// // // // // // //             </table>
// // // // // // //           </div>
// // // // // // //         )}

// // // // // // //       </div>
// // // // // // //     </div>
// // // // // // //   );
// // // // // // // }

// // // // // // // /* ---------------- UI Helpers ---------------- */

// // // // // // // const StatusPill = ({ status }) => {
// // // // // // //   const styles = {
// // // // // // //     COMPLETED: "bg-green-100 text-green-700",
// // // // // // //     PENDING: "bg-yellow-100 text-yellow-700",
// // // // // // //     FAILED: "bg-red-100 text-red-700",
// // // // // // //     REVERSED: "bg-gray-200 text-gray-700",
// // // // // // //   };

// // // // // // //   return (
// // // // // // //     <span
// // // // // // //       className={`px-3 py-1 rounded-full text-xs font-semibold ${
// // // // // // //         styles[status] || "bg-gray-100 text-gray-600"
// // // // // // //       }`}
// // // // // // //     >
// // // // // // //       {status}
// // // // // // //     </span>
// // // // // // //   );
// // // // // // // };

// // // // // // // export default CreditTransactionList;

// // // // // // import { useEffect, useState } from "react";
// // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // function DebitAllocations({ allocations }) {
// // // // // //   if (!allocations || allocations.length === 0) {
// // // // // //     return (
// // // // // //       <p className="text-sm text-gray-500">
// // // // // //         No debit allocations found
// // // // // //       </p>
// // // // // //     );
// // // // // //   }

// // // // // //   return (
// // // // // //     <div className="space-y-2">
// // // // // //       {allocations.map(a => (
// // // // // //         <div
// // // // // //           key={a._id}
// // // // // //           className="flex justify-between items-center bg-white border rounded-lg p-3"
// // // // // //         >
// // // // // //           <div>
// // // // // //             <p className="font-medium">
// // // // // //               {a.debitItemName ||
// // // // // //                 a.debitTransactionId?.itemName}
// // // // // //             </p>
// // // // // //             <p className="text-xs text-gray-500">
// // // // // //               Debit Total: ₹
// // // // // //               {a.debitGrandTotal ||
// // // // // //                 a.debitTransactionId?.grandTotal}
// // // // // //             </p>
// // // // // //           </div>

// // // // // //           <div className="text-right">
// // // // // //             <p className="font-semibold text-green-700">
// // // // // //               Paid: ₹{a.paidAmount}
// // // // // //             </p>
// // // // // //           </div>
// // // // // //         </div>
// // // // // //       ))}
// // // // // //     </div>
// // // // // //   );
// // // // // // }

// // // // // // function CreditTransactionList() {
// // // // // //   const [credits, setCredits] = useState([]);
// // // // // //   const [expandedId, setExpandedId] = useState(null);
// // // // // //   const [allocations, setAllocations] = useState({});
// // // // // //   const [loading, setLoading] = useState(true);

// // // // // //   useEffect(() => {
// // // // // //     axiosInstance
// // // // // //       .get("/transaction/credit")
// // // // // //       .then(res => setCredits(res.data))
// // // // // //       .finally(() => setLoading(false));
// // // // // //   }, []);

// // // // // //   const toggleExpand = async (creditId) => {
// // // // // //     if (expandedId === creditId) {
// // // // // //       setExpandedId(null);
// // // // // //       return;
// // // // // //     }

// // // // // //     setExpandedId(creditId);

// // // // // //     if (!allocations[creditId]) {
// // // // // //       const res = await axiosInstance.get(
// // // // // //         `/transaction/credit/${creditId}`
// // // // // //       );
// // // // // //       setAllocations(prev => ({
// // // // // //         ...prev,
// // // // // //         [creditId]: res.data.allocations,
// // // // // //       }));
// // // // // //     }
// // // // // //   };

// // // // // //   return (
// // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">

// // // // // //         <h1 className="text-2xl font-semibold mb-6">
// // // // // //           Payments
// // // // // //         </h1>

// // // // // //         {loading && (
// // // // // //           <p className="text-center text-gray-500">
// // // // // //             Loading payments…
// // // // // //           </p>
// // // // // //         )}

// // // // // //         {!loading && credits.length === 0 && (
// // // // // //           <p className="text-center text-gray-400">
// // // // // //             No payments found
// // // // // //           </p>
// // // // // //         )}

// // // // // //         {!loading && credits.length > 0 && (
// // // // // //           <table className="w-full border rounded-xl text-sm">
// // // // // //             <thead className="bg-gray-100">
// // // // // //               <tr>
// // // // // //                 <th className="p-3 text-left">Date</th>
// // // // // //                 <th className="p-3 text-left">Vendor</th>
// // // // // //                 <th className="p-3 text-left">Mode</th>
// // // // // //                 <th className="p-3 text-center">Debits</th>
// // // // // //                 <th className="p-3 text-right">Amount</th>
// // // // // //                 <th className="p-3 text-center">Details</th>
// // // // // //               </tr>
// // // // // //             </thead>

// // // // // //             <tbody className="divide-y">
// // // // // //               {credits.map(c => (
// // // // // //                 <>
// // // // // //                   <tr
// // // // // //                     key={c._id}
// // // // // //                     className="hover:bg-blue-50"
// // // // // //                   >
// // // // // //                     <td className="p-3">
// // // // // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // // // // //                     </td>

// // // // // //                     <td className="p-3">
// // // // // //                       {c.vendorId?.name || "—"}
// // // // // //                     </td>

// // // // // //                     <td className="p-3">
// // // // // //                       {c.paymentMode}
// // // // // //                     </td>

// // // // // //                     <td className="p-3 text-center">
// // // // // //                       {c.allocationCount ?? 1}
// // // // // //                     </td>

// // // // // //                     <td className="p-3 text-right font-semibold text-green-700">
// // // // // //                       ₹{c.totalPaidAmount.toFixed(2)}
// // // // // //                     </td>

// // // // // //                     <td className="p-3 text-center">
// // // // // //                       <button
// // // // // //                         onClick={() => toggleExpand(c._id)}
// // // // // //                         className="text-blue-600 hover:underline"
// // // // // //                       >
// // // // // //                         {expandedId === c._id ? "Hide" : "View"}
// // // // // //                       </button>
// // // // // //                     </td>
// // // // // //                   </tr>

// // // // // //                   {/* Expanded debit allocations */}
// // // // // //                   {expandedId === c._id && (
// // // // // //                     <tr className="bg-gray-50">
// // // // // //                       <td colSpan="6" className="p-4">
// // // // // //                         <DebitAllocations
// // // // // //                           allocations={allocations[c._id]}
// // // // // //                         />
// // // // // //                       </td>
// // // // // //                     </tr>
// // // // // //                   )}
// // // // // //                 </>
// // // // // //               ))}
// // // // // //             </tbody>
// // // // // //           </table>
// // // // // //         )}
// // // // // //       </div>
// // // // // //     </div>
// // // // // //   );
// // // // // // }

// // // // // // export default CreditTransactionList;

// // // // // import { useEffect, useState } from "react";
// // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // /* ---------------- Debit Allocations ---------------- */

// // // // // function DebitAllocations({ allocations }) {
// // // // //   if (!allocations || allocations.length === 0) {
// // // // //     return (
// // // // //       <p className="text-sm text-gray-500">
// // // // //         No debit allocations found
// // // // //       </p>
// // // // //     );
// // // // //   }

// // // // //   return (
// // // // //     <div className="space-y-3">
// // // // //       {allocations.map((a) => {
// // // // //         const debit = a.debitTransactionId;

// // // // //         return (
// // // // //           <div
// // // // //             key={a._id}
// // // // //             className="bg-white border rounded-lg p-4 flex justify-between items-center"
// // // // //           >
// // // // //             {/* Left: Debit Info */}
// // // // //             <div>
// // // // //               <p className="font-semibold text-gray-800">
// // // // //                 {a.debitItemName || debit?.itemName}
// // // // //               </p>

// // // // //               <p className="text-xs text-gray-500">
// // // // //                 Qty: {debit?.quantity} {debit?.unit}
// // // // //               </p>
// // // // //             </div>

// // // // //             {/* Right: Amounts */}
// // // // //             <div className="text-right space-y-1">
// // // // //               <p className="text-xs text-gray-500">
// // // // //                 Debit Total: ₹
// // // // //                 {a.debitGrandTotal || debit?.grandTotal}
// // // // //               </p>

// // // // //               <p className="font-semibold text-green-700">
// // // // //                 Paid: ₹{a.paidAmount}
// // // // //               </p>
// // // // //             </div>
// // // // //           </div>
// // // // //         );
// // // // //       })}
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // /* ---------------- Credit Transaction List ---------------- */

// // // // // function CreditTransactionList() {
// // // // //   const [credits, setCredits] = useState([]);
// // // // //   const [expandedId, setExpandedId] = useState(null);
// // // // //   const [allocations, setAllocations] = useState({});
// // // // //   const [loading, setLoading] = useState(true);

// // // // //   useEffect(() => {
// // // // //     axiosInstance
// // // // //       .get("/transaction/credit")
// // // // //       .then((res) => setCredits(res.data))
// // // // //       .finally(() => setLoading(false));
// // // // //   }, []);

// // // // //   const toggleExpand = async (creditId) => {
// // // // //     if (expandedId === creditId) {
// // // // //       setExpandedId(null);
// // // // //       return;
// // // // //     }

// // // // //     setExpandedId(creditId);

// // // // //     if (!allocations[creditId]) {
// // // // //       const res = await axiosInstance.get(
// // // // //         `/transaction/credit/${creditId}`
// // // // //       );

// // // // //       setAllocations((prev) => ({
// // // // //         ...prev,
// // // // //         [creditId]: res.data.allocations,
// // // // //       }));
// // // // //     }
// // // // //   };

// // // // //   return (
// // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">

// // // // //         <h1 className="text-2xl font-semibold mb-6">
// // // // //           Payments
// // // // //         </h1>

// // // // //         {loading && (
// // // // //           <p className="text-center text-gray-500">
// // // // //             Loading payments…
// // // // //           </p>
// // // // //         )}

// // // // //         {!loading && credits.length === 0 && (
// // // // //           <p className="text-center text-gray-400">
// // // // //             No payments found
// // // // //           </p>
// // // // //         )}

// // // // //         {!loading && credits.length > 0 && (
// // // // //           <table className="w-full border rounded-xl text-sm">
// // // // //             <thead className="bg-gray-100">
// // // // //               <tr>
// // // // //                 <th className="p-3 text-left">Date</th>
// // // // //                 <th className="p-3 text-left">Mode</th>
// // // // //                 <th className="p-3 text-center">Debits</th>
// // // // //                 <th className="p-3 text-right">Amount</th>
// // // // //                 <th className="p-3 text-center">Details</th>
// // // // //               </tr>
// // // // //             </thead>

// // // // //             <tbody className="divide-y">
// // // // //               {credits.map((c) => (
// // // // //                 <>
// // // // //                   {/* Credit Row */}
// // // // //                   <tr
// // // // //                     key={c._id}
// // // // //                     className="hover:bg-blue-50 transition"
// // // // //                   >
// // // // //                     <td className="p-3">
// // // // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // // // //                     </td>

// // // // //                     <td className="p-3">
// // // // //                       {c.paymentMode}
// // // // //                     </td>

// // // // //                     <td className="p-3 text-center">
// // // // //                       {c.allocationCount ?? 1}
// // // // //                     </td>

// // // // //                     <td className="p-3 text-right font-semibold text-green-700">
// // // // //                       ₹{c.totalPaidAmount.toFixed(2)}
// // // // //                     </td>

// // // // //                     <td className="p-3 text-center">
// // // // //                       <button
// // // // //                         onClick={() => toggleExpand(c._id)}
// // // // //                         className="text-blue-600 hover:underline"
// // // // //                       >
// // // // //                         {expandedId === c._id ? "Hide" : "View"}
// // // // //                       </button>
// // // // //                     </td>
// // // // //                   </tr>

// // // // //                   {/* Expanded Debits */}
// // // // //                   {expandedId === c._id && (
// // // // //                     <tr className="bg-gray-50">
// // // // //                       <td colSpan="5" className="p-4">
// // // // //                         <DebitAllocations
// // // // //                           allocations={allocations[c._id]}
// // // // //                         />
// // // // //                       </td>
// // // // //                     </tr>
// // // // //                   )}
// // // // //                 </>
// // // // //               ))}
// // // // //             </tbody>
// // // // //           </table>
// // // // //         )}
// // // // //       </div>
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // export default CreditTransactionList;

// // // // import { useEffect, useState, Fragment } from "react";
// // // // import axiosInstance from "../../apis/axiosInstance";

// // // // /* ---------------- Debit Allocations ---------------- */

// // // // function DebitAllocations({ allocations }) {
// // // //   if (!allocations || allocations.length === 0) {
// // // //     return (
// // // //       <p className="text-sm text-gray-500">
// // // //         No debit allocations found
// // // //       </p>
// // // //     );
// // // //   }

// // // //   return (
// // // //     <div className="space-y-3">
// // // //       {allocations.map((a) => {
// // // //         const debit = a.debitTransactionId;

// // // //         return (
// // // //           <div
// // // //             key={a._id}
// // // //             className="bg-white border rounded-lg p-4 flex justify-between items-start"
// // // //           >
// // // //             {/* Left: Debit Info */}
// // // //             <div className="space-y-1">
// // // //               <p className="font-semibold text-gray-800">
// // // //                 {a.debitItemName || debit?.itemName}
// // // //               </p>

// // // //               <p className="text-xs text-gray-500">
// // // //                 Qty: {debit?.quantity} {debit?.unit}
// // // //               </p>

// // // //               <p className="text-xs text-gray-500">
// // // //                 Vendor: {debit?.vendorId?.name || "—"}
// // // //               </p>

// // // //               <p className="text-xs text-gray-500">
// // // //                 Work: {debit?.tenderId?.workName || "General"}
// // // //               </p>
// // // //             </div>

// // // //             {/* Right: Amounts */}
// // // //             <div className="text-right space-y-1">
// // // //               <p className="text-xs text-gray-500">
// // // //                 Debit Total: ₹
// // // //                 {a.debitGrandTotal ?? debit?.grandTotal}
// // // //               </p>

// // // //               <p className="font-semibold text-green-700">
// // // //                 Paid: ₹{a.paidAmount}
// // // //               </p>
// // // //             </div>
// // // //           </div>
// // // //         );
// // // //       })}
// // // //     </div>
// // // //   );
// // // // }

// // // // /* ---------------- Credit Transaction List ---------------- */

// // // // function CreditTransactionList() {
// // // //   const [credits, setCredits] = useState([]);
// // // //   const [expandedId, setExpandedId] = useState(null);
// // // //   const [allocations, setAllocations] = useState({});
// // // //   const [loading, setLoading] = useState(true);

// // // //   useEffect(() => {
// // // //     axiosInstance
// // // //       .get("/transaction/credit")
// // // //       .then((res) => setCredits(res.data))
// // // //       .finally(() => setLoading(false));
// // // //   }, []);

// // // //   const toggleExpand = async (creditId) => {
// // // //     if (expandedId === creditId) {
// // // //       setExpandedId(null);
// // // //       return;
// // // //     }

// // // //     setExpandedId(creditId);

// // // //     if (!allocations[creditId]) {
// // // //       const res = await axiosInstance.get(
// // // //         `/transaction/credit/${creditId}`
// // // //       );

// // // //       setAllocations((prev) => ({
// // // //         ...prev,
// // // //         [creditId]: res.data.allocations,
// // // //       }));
// // // //     }
// // // //   };

// // // //   return (
// // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">

// // // //         <h1 className="text-2xl font-semibold mb-6">
// // // //           Payments
// // // //         </h1>

// // // //         {loading && (
// // // //           <p className="text-center text-gray-500">
// // // //             Loading payments…
// // // //           </p>
// // // //         )}

// // // //         {!loading && credits.length === 0 && (
// // // //           <p className="text-center text-gray-400">
// // // //             No payments found
// // // //           </p>
// // // //         )}

// // // //         {!loading && credits.length > 0 && (
// // // //           <table className="w-full border rounded-xl text-sm">
// // // //             <thead className="bg-gray-100">
// // // //               <tr>
// // // //                 <th className="p-3 text-left">Date</th>
// // // //                 <th className="p-3 text-left">Mode</th>
// // // //                 <th className="p-3 text-center">Debits</th>
// // // //                 <th className="p-3 text-right">Amount</th>
// // // //                 <th className="p-3 text-center">Details</th>
// // // //               </tr>
// // // //             </thead>

// // // //             <tbody className="divide-y">
// // // //               {credits.map((c) => (
// // // //                 <Fragment key={c._id}>
// // // //                   {/* Credit Row */}
// // // //                   <tr className="hover:bg-blue-50 transition">
// // // //                     <td className="p-3">
// // // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // // //                     </td>

// // // //                     <td className="p-3">
// // // //                       {c.paymentMode}
// // // //                     </td>

// // // //                     <td className="p-3 text-center">
// // // //                       {c.allocationCount ?? 1}
// // // //                     </td>

// // // //                     <td className="p-3 text-right font-semibold text-green-700">
// // // //                       ₹{Number(c.totalPaidAmount).toFixed(2)}
// // // //                     </td>

// // // //                     <td className="p-3 text-center">
// // // //                       <button
// // // //                         onClick={() => toggleExpand(c._id)}
// // // //                         className="text-blue-600 hover:underline"
// // // //                       >
// // // //                         {expandedId === c._id ? "Hide" : "View"}
// // // //                       </button>
// // // //                     </td>
// // // //                   </tr>

// // // //                   {/* Expanded Debits */}
// // // //                   {expandedId === c._id && (
// // // //                     <tr className="bg-gray-50">
// // // //                       <td colSpan="5" className="p-4">
// // // //                         <DebitAllocations
// // // //                           allocations={allocations[c._id]}
// // // //                         />
// // // //                       </td>
// // // //                     </tr>
// // // //                   )}
// // // //                 </Fragment>
// // // //               ))}
// // // //             </tbody>
// // // //           </table>
// // // //         )}
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default CreditTransactionList;

// // // import { useEffect, useState, Fragment } from "react";
// // // import axiosInstance from "../../apis/axiosInstance";

// // // /* ---------------- Debit Allocations ---------------- */

// // // function DebitAllocations({ allocations }) {
// // //   if (!allocations || allocations.length === 0) {
// // //     return <p className="text-sm text-gray-500">No debit allocations found</p>;
// // //   }

// // //   return (
// // //     <div className="space-y-3">
// // //       {allocations.map((a) => (
// // //         <div
// // //           key={a._id}
// // //           className="bg-white border rounded-lg p-4 flex justify-between items-start"
// // //         >
// // //           {/* Left */}
// // //           <div className="space-y-1">
// // //             <p className="font-semibold text-gray-800">{a.debitItemName}</p>

// // //             <p className="text-xs text-gray-500">
// // //               Vendor: {a.debitVendorName || "—"}
// // //             </p>

// // //             <p className="text-xs text-gray-500">
// // //               Work: {a.debitWorkName || "General"}
// // //             </p>

// // //             <p className="text-xs text-gray-500">
// // //               Vendor:{" "}
// // //               {a.debitVendorName || a.debitTransactionId?.vendorId?.name || "—"}
// // //             </p>

// // //             <p className="text-xs text-gray-500">
// // //               Work:{" "}
// // //               {a.debitWorkName ||
// // //                 a.debitTransactionId?.tenderId?.workName ||
// // //                 "General"}
// // //             </p>

// // //             <p className="text-xs text-gray-500">
// // //               Date: {new Date(a.debitDate).toLocaleDateString()}
// // //             </p>
// // //           </div>

// // //           {/* Right */}
// // //           <div className="text-right space-y-1">
// // //             <p className="text-xs text-gray-500">
// // //               Debit Total: ₹{a.debitGrandTotal}
// // //             </p>

// // //             <p className="font-semibold text-green-700">
// // //               Paid: ₹{a.paidAmount}
// // //             </p>
// // //           </div>
// // //         </div>
// // //       ))}
// // //     </div>
// // //   );
// // // }

// // // /* ---------------- Credit Transaction List ---------------- */

// // // function CreditTransactionList() {
// // //   const [credits, setCredits] = useState([]);
// // //   const [expandedId, setExpandedId] = useState(null);
// // //   const [allocations, setAllocations] = useState({});
// // //   const [loading, setLoading] = useState(true);

// // //   useEffect(() => {
// // //     axiosInstance
// // //       .get("/transaction/credit")
// // //       .then((res) => setCredits(res.data))
// // //       .finally(() => setLoading(false));
// // //   }, []);

// // //   const toggleExpand = async (creditId) => {
// // //     if (expandedId === creditId) {
// // //       setExpandedId(null);
// // //       return;
// // //     }

// // //     setExpandedId(creditId);

// // //     if (!allocations[creditId]) {
// // //       const res = await axiosInstance.get(`/transaction/credit/${creditId}`);

// // //       setAllocations((prev) => ({
// // //         ...prev,
// // //         [creditId]: res.data.allocations,
// // //       }));
// // //     }
// // //   };

// // //   return (
// // //     <div className="min-h-screen bg-gray-100 p-6">
// // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">
// // //         <h1 className="text-2xl font-semibold mb-6">Payments</h1>

// // //         {loading && (
// // //           <p className="text-center text-gray-500">Loading payments…</p>
// // //         )}

// // //         {!loading && credits.length === 0 && (
// // //           <p className="text-center text-gray-400">No payments found</p>
// // //         )}

// // //         {!loading && credits.length > 0 && (
// // //           <table className="w-full border rounded-xl text-sm">
// // //             <thead className="bg-gray-100">
// // //               <tr>
// // //                 <th className="p-3 text-left">Date</th>
// // //                 <th className="p-3 text-left">Mode</th>
// // //                 <th className="p-3 text-center">Debits</th>
// // //                 <th className="p-3 text-right">Amount</th>
// // //                 <th className="p-3 text-center">Details</th>
// // //               </tr>
// // //             </thead>

// // //             <tbody className="divide-y">
// // //               {credits.map((c) => (
// // //                 <Fragment key={c._id}>
// // //                   <tr className="hover:bg-blue-50 transition">
// // //                     <td className="p-3">
// // //                       {new Date(c.paymentDate).toLocaleDateString()}
// // //                     </td>

// // //                     <td className="p-3">{c.paymentMode}</td>

// // //                     <td className="p-3 text-center">{c.allocationCount}</td>

// // //                     <td className="p-3 text-right font-semibold text-green-700">
// // //                       ₹{Number(c.totalPaidAmount).toFixed(2)}
// // //                     </td>

// // //                     <td className="p-3 text-center">
// // //                       <button
// // //                         onClick={() => toggleExpand(c._id)}
// // //                         className="text-blue-600 hover:underline"
// // //                       >
// // //                         {expandedId === c._id ? "Hide" : "View"}
// // //                       </button>
// // //                     </td>
// // //                   </tr>

// // //                   {expandedId === c._id && (
// // //                     <tr className="bg-gray-50">
// // //                       <td colSpan="5" className="p-4">
// // //                         <DebitAllocations allocations={allocations[c._id]} />
// // //                       </td>
// // //                     </tr>
// // //                   )}
// // //                 </Fragment>
// // //               ))}
// // //             </tbody>
// // //           </table>
// // //         )}
// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default CreditTransactionList;



// // import { useEffect, useState, Fragment } from "react";
// // import axiosInstance from "../../apis/axiosInstance";

// // /* ---------------- Debit Allocations (Audit Only) ---------------- */

// // function DebitAllocations({ allocations }) {
// //   if (!allocations || allocations.length === 0) {
// //     return (
// //       <p className="text-sm text-gray-500">
// //         No debit allocations available
// //       </p>
// //     );
// //   }

// //   return (
// //     <div className="space-y-3">
// //       {allocations.map((a) => (
// //         <div
// //           key={a._id}
// //           className="bg-white border rounded-lg p-4 flex justify-between"
// //         >
// //           <div className="space-y-1">
// //             <p className="font-semibold text-gray-800">
// //               {a.debitItemName || "Item"}
// //             </p>

// //             <p className="text-xs text-gray-500">
// //               Vendor: {a.debitVendorName || "—"}
// //             </p>

// //             <p className="text-xs text-gray-500">
// //               Work: {a.debitWorkName || "General"}
// //             </p>

// //             <p className="text-xs text-gray-500">
// //               Date: {new Date(a.debitDate).toLocaleDateString()}
// //             </p>
// //           </div>

// //           <div className="text-right space-y-1">
// //             <p className="text-xs text-gray-500">
// //               Debit Total: ₹{a.debitGrandTotal}
// //             </p>

// //             <p className="font-semibold text-green-700">
// //               Settled: ₹{a.paidAmount}
// //             </p>
// //           </div>
// //         </div>
// //       ))}
// //     </div>
// //   );
// // }

// // /* ---------------- Credit Transaction List ---------------- */

// // function CreditTransactionList() {
// //   const [credits, setCredits] = useState([]);
// //   const [expandedId, setExpandedId] = useState(null);
// //   const [allocations, setAllocations] = useState({});
// //   const [loading, setLoading] = useState(true);

// //   useEffect(() => {
// //     axiosInstance
// //       .get("/transaction/credit")
// //       .then((res) => setCredits(res.data))
// //       .finally(() => setLoading(false));
// //   }, []);

// //   const toggleExpand = async (creditId) => {
// //     if (expandedId === creditId) {
// //       setExpandedId(null);
// //       return;
// //     }

// //     setExpandedId(creditId);

// //     if (!allocations[creditId]) {
// //       const res = await axiosInstance.get(
// //         `/transaction/credit/${creditId}`
// //       );

// //       setAllocations((prev) => ({
// //         ...prev,
// //         [creditId]: res.data.allocations,
// //       }));
// //     }
// //   };

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6">
// //       <div className="bg-white max-w-6xl mx-auto rounded-2xl shadow-xl p-6">
// //         <h1 className="text-2xl font-semibold mb-6">
// //           Payment History
// //         </h1>

// //         {loading && (
// //           <p className="text-center text-gray-500">
// //             Loading payments…
// //           </p>
// //         )}

// //         {!loading && credits.length === 0 && (
// //           <p className="text-center text-gray-400">
// //             No payments recorded
// //           </p>
// //         )}

// //         {!loading && credits.length > 0 && (
// //           <table className="w-full border rounded-xl text-sm">
// //             <thead className="bg-gray-100">
// //               <tr>
// //                 <th className="p-3 text-left">Date</th>
// //                 <th className="p-3 text-left">Vendor</th>
// //                 <th className="p-3 text-left">Payment Mode</th>
// //                 <th className="p-3 text-right">Amount Paid</th>
// //                 <th className="p-3 text-center">Details</th>
// //               </tr>
// //             </thead>

// //             <tbody className="divide-y">
// //               {credits.map((c) => (
// //                 <Fragment key={c._id}>
// //                   <tr className="hover:bg-blue-50 transition">
// //                     <td className="p-3">
// //                       {new Date(c.paymentDate).toLocaleDateString()}
// //                     </td>

// //                     <td className="p-3">
// //                       {c.vendorId?.name || "—"}
// //                     </td>

// //                     <td className="p-3">
// //                       {c.paymentMode}
// //                     </td>

// //                     <td className="p-3 text-right font-semibold text-green-700">
// //                       ₹{Number(c.totalPaidAmount).toFixed(2)}
// //                     </td>

// //                     <td className="p-3 text-center">
// //                       <button
// //                         onClick={() => toggleExpand(c._id)}
// //                         className="text-blue-600 hover:underline"
// //                       >
// //                         {expandedId === c._id ? "Hide" : "View"}
// //                       </button>
// //                     </td>
// //                   </tr>

// //                   {expandedId === c._id && (
// //                     <tr className="bg-gray-50">
// //                       <td colSpan="5" className="p-4">
// //                         <DebitAllocations
// //                           allocations={allocations[c._id]}
// //                         />
// //                       </td>
// //                     </tr>
// //                   )}
// //                 </Fragment>
// //               ))}
// //             </tbody>
// //           </table>
// //         )}
// //       </div>
// //     </div>
// //   );
// // }

// // export default CreditTransactionList;

// import { useEffect, useState } from "react";
// import axiosInstance from "../../apis/axiosInstance";

// function CreditTransactionList() {
//   const [credits, setCredits] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     axiosInstance
//       .get("/transaction/credit")
//       .then((res) => setCredits(res.data))
//       .finally(() => setLoading(false));
//   }, []);

//   return (
//     <div className="min-h-screen bg-gray-100 p-6">
//       <div className="bg-white max-w-5xl mx-auto rounded-2xl shadow-xl p-6">
//         <h1 className="text-2xl font-semibold mb-6">
//           Vendor Payments
//         </h1>

//         {loading && (
//           <p className="text-center text-gray-500">
//             Loading payments…
//           </p>
//         )}

//         {!loading && credits.length === 0 && (
//           <p className="text-center text-gray-400">
//             No payments recorded
//           </p>
//         )}

//         {!loading && credits.length > 0 && (
//           <table className="w-full border rounded-xl text-sm">
//             <thead className="bg-gray-100">
//               <tr>
//                 <th className="p-3 text-left">Date</th>
//                 <th className="p-3 text-left">Vendor</th>
//                 <th className="p-3 text-left">Payment Mode</th>
//                 <th className="p-3 text-right">Amount Paid</th>
//               </tr>
//             </thead>

//             <tbody className="divide-y">
//               {credits.map((c) => (
//                 <tr key={c._id} className="hover:bg-blue-50 transition">
//                   <td className="p-3">
//                     {new Date(c.paymentDate).toLocaleDateString()}
//                   </td>

//                   <td className="p-3">
//                     {c.vendorId?.name || "—"}
//                   </td>

//                   <td className="p-3">
//                     {c.paymentMode}
//                   </td>

//                   <td className="p-3 text-right font-semibold text-green-700">
//                     ₹{Number(c.totalPaidAmount).toFixed(2)}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         )}
//       </div>
//     </div>
//   );
// }

// export default CreditTransactionList;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function CreditTransactionList() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    axiosInstance
      .get("/transaction/credit")
      .then((res) => setCredits(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white max-w-6xl mx-auto rounded-2xl shadow-xl p-6">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-semibold">
            Vendor Payments
          </h1>

          <button
            onClick={() => navigate("/transactions/credit")}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            + Add Payment
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <p className="text-center text-gray-500">
            Loading payments…
          </p>
        )}

        {/* Empty */}
        {!loading && credits.length === 0 && (
          <p className="text-center text-gray-400">
            No payments recorded
          </p>
        )}

        {/* Table */}
        {!loading && credits.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border rounded-xl text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Vendor</th>
                  <th className="p-3 text-left">Payment Mode</th>
                  <th className="p-3 text-right">Amount Paid</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {credits.map((c) => (
                  <tr key={c._id} className="hover:bg-blue-50 transition">
                    {/* Date */}
                    <td className="p-3">
                      {new Date(c.paymentDate).toLocaleDateString()}
                    </td>

                    {/* Vendor */}
                    <td className="p-3 font-medium">
                      {c.vendorId?.name || "—"}
                    </td>

                    {/* Mode */}
                    <td className="p-3">
                      {c.paymentMode}
                    </td>

                    {/* Amount */}
                    <td className="p-3 text-right font-semibold text-green-700">
                      ₹{Number(c.totalPaidAmount).toFixed(2)}
                    </td>

                    {/* Actions */}
                    <td className="p-3 text-center space-x-2">
                      <button
                        onClick={() =>
                          navigate(`/transactions/credit/${c._id}`)
                        }
                        className="px-3 py-1 text-sm border rounded-lg text-blue-600 hover:bg-blue-50"
                      >
                        View
                      </button>

                      <a
                        href={`${import.meta.env.VITE_API_URL}/transaction/credit/${c._id}/receipt`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 text-sm border rounded-lg text-green-600 hover:bg-green-50"
                      >
                        Receipt
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}

export default CreditTransactionList;

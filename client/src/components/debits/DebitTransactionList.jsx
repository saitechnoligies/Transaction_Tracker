// // // import { useEffect, useState } from "react";
// // // import { Link } from "react-router-dom";
// // // import axiosInstance from "../../apis/axiosInstance";

// // // function DebitTransactionList() {
// // //   const [transactions, setTransactions] = useState([]);

// // //   useEffect(() => {
// // //     axiosInstance.get("/transaction/debit").then((res) => {
// // //       setTransactions(res.data);
// // //     });
// // //   }, []);

// // //   function deleteTxn(id) {
// // //     if (!confirm("Delete transaction? Tender balance will be restored.")) return;

// // //     axiosInstance.delete(`/transaction/${id}`).then(() => {
// // //       setTransactions((prev) => prev.filter((t) => t._id !== id));
// // //     });
// // //   }

// // //   return (
// // //     <div className="p-6">
// // //       <div className="flex justify-between mb-4">
// // //         <h1 className="text-xl font-semibold">Debit Transactions</h1>
// // //         <Link
// // //           to="/transactions/debit/add"
// // //           className="px-4 py-2 bg-blue-600 text-white rounded"
// // //         >
// // //           + Add
// // //         </Link>
// // //       </div>

// // //       <table className="w-full bg-white rounded shadow">
// // //         <thead className="bg-gray-100">
// // //           <tr>
// // //             <th className="p-3">Invoice</th>
// // //             <th>Tender</th>
// // //             <th>Vendor</th>
// // //             <th>Total</th>
// // //             <th>Date</th>
// // //             <th></th>
// // //           </tr>
// // //         </thead>
// // //         <tbody>
// // //           {transactions.map((t) => (
// // //             <tr key={t._id} className="border-t">
// // //               <td className="p-3">{t.invoiceNumber}</td>
// // //               <td>{t.tenderId?.workName}</td>
// // //               <td>{t.contactId?.name}</td>
// // //               <td>₹{t.grandTotal}</td>
// // //               <td>{new Date(t.createdAt).toLocaleDateString()}</td>
// // //               <td className="flex gap-3 p-2">
// // //                 <Link
// // //                   to={`/transactions/debit/${t._id}`}
// // //                   className="text-blue-600"
// // //                 >
// // //                   View
// // //                 </Link>
// // //                 <button
// // //                   onClick={() => deleteTxn(t._id)}
// // //                   className="text-red-600"
// // //                 >
// // //                   Delete
// // //                 </button>
// // //               </td>
// // //             </tr>
// // //           ))}
// // //         </tbody>
// // //       </table>
// // //     </div>
// // //   );
// // // }

// // // export default DebitTransactionList;


// // import { useEffect, useState } from "react";
// // import { Link } from "react-router-dom";
// // import axiosInstance from "../../apis/axiosInstance";

// // function DebitTransactionList() {
// //   const [transactions, setTransactions] = useState([]);

// //   useEffect(() => {
// //     axiosInstance.get("/transaction/debit").then(res => setTransactions(res.data));
// //   }, []);

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6">
// //       <div className="bg-white rounded-2xl shadow-xl p-6">

// //         <div className="flex justify-between mb-6">
// //           <h1 className="text-2xl font-semibold">Debit Transactions</h1>
// //           <Link to="/transactions/debit/new"
// //             className="px-5 py-2 bg-blue-600 text-white rounded-lg">
// //             + Add Debit
// //           </Link>
// //         </div>

// //         <table className="w-full">
// //           <thead className="bg-gray-50">
// //             <tr>
// //               <th className="p-3">Date</th>
// //               <th className="p-3">Item</th>
// //               <th className="p-3">Vendor</th>
// //               <th className="p-3">Amount</th>
// //               <th className="p-3">Actions</th>
// //             </tr>
// //           </thead>

// //           <tbody>
// //             {transactions.map(t => (
// //               <tr key={t._id} className="border-t">
// //                 <td className="p-3">
// //                   {new Date(t.transactionDate).toLocaleDateString()}
// //                 </td>
// //                 <td className="p-3">{t.itemName}</td>
// //                 <td className="p-3">{t.vendor?.name || "-"}</td>
// //                 <td className="p-3 font-semibold">₹ {t.grandTotal}</td>
// //                 <td className="p-3">
// //                   <Link to={`/transactions/debit/${t._id}`}
// //                     className="text-blue-600">
// //                     View
// //                   </Link>
// //                 </td>
// //               </tr>
// //             ))}
// //           </tbody>

// //         </table>
// //       </div>
// //     </div>
// //   );
// // }

// // export default DebitTransactionList;



// import { useEffect, useState } from "react";
// import { Link } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";

// function DebitTransactionList() {
//   const [transactions, setTransactions] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     axiosInstance
//       .get("/transaction/debit")
//       .then(res => setTransactions(res.data))
//       .finally(() => setLoading(false));
//   }, []);

//   return (
//     <div className="min-h-screen bg-gray-100 p-6">
//       <div className="bg-white rounded-2xl shadow-xl p-6 max-w-7xl mx-auto space-y-6">

//         {/* Header */}
//         <div className="flex justify-between items-center">
//           <div>
//             <h1 className="text-2xl font-semibold text-gray-800">
//               Debit Transactions
//             </h1>
//             <p className="text-sm text-gray-500">
//               All recorded debit purchases and expenses
//             </p>
//           </div>

//           <Link
//             to="/transactions/debit/new"
//             className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
//           >
//             + Add Debit
//           </Link>
//         </div>

//         {/* Loading */}
//         {loading && (
//           <div className="text-center py-12 text-gray-500">
//             Loading debit transactions…
//           </div>
//         )}

//         {/* Empty */}
//         {!loading && transactions.length === 0 && (
//           <div className="text-center py-12 text-gray-400">
//             No debit transactions found.
//           </div>
//         )}

//         {/* Table */}
//         {!loading && transactions.length > 0 && (
//           <div className="overflow-x-auto">
//             <table className="w-full border rounded-xl overflow-hidden text-sm">
//               <thead className="bg-gray-100 text-gray-700">
//                 <tr>
//                   <th className="p-3 text-left">Date</th>
//                   <th className="p-3 text-left">Item</th>
//                   <th className="p-3 text-left">Vendor</th>
//                   <th className="p-3 text-right">Total</th>
//                   <th className="p-3 text-right">Balance</th>
//                   <th className="p-3 text-center">Status</th>
//                   <th className="p-3 text-center">Actions</th>
//                 </tr>
//               </thead>

//               <tbody className="divide-y">
//                 {transactions.map((t, idx) => {
//                   const paid = t.paidAmount || 0;
//                   const balance = Math.max(t.grandTotal - paid, 0);

//                   return (
//                     <tr
//                       key={t._id}
//                       className={`hover:bg-blue-50 transition ${
//                         idx % 2 === 0 ? "bg-white" : "bg-gray-50"
//                       }`}
//                     >
//                       <td className="p-3">
//                         {new Date(t.transactionDate).toLocaleDateString()}
//                       </td>

//                       <td className="p-3 font-medium">
//                         {t.itemName || t.itemId?.itemName || "Unnamed Item"}
//                         <p className="text-xs text-gray-500">
//                           Qty: {t.quantity} {t.unit || ""}
//                         </p>
//                       </td>

//                       <td className="p-3">
//                         {t.vendorId?.name || "Vendor not available"}
//                       </td>

//                       <td className="p-3 text-right font-semibold">
//                         ₹{t.grandTotal}
//                       </td>

//                       <td
//                         className={`p-3 text-right font-semibold ${
//                           balance > 0 ? "text-red-600" : "text-green-600"
//                         }`}
//                       >
//                         ₹{balance}
//                       </td>

//                       <td className="p-3 text-center">
//                         <StatusPill status={t.paymentStatus} />
//                       </td>

//                       <td className="p-3 text-center">
//                         <Link
//                           to={`/transactions/debit/${t._id}`}
//                           className="text-blue-600 hover:underline"
//                         >
//                           View
//                         </Link>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}

//       </div>
//     </div>
//   );
// }

// /* ---------------- UI Helpers ---------------- */

// const StatusPill = ({ status }) => {
//   const styles = {
//     UNPAID: "bg-red-100 text-red-700",
//     PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
//     PAID: "bg-green-100 text-green-700",
//   };

//   return (
//     <span
//       className={`px-3 py-1 rounded-full text-xs font-semibold ${
//         styles[status] || "bg-gray-100 text-gray-600"
//       }`}
//     >
//       {status?.replace("_", " ") || "UNKNOWN"}
//     </span>
//   );
// };

// export default DebitTransactionList;



import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function DebitTransactionList() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

    useEffect(() => {
      console.trace("API CALL TRACE");

      axiosInstance
        .get("/transaction/debit")
        .then(res => setTransactions(res.data))
        .finally(() => setLoading(false));
    }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Debit Transactions
            </h1>
            <p className="text-sm text-gray-500">
              All recorded debit purchases and expenses
            </p>
          </div>

          <Link
            to="/transactions/debit/new"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Debit
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12 text-gray-500">
            Loading debit transactions…
          </div>
        )}

        {/* Empty */}
        {!loading && transactions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No debit transactions found.
          </div>
        )}

        {/* Table */}
        {!loading && transactions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border rounded-xl overflow-hidden text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Item</th>
                  <th className="p-3 text-left">Vendor</th>
                  <th className="p-3 text-left">Work / Tender</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {transactions.map((t, idx) => {
                  const paid = t.paidAmount || 0;
                  const balance = Math.max(t.grandTotal - paid, 0);

                  return (
                    <tr
                      key={t._id}
                      className={`hover:bg-blue-50 transition ${
                        idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      {/* Date */}
                      <td className="p-3 whitespace-nowrap">
                        {new Date(t.transactionDate).toLocaleDateString()}
                      </td>

                      {/* Item */}
                      <td className="p-3 font-medium">
                        {t.itemName || t.itemId?.itemName || "Unnamed Item"}
                        <p className="text-xs text-gray-500">
                          Qty: {t.quantity} {t.unit || ""}
                        </p>
                      </td>

                      {/* Vendor */}
                      <td className="p-3">
                        {t.vendorId?.name || "Vendor not available"}
                      </td>

                      {/* Tender / Work */}
                      <td className="p-3">
                        {t.tenderId?.workName || "General Expense"}
                      </td>

                      {/* Total */}
                      <td className="p-3 text-right font-semibold">
                        ₹{t.grandTotal}
                      </td>

                      {/* Balance */}
                      <td
                        className={`p-3 text-right font-semibold ${
                          balance > 0 ? "text-red-600" : "text-green-600"
                        }`}
                      >
                        ₹{balance}
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center">
                        <StatusPill status={t.paymentStatus} />
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-center">
                        <Link
                          to={`/transactions/debit/${t._id}`}
                          className="text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}

/* ---------------- UI Helpers ---------------- */

const StatusPill = ({ status }) => {
  const styles = {
    UNPAID: "bg-red-100 text-red-700",
    PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
    PAID: "bg-green-100 text-green-700",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "UNKNOWN"}
    </span>
  );
};

export default DebitTransactionList;

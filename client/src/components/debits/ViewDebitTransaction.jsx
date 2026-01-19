// // // // import { useEffect, useState } from "react";
// // // // import { useParams, useNavigate } from "react-router-dom";
// // // // import axiosInstance from "../../apis/axiosInstance";

// // // // function ViewDebitTransaction() {
// // // //   const { id } = useParams();
// // // //   const navigate = useNavigate();
// // // //   const [txn, setTxn] = useState(null);

// // // //   useEffect(() => {
// // // //     axiosInstance.get(`/transaction/debit/${id}`).then((res) => {
// // // //       setTxn(res.data);
// // // //     });
// // // //   }, [id]);

// // // //   if (!txn) return <p className="p-6">Loading...</p>;

// // // //   return (
// // // //     <div className="p-6 max-w-3xl mx-auto bg-white rounded shadow">
// // // //       <h1 className="text-xl font-semibold mb-4">Debit Transaction</h1>

// // // //       <div className="grid grid-cols-2 gap-4 text-sm">
// // // //         <p><b>Invoice:</b> {txn.invoiceNumber}</p>
// // // //         <p><b>Date:</b> {new Date(txn.createdAt).toLocaleDateString()}</p>
// // // //         <p><b>Tender:</b> {txn.tenderId?.workName}</p>
// // // //         <p><b>Vendor:</b> {txn.contactId?.name}</p>
// // // //         <p><b>Item:</b> {txn.itemId?.itemName}</p>
// // // //         <p><b>UOM:</b> {txn.uom}</p>
// // // //         <p><b>Price:</b> ₹{txn.price}</p>
// // // //         <p><b>Qty:</b> {txn.quantity}</p>
// // // //         <p><b>Taxable:</b> ₹{txn.taxableAmount}</p>
// // // //         <p><b>CGST:</b> ₹{txn.cgst}</p>
// // // //         <p><b>SGST:</b> ₹{txn.sgst}</p>
// // // //         <p className="font-semibold">
// // // //           <b>Grand Total:</b> ₹{txn.grandTotal}
// // // //         </p>
// // // //       </div>

// // // //       <div className="mt-6 text-right">
// // // //         <button
// // // //           onClick={() => navigate("/transactions/debit")}
// // // //           className="px-4 py-2 border rounded"
// // // //         >
// // // //           Back
// // // //         </button>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default ViewDebitTransaction;

// // // import { useEffect, useState } from "react";
// // // import { useParams, Link } from "react-router-dom";
// // // import axiosInstance from "../../apis/axiosInstance";

// // // function ViewDebitTransaction() {
// // //   const { id } = useParams();
// // //   const [tx, setTx] = useState(null);

// // //   useEffect(() => {
// // //     axiosInstance.get(`/transaction/debit/${id}`).then(res => setTx(res.data));
// // //   }, [id]);

// // //   if (!tx) return <p className="p-6">Loading...</p>;

// // //   return (
// // //     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// // //       <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-6">

// // //         <h1 className="text-2xl font-semibold mb-4">Debit Transaction</h1>

// // //         <div className="grid grid-cols-2 gap-4">
// // //           <p><strong>Item:</strong> {tx.itemName}</p>
// // //           <p><strong>Unit:</strong> {tx.unit}</p>
// // //           <p><strong>Price:</strong> ₹ {tx.price}</p>
// // //           <p><strong>Quantity:</strong> {tx.quantity}</p>
// // //           <p><strong>Tax %:</strong> {tx.taxPercentage}%</p>
// // //           <p><strong>Date:</strong> {new Date(tx.transactionDate).toDateString()}</p>
// // //         </div>

// // //         <div className="mt-6 bg-gray-50 p-4 rounded-lg">
// // //           <p>Taxable Amount: ₹ {tx.taxableAmount}</p>
// // //           <p>CGST: ₹ {tx.cgst}</p>
// // //           <p>SGST: ₹ {tx.sgst}</p>
// // //           <p className="font-bold text-green-700">
// // //             Grand Total: ₹ {tx.grandTotal}
// // //           </p>
// // //         </div>

// // //         <div className="flex justify-end mt-6">
// // //           <Link to="/transactions/debit" className="text-blue-600">
// // //             ← Back
// // //           </Link>
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default ViewDebitTransaction;

// // import { useEffect, useState } from "react";
// // import { useParams, Link } from "react-router-dom";
// // import axiosInstance from "../../apis/axiosInstance";

// // function ViewDebitTransaction() {
// //   const { id } = useParams();
// //   const [tx, setTx] = useState(null);
// //   const [loading, setLoading] = useState(true);

// //   useEffect(() => {
// //     axiosInstance
// //       .get(`/transaction/debit/${id}`)
// //       .then(res => setTx(res.data))
// //       .finally(() => setLoading(false));
// //   }, [id]);

// //   if (loading) {
// //     return (
// //       <div className="min-h-screen flex items-center justify-center text-gray-500">
// //         Loading transaction details…
// //       </div>
// //     );
// //   }

// //   if (!tx) {
// //     return (
// //       <div className="min-h-screen flex items-center justify-center text-gray-500">
// //         Transaction not found
// //       </div>
// //     );
// //   }

// //   const paid = tx.paidAmount || 0;
// //   const balance = Math.max(tx.grandTotal - paid, 0);

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// //       <div className="bg-white max-w-4xl w-full rounded-2xl shadow-xl space-y-6">

// //         {/* Header */}
// //         <div className="border-b px-8 py-6 flex justify-between items-center">
// //           <div>
// //             <h1 className="text-2xl font-semibold text-gray-800">
// //               Debit Transaction Details
// //             </h1>
// //             <p className="text-sm text-gray-500">
// //               Complete information about this debit entry
// //             </p>
// //           </div>

// //           <Link
// //             to="/transactions/debit"
// //             className="text-blue-600 hover:underline"
// //           >
// //             ← Back
// //           </Link>
// //         </div>

// //         {/* Core Details */}
// //         <div className="px-8 grid md:grid-cols-2 gap-6 text-sm">

// //           <Detail label="Item">
// //             {tx.itemName || tx.itemId?.itemName || "Unnamed Item"}
// //           </Detail>

// //           <Detail label="Vendor">
// //             {tx.vendorId?.name || "Vendor not available"}
// //           </Detail>

// //           <Detail label="Work / Tender">
// //             {tx.tenderId?.workName || "General Expense"}
// //           </Detail>

// //           <Detail label="Transaction Date">
// //             {new Date(tx.transactionDate).toDateString()}
// //           </Detail>

// //           <Detail label="Quantity">
// //             {tx.quantity} {tx.unit}
// //           </Detail>

// //           <Detail label="Unit Price">
// //             ₹ {tx.price}
// //           </Detail>

// //           <Detail label="Tax Percentage">
// //             {tx.taxPercentage} %
// //           </Detail>

// //           <Detail label="Payment Status">
// //             <StatusPill status={tx.paymentStatus} />
// //           </Detail>
// //         </div>

// //         {/* Financial Summary */}
// //         <div className="px-8">
// //           <h3 className="font-semibold text-gray-700 mb-3">
// //             Financial Breakdown
// //           </h3>

// //           <div className="grid md:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
// //             <CalcRow label="Taxable Amount" value={tx.taxableAmount} />
// //             <CalcRow label="CGST" value={tx.cgst} />
// //             <CalcRow label="SGST" value={tx.sgst} />
// //             <CalcRow label="Grand Total" value={tx.grandTotal} highlight />
// //             <CalcRow label="Paid Amount" value={paid} />
// //             <CalcRow
// //               label="Outstanding Balance"
// //               value={balance}
// //               danger={balance > 0}
// //             />
// //           </div>
// //         </div>

// //         {/* Notes */}
// //         {tx.notes && (
// //           <div className="px-8 pb-6">
// //             <h3 className="font-semibold text-gray-700 mb-2">
// //               Notes
// //             </h3>
// //             <div className="bg-gray-50 border rounded-lg p-4 text-sm text-gray-700">
// //               {tx.notes}
// //             </div>
// //           </div>
// //         )}
// //       </div>
// //     </div>
// //   );
// // }

// // /* ---------------- UI Helpers ---------------- */

// // const Detail = ({ label, children }) => (
// //   <div>
// //     <p className="text-xs text-gray-500 mb-1">{label}</p>
// //     <p className="font-medium text-gray-800">{children}</p>
// //   </div>
// // );

// // const CalcRow = ({ label, value, highlight, danger }) => (
// //   <>
// //     <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
// //       {label}
// //     </p>
// //     <p
// //       className={`text-right ${
// //         highlight
// //           ? "font-bold text-green-700"
// //           : danger
// //           ? "font-semibold text-red-600"
// //           : ""
// //       }`}
// //     >
// //       ₹ {Number(value).toFixed(2)}
// //     </p>
// //   </>
// // );

// // const StatusPill = ({ status }) => {
// //   const styles = {
// //     UNPAID: "bg-red-100 text-red-700",
// //     PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
// //     PAID: "bg-green-100 text-green-700",
// //   };

// //   return (
// //     <span
// //       className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
// //         styles[status] || "bg-gray-100 text-gray-600"
// //       }`}
// //     >
// //       {status?.replace("_", " ") || "UNKNOWN"}
// //     </span>
// //   );
// // };

// // export default ViewDebitTransaction;

// import { useEffect, useState } from "react";
// import { useParams, Link, useNavigate } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";

// function ViewDebitTransaction() {
//   const { id } = useParams();
//   const navigate = useNavigate();

//   const [tx, setTx] = useState(null);
//   const [credits, setCredits] = useState([]);
//   const [loading, setLoading] = useState(true);
//   // const [payAmount, setPayAmount] = useState(balance);

//   useEffect(() => {
//     Promise.all([
//       axiosInstance.get(`/transaction/debit/${id}`),
//       axiosInstance.get(`/transaction/debit/${id}/credits`),
//     ])
//       .then(([txRes, creditRes]) => {
//         setTx(txRes.data);
//         setCredits(creditRes.data);
//       })
//       .finally(() => setLoading(false));
//   }, [id]);

//   if (loading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center text-gray-500">
//         Loading transaction details…
//       </div>
//     );
//   }

//   if (!tx) {
//     return (
//       <div className="min-h-screen flex items-center justify-center text-gray-500">
//         Transaction not found
//       </div>
//     );
//   }

//   // const paid = tx.paidAmount || 0;
//   // const balance = Math.max(tx.grandTotal - paid, 0);

//   const [payAmount, setPayAmount] = useState(0);

//   // after tx is loaded
//   const paid = tx?.paidAmount || 0;
//   const balance = tx ? Math.max(tx.grandTotal - paid, 0) : 0;

//   useEffect(() => {
//     if (balance > 0) {
//       setPayAmount(balance);
//     }
//   }, [balance]);

//   const handleSettle = () => {
//     if (payAmount <= 0 || payAmount > balance) {
//       alert("Invalid payment amount");
//       return;
//     }

//     navigate("/transactions/credit/pay", {
//       state: {
//         selected: [
//           {
//             ...tx,
//             payNow: payAmount, // 🔥 PARTIAL AMOUNT
//           },
//         ],
//         filters: {
//           vendorId: tx.vendorId?._id,
//           tenderId: tx.tenderId?._id,
//           itemId: tx.itemId?._id,
//         },
//       },
//     });
//   };

//   // const handleSettle = () => {
//   //   navigate("/transactions/credit/pay", {
//   //     state: {
//   //       selected: [
//   //         {
//   //           ...tx,
//   //           payNow: balance,
//   //         },
//   //       ],
//   //       filters: {
//   //         vendorId: tx.vendorId?._id,
//   //         tenderId: tx.tenderId?._id,
//   //         itemId: tx.itemId?._id,
//   //       },
//   //     },
//   //   });
//   // };

//   return (
//     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
//       <div className="bg-white max-w-5xl w-full rounded-2xl shadow-xl space-y-6">
//         {/* Header */}
//         <div className="border-b px-8 py-6 flex justify-between items-center">
//           <div>
//             <h1 className="text-2xl font-semibold text-gray-800">
//               Debit Transaction Details
//             </h1>
//             <p className="text-sm text-gray-500">
//               Complete view of debit and its settlements
//             </p>
//           </div>

//           <Link
//             to="/transactions/debit"
//             className="text-blue-600 hover:underline"
//           >
//             ← Back
//           </Link>
//         </div>

//         {/* Core Details */}
//         <div className="px-8 grid md:grid-cols-2 gap-6 text-sm">
//           <Detail label="Item">
//             {tx.itemName || tx.itemId?.itemName || "Unnamed Item"}
//           </Detail>

//           <Detail label="Vendor">
//             {tx.vendorId?.name || "Vendor not available"}
//           </Detail>

//           <Detail label="Work / Tender">
//             {tx.tenderId?.workName || "General Expense"}
//           </Detail>

//           <Detail label="Transaction Date">
//             {new Date(tx.transactionDate).toDateString()}
//           </Detail>

//           <Detail label="Quantity">
//             {tx.quantity} {tx.unit}
//           </Detail>

//           <Detail label="Unit Price">₹ {tx.price}</Detail>

//           <Detail label="Tax Percentage">{tx.taxPercentage} %</Detail>

//           <Detail label="Payment Status">
//             <StatusPill status={tx.paymentStatus} />
//           </Detail>
//         </div>

//         {/* Financial Summary */}
//         <div className="px-8">
//           <h3 className="font-semibold text-gray-700 mb-3">
//             Financial Summary
//           </h3>

//           <div className="grid md:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
//             <CalcRow label="Taxable Amount" value={tx.taxableAmount} />
//             <CalcRow label="CGST" value={tx.cgst} />
//             <CalcRow label="SGST" value={tx.sgst} />
//             <CalcRow label="Grand Total" value={tx.grandTotal} highlight />
//             <CalcRow label="Paid Amount" value={paid} />
//             <CalcRow
//               label="Outstanding Balance"
//               value={balance}
//               danger={balance > 0}
//             />
//           </div>
//         </div>

//         {/* Action */}
//         {balance > 0 && (
//           <div className="px-8 space-y-2">
//             <label className="block text-sm text-gray-600">Amount to Pay</label>

//             <input
//               type="number"
//               min={1}
//               max={balance}
//               value={payAmount}
//               onChange={(e) =>
//                 setPayAmount(Math.min(Number(e.target.value), balance))
//               }
//               className="border rounded-lg px-3 py-2 w-48"
//             />

//             <p className="text-xs text-gray-500">
//               Outstanding balance: ₹{balance}
//             </p>

//             <button
//               onClick={handleSettle}
//               disabled={payAmount <= 0}
//               className="mt-2 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-50"
//             >
//               Settle Payment
//             </button>
//           </div>
//         )}

//         {/* {balance > 0 && (
//           <div className="px-8">
//             <button
//               onClick={handleSettle}
//               className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl"
//             >
//               Settle / Record Payment
//             </button>
//           </div>
//         )} */}

//         {/* Payment History */}
//         <div className="px-8 pb-6">
//           <h3 className="font-semibold text-gray-700 mb-3">Payment History</h3>

//           {credits.length === 0 ? (
//             <p className="text-sm text-gray-500">
//               No payments recorded for this debit yet.
//             </p>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="w-full border rounded-lg text-sm">
//                 <thead className="bg-gray-100">
//                   <tr>
//                     <th className="p-3 text-left">Date</th>
//                     <th className="p-3 text-left">Mode</th>
//                     <th className="p-3 text-left">Reference</th>
//                     <th className="p-3 text-right">Paid</th>
//                     <th className="p-3 text-center">Receipt</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y">
//                   {credits.map((c) => (
//                     <tr key={c.creditId}>
//                       <td className="p-3">
//                         {new Date(c.paymentDate).toLocaleDateString()}
//                       </td>
//                       <td className="p-3">{c.paymentMode}</td>
//                       <td className="p-3">{c.referenceNo || "—"}</td>
//                       <td className="p-3 text-right text-green-700 font-semibold">
//                         ₹{c.paidAmount}
//                       </td>
//                       <td className="p-3 text-center">
//                         <Link
//                           to={`/transactions/credit/${c.creditId}`}
//                           className="text-blue-600 hover:underline"
//                         >
//                           View
//                         </Link>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

// /* ---------------- UI Helpers ---------------- */

// const Detail = ({ label, children }) => (
//   <div>
//     <p className="text-xs text-gray-500 mb-1">{label}</p>
//     <p className="font-medium text-gray-800">{children}</p>
//   </div>
// );

// const CalcRow = ({ label, value, highlight, danger }) => (
//   <>
//     <p
//       className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}
//     >
//       {label}
//     </p>
//     <p
//       className={`text-right ${
//         highlight
//           ? "font-bold text-green-700"
//           : danger
//           ? "font-semibold text-red-600"
//           : ""
//       }`}
//     >
//       ₹ {Number(value).toFixed(2)}
//     </p>
//   </>
// );

// const StatusPill = ({ status }) => {
//   const styles = {
//     UNPAID: "bg-red-100 text-red-700",
//     PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
//     PAID: "bg-green-100 text-green-700",
//   };

//   return (
//     <span
//       className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
//         styles[status] || "bg-gray-100 text-gray-600"
//       }`}
//     >
//       {status?.replace("_", " ") || "UNKNOWN"}
//     </span>
//   );
// };

// export default ViewDebitTransaction;


import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewDebitTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();

  /* ---------------- State ---------------- */
  const [tx, setTx] = useState(null);
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payAmount, setPayAmount] = useState(0);

  /* ---------------- Fetch Data ---------------- */
  // useEffect(() => {
  //   Promise.all([
  //     axiosInstance.get(`/transaction/debit/${id}`),
  //     axiosInstance.get(`/transaction/debit/${id}/credits`),
  //   ])
  //     .then(([txRes, creditRes]) => {
  //       setTx(txRes.data);
  //       setCredits(creditRes.data);
  //     })
  //     .finally(() => setLoading(false));
  // }, [id]);

useEffect(() => {
  Promise.all([
    axiosInstance.get(`/transaction/debit/${id}`),
    axiosInstance.get(`/transaction/debit/${id}/credits`),
  ])
    .then(([txRes, creditRes]) => {
      const txData = txRes.data;
      setTx(txData);
      setCredits(creditRes.data);

      const paid = txData.paidAmount || 0;
      const balance = Math.max(txData.grandTotal - paid, 0);

      setPayAmount(balance); // ✅ ONE-TIME initialization
    })
    .finally(() => setLoading(false));
}, [id]);


  /* ---------------- Derived Values ---------------- */
  const paid = tx?.paidAmount || 0;
  const balance = tx ? Math.max(tx.grandTotal - paid, 0) : 0;

  /* ---------------- Sync Default Pay Amount ---------------- */
  // useEffect(() => {
  //   if (balance > 0) {
  //     setPayAmount(balance);
  //   }
  // }, [balance]);

  /* ---------------- Actions ---------------- */
  const handleSettle = () => {
    if (payAmount <= 0 || payAmount > balance) {
      alert("Invalid payment amount");
      return;
    }

    navigate("/transactions/credit/pay", {
      state: {
        selected: [
          {
            ...tx,
            payNow: payAmount,
          },
        ],
        filters: {
          vendorId: tx.vendorId?._id,
          tenderId: tx.tenderId?._id,
          itemId: tx.itemId?._id,
        },
      },
    });
  };

  /* ---------------- Loading / Error ---------------- */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading transaction details…
      </div>
    );
  }

  if (!tx) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Transaction not found
      </div>
    );
  }

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white max-w-5xl w-full rounded-2xl shadow-xl space-y-6">

        {/* Header */}
        <div className="border-b px-8 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Debit Transaction Details
            </h1>
            <p className="text-sm text-gray-500">
              Complete view of debit and its settlements
            </p>
          </div>

          <Link to="/transactions/debit" className="text-blue-600 hover:underline">
            ← Back
          </Link>
        </div>

        {/* Core Details */}
        <div className="px-8 grid md:grid-cols-2 gap-6 text-sm">
          <Detail label="Item">
            {tx.itemName || tx.itemId?.itemName || "Unnamed Item"}
          </Detail>

          <Detail label="Vendor">
            {tx.vendorId?.name || "Vendor not available"}
          </Detail>

          <Detail label="Work / Tender">
            {tx.tenderId?.workName || "General Expense"}
          </Detail>

          <Detail label="Transaction Date">
            {new Date(tx.transactionDate).toDateString()}
          </Detail>

          <Detail label="Quantity">
            {tx.quantity} {tx.unit}
          </Detail>

          <Detail label="Unit Price">₹ {tx.price}</Detail>

          <Detail label="Tax Percentage">{tx.taxPercentage} %</Detail>

          <Detail label="Payment Status">
            <StatusPill status={tx.paymentStatus} />
          </Detail>
        </div>

        {/* Financial Summary */}
        <div className="px-8">
          <h3 className="font-semibold text-gray-700 mb-3">
            Financial Summary
          </h3>

          <div className="grid md:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow label="Taxable Amount" value={tx.taxableAmount} />
            <CalcRow label="CGST" value={tx.cgst} />
            <CalcRow label="SGST" value={tx.sgst} />
            <CalcRow label="Grand Total" value={tx.grandTotal} highlight />
            <CalcRow label="Paid Amount" value={paid} />
            <CalcRow
              label="Outstanding Balance"
              value={balance}
              danger={balance > 0}
            />
          </div>
        </div>

        {/* Settle Payment */}
        {balance > 0 && (
          <div className="px-8 space-y-2">
            <label className="block text-sm text-gray-600">
              Amount to Pay
            </label>

            <input
              type="number"
              min={1}
              max={balance}
              value={payAmount}
              onChange={(e) =>
                setPayAmount(Math.min(Number(e.target.value), balance))
              }
              className="border rounded-lg px-3 py-2 w-48"
            />

            <p className="text-xs text-gray-500">
              Outstanding balance: ₹{balance}
            </p>

            <button
              onClick={handleSettle}
              disabled={payAmount <= 0}
              className="mt-2 px-6 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-50"
            >
              Settle Payment
            </button>
          </div>
        )}

        {/* Payment History */}
        <div className="px-8 pb-6">
          <h3 className="font-semibold text-gray-700 mb-3">
            Payment History
          </h3>

          {credits.length === 0 ? (
            <p className="text-sm text-gray-500">
              No payments recorded for this debit yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border rounded-lg text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Mode</th>
                    <th className="p-3 text-left">Reference</th>
                    <th className="p-3 text-right">Paid</th>
                    <th className="p-3 text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {credits.map(c => (
                    <tr key={c.creditId}>
                      <td className="p-3">
                        {new Date(c.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="p-3">{c.paymentMode}</td>
                      <td className="p-3">{c.referenceNo || "—"}</td>
                      <td className="p-3 text-right text-green-700 font-semibold">
                        ₹{c.paidAmount}
                      </td>
                      <td className="p-3 text-center">
                        <Link
                          to={`/transactions/credit/${c.creditId}`}
                          className="text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

/* ---------------- UI Helpers ---------------- */

const Detail = ({ label, children }) => (
  <div>
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className="font-medium text-gray-800">{children}</p>
  </div>
);

const CalcRow = ({ label, value, highlight, danger }) => (
  <>
    <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
      {label}
    </p>
    <p
      className={`text-right ${
        highlight
          ? "font-bold text-green-700"
          : danger
          ? "font-semibold text-red-600"
          : ""
      }`}
    >
      ₹ {Number(value).toFixed(2)}
    </p>
  </>
);

const StatusPill = ({ status }) => {
  const styles = {
    UNPAID: "bg-red-100 text-red-700",
    PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
    PAID: "bg-green-100 text-green-700",
  };

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "UNKNOWN"}
    </span>
  );
};

export default ViewDebitTransaction;

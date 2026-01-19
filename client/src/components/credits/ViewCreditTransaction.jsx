// // // // import { useEffect, useState } from "react";
// // // // import { useParams, useNavigate } from "react-router-dom";
// // // // import axiosInstance from "../../apis/axiosInstance";


// // // // function ViewCreditTransaction() {
// // // //   const { id } = useParams();
// // // //   const navigate = useNavigate();
// // // //   const [tx, setTx] = useState(null);

// // // //   useEffect(() => {
// // // //     axiosInstance.get(`/transaction/credit/${id}`).then((res) => {
// // // //       setTx(res.data);
// // // //     });
// // // //   }, [id]);

// // // //   if (!tx) return null;

// // // //   return (
// // // //     <div className="p-6 bg-gray-100 min-h-screen flex justify-center">
// // // //       <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl">
// // // //         <div className="border-b px-6 py-4">
// // // //           <h2 className="text-xl font-semibold">Payment Details</h2>
// // // //         </div>

// // // //         <div className="px-6 py-6 grid grid-cols-2 gap-4 text-sm">
// // // //           <div>
// // // //             <p className="text-gray-500">Vendor</p>
// // // //             <p>{tx.contactId?.name}</p>
// // // //           </div>
// // // //           <div>
// // // //             <p className="text-gray-500">Amount Paid</p>
// // // //             <p className="font-semibold text-green-600">₹{tx.amountPaid}</p>
// // // //           </div>
// // // //           <div>
// // // //             <p className="text-gray-500">Payment Mode</p>
// // // //             <p>{tx.paymentMode}</p>
// // // //           </div>
// // // //           <div>
// // // //             <p className="text-gray-500">Debit Ref</p>
// // // //             <p>{tx.debitTransactionId}</p>
// // // //           </div>
// // // //         </div>

// // // //         <div className="px-6 py-4 border-t flex justify-end">
// // // //           <button onClick={() => navigate(-1)} className="border px-4 py-2 rounded">
// // // //             Back
// // // //           </button>
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default ViewCreditTransaction;



// // // import { useEffect, useState } from "react";
// // // import { useParams } from "react-router-dom";
// // // import axiosInstance from "../../apis/axiosInstance";

// // // function ViewCreditTransaction() {
// // //   const { id } = useParams();
// // //   const [credit, setCredit] = useState(null);

// // //   useEffect(() => {
// // //     axiosInstance.get(`/transaction/credit/${id}`).then(res => setCredit(res.data));
// // //   }, [id]);

// // //   if (!credit) return <p className="p-6">Loading...</p>;

// // //   return (
// // //     <div className="p-6 bg-gray-100 min-h-screen flex justify-center">
// // //       <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-3xl">

// // //         <h1 className="text-2xl font-semibold mb-4">Payment Details</h1>

// // //         <p><strong>Mode:</strong> {credit.credit.paymentMode}</p>
// // //         <p><strong>Total:</strong> ₹ {credit.credit.totalPaidAmount}</p>

// // //         <a
// // //           href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
// // //           target="_blank"
// // //           className="inline-block mt-6 px-6 py-2 bg-green-600 text-white rounded-lg"
// // //         >
// // //           Download Receipt
// // //         </a>

// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default ViewCreditTransaction;


// // import { useEffect, useState } from "react";
// // import { useNavigate, useParams } from "react-router-dom";
// // import axiosInstance from "../../apis/axiosInstance";

// // function ViewCreditTransaction() {
// //   const { id } = useParams();
// //   const navigate = useNavigate();
// //   const [credit, setCredit] = useState(null);

// //   useEffect(() => {
// //     axiosInstance.get(`/transaction/credit/${id}`)
// //       .then(res => setCredit(res.data));
// //   }, [id]);

// //   if (!credit) return <p className="p-6">Loading...</p>;

// //   return (
// //     <div className="p-6 bg-gray-100 min-h-screen flex justify-center">
// //       <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-3xl">

// //         {/* Header */}
// //         <div className="flex justify-between items-center mb-6">
// //           <h1 className="text-2xl font-semibold">Payment Details</h1>

// //           <button
// //             onClick={() => navigate("/transactions/credit/list")}
// //             className="text-blue-600 hover:underline"
// //           >
// //             ← Back to Payments
// //           </button>
// //         </div>

// //         <div className="space-y-2">
// //           <p><strong>Mode:</strong> {credit.credit.paymentMode}</p>
// //           <p><strong>Total Paid:</strong> ₹ {credit.credit.totalPaidAmount}</p>
// //         </div>

// //         <div className="mt-6 flex justify-end gap-4">
// //           <a
// //             href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
// //             target="_blank"
// //             className="px-6 py-2 bg-green-600 text-white rounded-lg"
// //           >
// //             Download Receipt
// //           </a>
// //         </div>

// //       </div>
// //     </div>
// //   );
// // }


// // export default ViewCreditTransaction;




// import { useEffect, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";

// function ViewCreditTransaction() {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const [credit, setCredit] = useState(null);

//   useEffect(() => {
//     axiosInstance.get(`/transaction/credit/${id}`)
//       .then(res => setCredit(res.data));
//   }, [id]);

//   if (!credit) return <p className="p-6">Loading...</p>;

//   return (
//     <div className="p-6 bg-gray-100 min-h-screen flex justify-center">
//       <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-3xl">

//         {/* Header */}
//         <div className="flex justify-between items-center mb-6">
//           <h1 className="text-2xl font-semibold">Payment Details</h1>

//           <button
//             onClick={() => navigate("/transactions/credit/list")}
//             className="text-blue-600 hover:underline"
//           >
//             ← Back to Payments
//           </button>
//         </div>

//         <div className="space-y-2">
//           <p><strong>Mode:</strong> {credit.credit.paymentMode}</p>
//           <p><strong>Total Paid:</strong> ₹ {credit.credit.totalPaidAmount}</p>
//         </div>

//         <div className="mt-6 flex justify-end gap-4">
//           <a
//             href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
//             target="_blank"
//             className="px-6 py-2 bg-green-600 text-white rounded-lg"
//           >
//             Download Receipt
//           </a>
//         </div>

//       </div>
//     </div>
//   );
// }


// export default ViewCreditTransaction;





import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewCreditTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [credit, setCredit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/credit/${id}`)
      .then((res) => {console.log(res);
      
        setCredit(res.data)})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading payment details…
      </div>
    );
  }

  if (!credit) {
    return (
      <div className="p-6 text-center text-red-500">
        Payment not found
      </div>
    );
  }

  const c = credit.credit;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-6 space-y-6">

        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold">
            Payment Details
          </h1>

          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="text-blue-600 hover:underline"
          >
            ← Back to Payments
          </button>
        </div>

        {/* Vendor & Date */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Vendor</p>
            <p className="font-semibold text-gray-800">
              {c.vendorId?.name || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Payment Date</p>
            <p className="font-semibold text-gray-800">
              {new Date(c.paymentDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Amount Card */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <p className="text-sm text-green-700">
            Total Amount Paid
          </p>
          <p className="text-3xl font-bold text-green-800">
            ₹{Number(c.totalPaidAmount).toFixed(2)}
          </p>
        </div>

        {/* Payment Meta */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Payment Mode</p>
            <p className="font-medium">{c.paymentMode}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Reference No</p>
            <p className="font-medium">
              {c.referenceNo || "—"}
            </p>
          </div>
        </div>

        {/* Notes */}
        {c.notes && (
          <div>
            <p className="text-xs text-gray-500">Notes</p>
            <p className="text-gray-700">{c.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <a
            href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
            target="_blank"
            rel="noreferrer"
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            Download Receipt
          </a>
        </div>

      </div>
    </div>
  );
}

export default ViewCreditTransaction;

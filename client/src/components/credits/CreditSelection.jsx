// // // // // // import { useEffect, useState } from "react";
// // // // // // import { useNavigate } from "react-router-dom";
// // // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // // function CreditSelection() {
// // // // // //   const navigate = useNavigate();

// // // // // //   const [filterType, setFilterType] = useState("");
// // // // // //   const [filterId, setFilterId] = useState("");
// // // // // //   const [options, setOptions] = useState([]);
// // // // // //   const [debits, setDebits] = useState([]);
// // // // // //   const [selected, setSelected] = useState({});

// // // // // //   // Load filter options
// // // // // //   useEffect(() => {
// // // // // //     if (filterType === "vendor")
// // // // // //       axiosInstance
// // // // // //         .get("/contact")
// // // // // //         .then((res) =>
// // // // // //           setOptions(res.data.filter((c) => c.contactType === "Vendor"))
// // // // // //         );

// // // // // //     if (filterType === "tender")
// // // // // //       axiosInstance.get("/tender").then((res) => setOptions(res.data));

// // // // // //     if (filterType === "item")
// // // // // //       axiosInstance.get("/item").then((res) => setOptions(res.data));
// // // // // //   }, [filterType]);

// // // // // //   // Load debit transactions
// // // // // //   useEffect(() => {
// // // // // //     if (!filterType || !filterId) return;

// // // // // //     axiosInstance
// // // // // //       .get(`/transaction/debit?type=${filterType}&id=${filterId}`)
// // // // // //       .then((res) => setDebits(res.data));
// // // // // //   }, [filterType, filterId]);

// // // // // //   const toggleSelect = (tx) => {
// // // // // //     const outstanding = tx.grandTotal - tx.paidAmount;

// // // // // //     setSelected((prev) => {
// // // // // //       if (prev[tx._id]) {
// // // // // //         const copy = { ...prev };
// // // // // //         delete copy[tx._id];
// // // // // //         return copy;
// // // // // //       }
// // // // // //       return {
// // // // // //         ...prev,
// // // // // //         [tx._id]: {
// // // // // //           ...tx,
// // // // // //           payNow: outstanding,
// // // // // //         },
// // // // // //       };
// // // // // //     });
// // // // // //   };

// // // // // //   const updatePayNow = (id, value) => {
// // // // // //     setSelected((prev) => ({
// // // // // //       ...prev,
// // // // // //       [id]: {
// // // // // //         ...prev[id],
// // // // // //         payNow: Math.min(
// // // // // //           Number(value),
// // // // // //           prev[id].grandTotal - prev[id].paidAmount
// // // // // //         ),
// // // // // //       },
// // // // // //     }));
// // // // // //   };

// // // // // //   const proceed = () => {
// // // // // //     navigate("/transactions/credit/pay", {
// // // // // //       state: { selected: Object.values(selected), filterType, filterId },
// // // // // //     });
// // // // // //   };

// // // // // //   const totalPaying = Object.values(selected).reduce(
// // // // // //     (sum, t) => sum + t.payNow,
// // // // // //     0
// // // // // //   );

// // // // // //   return (
// // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // //       <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
// // // // // //         {/* <h1 className="text-2xl font-semibold">Make Payment</h1> */}
// // // // // //         <div className="flex justify-between items-center">
// // // // // //           <h1 className="text-2xl font-semibold">Make Payment</h1>

// // // // // //           <button
// // // // // //             onClick={() => navigate("/transactions/credit/list")}
// // // // // //             className="text-blue-600 hover:underline"
// // // // // //           >
// // // // // //             ← Back to Payments
// // // // // //           </button>
// // // // // //         </div>

// // // // // //         {/* Filters */}
// // // // // //         <div className="grid md:grid-cols-2 gap-5">
// // // // // //           <select
// // // // // //             className="border-2 rounded-lg p-2"
// // // // // //             value={filterType}
// // // // // //             onChange={(e) => {
// // // // // //               setFilterType(e.target.value);
// // // // // //               setFilterId("");
// // // // // //               setDebits([]);
// // // // // //             }}
// // // // // //           >
// // // // // //             <option value="">Pay By</option>
// // // // // //             <option value="vendor">Vendor</option>
// // // // // //             <option value="tender">Tender</option>
// // // // // //             <option value="item">Item</option>
// // // // // //           </select>

// // // // // //           <select
// // // // // //             className="border-2 rounded-lg p-2"
// // // // // //             value={filterId}
// // // // // //             onChange={(e) => setFilterId(e.target.value)}
// // // // // //           >
// // // // // //             <option value="">Select</option>
// // // // // //             {options.map((o) => (
// // // // // //               <option key={o._id} value={o._id}>
// // // // // //                 {o.name || o.workName || o.itemName}
// // // // // //               </option>
// // // // // //             ))}
// // // // // //           </select>
// // // // // //         </div>

// // // // // //         {/* Debit List */}
// // // // // //         {debits.length > 0 && (
// // // // // //           <table className="w-full mt-6">
// // // // // //             <thead className="bg-gray-50">
// // // // // //               <tr>
// // // // // //                 <th></th>
// // // // // //                 <th>Item</th>
// // // // // //                 <th>Total</th>
// // // // // //                 <th>Paid</th>
// // // // // //                 <th>Balance</th>
// // // // // //                 <th>Pay Now</th>
// // // // // //               </tr>
// // // // // //             </thead>
// // // // // //             <tbody>
// // // // // //               {debits.map((tx) => {
// // // // // //                 const outstanding = tx.grandTotal - tx.paidAmount;
// // // // // //                 return (
// // // // // //                   <tr key={tx._id} className="border-t">
// // // // // //                     <td className="p-2 text-center">
// // // // // //                       <input
// // // // // //                         type="checkbox"
// // // // // //                         checked={!!selected[tx._id]}
// // // // // //                         onChange={() => toggleSelect(tx)}
// // // // // //                       />
// // // // // //                     </td>
// // // // // //                     <td className="p-2">{tx.itemName}</td>
// // // // // //                     <td className="p-2">₹ {tx.grandTotal}</td>
// // // // // //                     <td className="p-2">₹ {tx.paidAmount}</td>
// // // // // //                     <td className="p-2 font-semibold">₹ {outstanding}</td>
// // // // // //                     <td className="p-2">
// // // // // //                       {selected[tx._id] && (
// // // // // //                         <input
// // // // // //                           type="number"
// // // // // //                           className="border rounded p-1 w-24"
// // // // // //                           value={selected[tx._id].payNow}
// // // // // //                           onChange={(e) => updatePayNow(tx._id, e.target.value)}
// // // // // //                         />
// // // // // //                       )}
// // // // // //                     </td>
// // // // // //                   </tr>
// // // // // //                 );
// // // // // //               })}
// // // // // //             </tbody>
// // // // // //           </table>
// // // // // //         )}

// // // // // //         {/* Footer */}
// // // // // //         <div className="flex justify-between items-center pt-4">
// // // // // //           <p className="font-semibold">
// // // // // //             Paying Now: ₹ {totalPaying.toFixed(2)}
// // // // // //           </p>

// // // // // //           <button
// // // // // //             disabled={totalPaying <= 0}
// // // // // //             onClick={proceed}
// // // // // //             className="px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
// // // // // //           >
// // // // // //             Proceed to Payment
// // // // // //           </button>
// // // // // //         </div>
// // // // // //       </div>
// // // // // //     </div>
// // // // // //   );
// // // // // // }

// // // // // // export default CreditSelection;

// // // // // import { useEffect, useState } from "react";
// // // // // import { useNavigate } from "react-router-dom";
// // // // // import axiosInstance from "../../apis/axiosInstance";

// // // // // function CreditSelection() {
// // // // //   const navigate = useNavigate();

// // // // //   /* ---------------- Filters ---------------- */
// // // // //   const [vendorId, setVendorId] = useState("");
// // // // //   const [tenderId, setTenderId] = useState("");
// // // // //   const [itemId, setItemId] = useState("");

// // // // //   const [vendors, setVendors] = useState([]);
// // // // //   const [tenders, setTenders] = useState([]);
// // // // //   const [items, setItems] = useState([]);

// // // // //   /* ---------------- Data ---------------- */
// // // // //   const [debits, setDebits] = useState([]);
// // // // //   const [selected, setSelected] = useState({});

// // // // //   /* ---------------- Load dropdown data ---------------- */
// // // // //   useEffect(() => {
// // // // //     axiosInstance.get("/contact").then((res) =>
// // // // //       setVendors(res.data.filter((c) => c.contactType === "Vendor"))
// // // // //     );
// // // // //     axiosInstance.get("/tender").then((res) => setTenders(res.data));
// // // // //     axiosInstance.get("/item").then((res) => setItems(res.data));
// // // // //   }, []);

// // // // //   /* ---------------- Search Debits ---------------- */
// // // // //   const fetchDebits = async () => {
// // // // //     if (!vendorId && !tenderId && !itemId) return;

// // // // //     const params = new URLSearchParams();
// // // // //     if (vendorId) params.append("vendorId", vendorId);
// // // // //     if (tenderId) params.append("tenderId", tenderId);
// // // // //     if (itemId) params.append("itemId", itemId);

// // // // //     const res = await axiosInstance.get(
// // // // //       `/transaction/debit?${params.toString()}`
// // // // //     );

// // // // //     setDebits(res.data);
// // // // //     setSelected({});
// // // // //   };

// // // // //   /* ---------------- Selection Logic ---------------- */
// // // // //   const toggleSelect = (tx) => {
// // // // //     const outstanding = tx.grandTotal - tx.paidAmount;

// // // // //     setSelected((prev) => {
// // // // //       if (prev[tx._id]) {
// // // // //         const copy = { ...prev };
// // // // //         delete copy[tx._id];
// // // // //         return copy;
// // // // //       }

// // // // //       return {
// // // // //         ...prev,
// // // // //         [tx._id]: {
// // // // //           ...tx,
// // // // //           payNow: outstanding,
// // // // //         },
// // // // //       };
// // // // //     });
// // // // //   };

// // // // //   const updatePayNow = (id, value) => {
// // // // //     setSelected((prev) => ({
// // // // //       ...prev,
// // // // //       [id]: {
// // // // //         ...prev[id],
// // // // //         payNow: Math.min(
// // // // //           Number(value),
// // // // //           prev[id].grandTotal - prev[id].paidAmount
// // // // //         ),
// // // // //       },
// // // // //     }));
// // // // //   };

// // // // //   /* ---------------- Proceed ---------------- */
// // // // //   const proceed = () => {
// // // // //     navigate("/transactions/credit/pay", {
// // // // //       state: {
// // // // //         selected: Object.values(selected),
// // // // //         filters: { vendorId, tenderId, itemId },
// // // // //       },
// // // // //     });
// // // // //   };

// // // // //   const totalPaying = Object.values(selected).reduce(
// // // // //     (sum, t) => sum + t.payNow,
// // // // //     0
// // // // //   );

// // // // //   /* ---------------- UI ---------------- */
// // // // //   return (
// // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // //       <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">

// // // // //         {/* Header */}
// // // // //         <div className="flex justify-between items-center">
// // // // //           <h1 className="text-2xl font-semibold">Make Payment</h1>
// // // // //           <button
// // // // //             onClick={() => navigate("/transactions/credit/list")}
// // // // //             className="text-blue-600 hover:underline"
// // // // //           >
// // // // //             ← Back to Payments
// // // // //           </button>
// // // // //         </div>

// // // // //         {/* Filters */}
// // // // //         <div className="grid md:grid-cols-4 gap-5">
// // // // //           <select
// // // // //             className="border-2 rounded-lg p-2"
// // // // //             value={vendorId}
// // // // //             onChange={(e) => setVendorId(e.target.value)}
// // // // //           >
// // // // //             <option value="">Vendor</option>
// // // // //             {vendors.map((v) => (
// // // // //               <option key={v._id} value={v._id}>
// // // // //                 {v.name}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <select
// // // // //             className="border-2 rounded-lg p-2"
// // // // //             value={tenderId}
// // // // //             onChange={(e) => setTenderId(e.target.value)}
// // // // //           >
// // // // //             <option value="">Tender</option>
// // // // //             {tenders.map((t) => (
// // // // //               <option key={t._id} value={t._id}>
// // // // //                 {t.workName}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <select
// // // // //             className="border-2 rounded-lg p-2"
// // // // //             value={itemId}
// // // // //             onChange={(e) => setItemId(e.target.value)}
// // // // //           >
// // // // //             <option value="">Item</option>
// // // // //             {items.map((i) => (
// // // // //               <option key={i._id} value={i._id}>
// // // // //                 {i.itemName}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <button
// // // // //             onClick={fetchDebits}
// // // // //             disabled={!vendorId && !tenderId && !itemId}
// // // // //             className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50"
// // // // //           >
// // // // //             Search
// // // // //           </button>
// // // // //         </div>

// // // // //         {/* Debit Table */}
// // // // //         {debits.length > 0 && (
// // // // //           <table className="w-full mt-6">
// // // // //             <thead className="bg-gray-50">
// // // // //               <tr>
// // // // //                 <th></th>
// // // // //                 <th>Item</th>
// // // // //                 <th>Total</th>
// // // // //                 <th>Paid</th>
// // // // //                 <th>Balance</th>
// // // // //                 <th>Pay Now</th>
// // // // //               </tr>
// // // // //             </thead>
// // // // //             <tbody>
// // // // //               {debits.map((tx) => {
// // // // //                 const outstanding = tx.grandTotal - tx.paidAmount;
// // // // //                 return (
// // // // //                   <tr key={tx._id} className="border-t">
// // // // //                     <td className="p-2 text-center">
// // // // //                       <input
// // // // //                         type="checkbox"
// // // // //                         checked={!!selected[tx._id]}
// // // // //                         onChange={() => toggleSelect(tx)}
// // // // //                       />
// // // // //                     </td>
// // // // //                     <td className="p-2">{tx.itemName}</td>
// // // // //                     <td className="p-2">₹ {tx.grandTotal}</td>
// // // // //                     <td className="p-2">₹ {tx.paidAmount}</td>
// // // // //                     <td className="p-2 font-semibold">₹ {outstanding}</td>
// // // // //                     <td className="p-2">
// // // // //                       {selected[tx._id] && (
// // // // //                         <input
// // // // //                           type="number"
// // // // //                           className="border rounded p-1 w-24"
// // // // //                           value={selected[tx._id].payNow}
// // // // //                           onChange={(e) =>
// // // // //                             updatePayNow(tx._id, e.target.value)
// // // // //                           }
// // // // //                         />
// // // // //                       )}
// // // // //                     </td>
// // // // //                   </tr>
// // // // //                 );
// // // // //               })}
// // // // //             </tbody>
// // // // //           </table>
// // // // //         )}

// // // // //         {/* Footer */}
// // // // //         <div className="flex justify-between items-center pt-4">
// // // // //           <p className="font-semibold">
// // // // //             Paying Now: ₹ {totalPaying.toFixed(2)}
// // // // //           </p>

// // // // //           <button
// // // // //             disabled={totalPaying <= 0}
// // // // //             onClick={proceed}
// // // // //             className="px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
// // // // //           >
// // // // //             Proceed to Payment
// // // // //           </button>
// // // // //         </div>
// // // // //       </div>
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // export default CreditSelection;

// // // // import { useEffect, useState } from "react";
// // // // import { useNavigate } from "react-router-dom";
// // // // import axiosInstance from "../../apis/axiosInstance";

// // // // function CreditSelection() {
// // // //   const navigate = useNavigate();

// // // //   /* ---------------- Filters ---------------- */
// // // //   const [vendorId, setVendorId] = useState("");
// // // //   const [tenderId, setTenderId] = useState("");
// // // //   const [itemId, setItemId] = useState("");

// // // //   const [vendors, setVendors] = useState([]);
// // // //   const [tenders, setTenders] = useState([]);
// // // //   const [items, setItems] = useState([]);

// // // //   /* ---------------- Data ---------------- */
// // // //   const [debits, setDebits] = useState([]);
// // // //   const [selected, setSelected] = useState({});

// // // //   /* ---------------- Load dropdown data ---------------- */
// // // //   useEffect(() => {
// // // //     axiosInstance
// // // //       .get("/contact")
// // // //       .then((res) =>
// // // //         setVendors(res.data.filter((c) => c.contactType === "Vendor"))
// // // //       );
// // // //     axiosInstance.get("/tender").then((res) => setTenders(res.data));
// // // //     axiosInstance.get("/item").then((res) => setItems(res.data));
// // // //   }, []);

// // // //   /* ---------------- Clear results on filter change ---------------- */
// // // //   useEffect(() => {
// // // //     setDebits([]);
// // // //     setSelected({});
// // // //   }, [vendorId, tenderId, itemId]);

// // // //   /* ---------------- Search Debits ---------------- */
// // // //   const fetchDebits = async () => {
// // // //     const params = {};
// // // //     if (vendorId) params.vendorId = vendorId;
// // // //     if (tenderId) params.tenderId = tenderId;
// // // //     if (itemId) params.itemId = itemId;

// // // //     if (!Object.keys(params).length) return;

// // // //     const res = await axiosInstance.get("/transaction/debit", { params });

// // // //     setDebits(res.data);
// // // //     setSelected({});
// // // //   };

// // // //   /* ---------------- Selection Logic ---------------- */
// // // //   const toggleSelect = (tx) => {
// // // //     const outstanding = tx.grandTotal - tx.paidAmount;

// // // //     setSelected((prev) => {
// // // //       if (prev[tx._id]) {
// // // //         const copy = { ...prev };
// // // //         delete copy[tx._id];
// // // //         return copy;
// // // //       }

// // // //       return {
// // // //         ...prev,
// // // //         [tx._id]: { ...tx, payNow: outstanding },
// // // //       };
// // // //     });
// // // //   };

// // // //   const updatePayNow = (id, value) => {
// // // //     setSelected((prev) => ({
// // // //       ...prev,
// // // //       [id]: {
// // // //         ...prev[id],
// // // //         payNow: Math.min(
// // // //           Number(value),
// // // //           prev[id].grandTotal - prev[id].paidAmount
// // // //         ),
// // // //       },
// // // //     }));
// // // //   };

// // // //   /* ---------------- Proceed ---------------- */
// // // //   const proceed = () => {
// // // //     navigate("/transactions/credit/pay", {
// // // //       state: {
// // // //         selected: Object.values(selected),
// // // //         filters: { vendorId, tenderId, itemId },
// // // //       },
// // // //     });
// // // //   };

// // // //   const totalPaying = Object.values(selected).reduce(
// // // //     (sum, t) => sum + t.payNow,
// // // //     0
// // // //   );

// // // //   /* ---------------- UI ---------------- */
// // // //   return (
// // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // //       <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
// // // //         {/* Header */}
// // // //         <div className="flex justify-between items-center">
// // // //           <h1 className="text-2xl font-semibold">Make Payment</h1>
// // // //           <button
// // // //             onClick={() => navigate("/transactions/credit/list")}
// // // //             className="text-blue-600 hover:underline"
// // // //           >
// // // //             ← Back to Payments
// // // //           </button>
// // // //         </div>

// // // //         {/* Filters */}
// // // //         <div className="grid md:grid-cols-4 gap-5">
// // // //           <select
// // // //             className="border-2 rounded-lg p-2"
// // // //             value={vendorId}
// // // //             onChange={(e) => setVendorId(e.target.value)}
// // // //           >
// // // //             <option value="">Vendor</option>
// // // //             {vendors.map((v) => (
// // // //               <option key={v._id} value={v._id}>
// // // //                 {v.name}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <select
// // // //             className="border-2 rounded-lg p-2"
// // // //             value={tenderId}
// // // //             onChange={(e) => setTenderId(e.target.value)}
// // // //           >
// // // //             <option value="">Tender</option>
// // // //             {tenders.map((t) => (
// // // //               <option key={t._id} value={t._id}>
// // // //                 {t.workName}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <select
// // // //             className="border-2 rounded-lg p-2"
// // // //             value={itemId}
// // // //             onChange={(e) => setItemId(e.target.value)}
// // // //           >
// // // //             <option value="">Item</option>
// // // //             {items.map((i) => (
// // // //               <option key={i._id} value={i._id}>
// // // //                 {i.itemName}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <button
// // // //             onClick={fetchDebits}
// // // //             disabled={!vendorId && !tenderId && !itemId}
// // // //             className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50"
// // // //           >
// // // //             Search
// // // //           </button>
// // // //         </div>

// // // //         {/* Debit Table */}
// // // //         {debits.length > 0 && (
// // // //           <table className="w-full mt-6">
// // // //             <thead className="bg-gray-50">
// // // //               <tr>
// // // //                 <th></th>
// // // //                 <th>Item</th>
// // // //                 <th>Total</th>
// // // //                 <th>Paid</th>
// // // //                 <th>Balance</th>
// // // //                 <th>Pay Now</th>
// // // //               </tr>
// // // //             </thead>
// // // //             <tbody>
// // // //               {debits.map((tx) => {
// // // //                 const outstanding = tx.grandTotal - tx.paidAmount;
// // // //                 return (
// // // //                   <tr key={tx._id} className="border-t">
// // // //                     <td className="p-2 text-center">
// // // //                       <input
// // // //                         type="checkbox"
// // // //                         checked={!!selected[tx._id]}
// // // //                         onChange={() => toggleSelect(tx)}
// // // //                       />
// // // //                     </td>
// // // //                     <td className="p-2">{tx.itemName}</td>
// // // //                     <td className="p-2">₹ {tx.grandTotal}</td>
// // // //                     <td className="p-2">₹ {tx.paidAmount}</td>
// // // //                     <td className="p-2 font-semibold">₹ {outstanding}</td>
// // // //                     <td className="p-2 text-xs text-red-500">{tx.itemId}</td>

// // // //                     <td className="p-2">
// // // //                       {selected[tx._id] && (
// // // //                         <input
// // // //                           type="number"
// // // //                           className="border rounded p-1 w-24"
// // // //                           value={selected[tx._id].payNow}
// // // //                           onChange={(e) => updatePayNow(tx._id, e.target.value)}
// // // //                         />
// // // //                       )}
// // // //                     </td>
// // // //                   </tr>
// // // //                 );
// // // //               })}
// // // //             </tbody>
// // // //           </table>
// // // //         )}

// // // //         {/* Footer */}
// // // //         <div className="flex justify-between items-center pt-4">
// // // //           <p className="font-semibold">
// // // //             Paying Now: ₹ {totalPaying.toFixed(2)}
// // // //           </p>
// // // //           <button
// // // //             disabled={totalPaying <= 0}
// // // //             onClick={proceed}
// // // //             className="px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
// // // //           >
// // // //             Proceed to Payment
// // // //           </button>
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default CreditSelection;

// // //   import { useEffect, useState } from "react";
// // //   import { useNavigate } from "react-router-dom";
// // //   import axiosInstance from "../../apis/axiosInstance";

// // //   function CreditSelection() {
// // //     const navigate = useNavigate();

// // //     /* ---------------- Filters ---------------- */
// // //     const [vendorId, setVendorId] = useState("");
// // //     const [tenderId, setTenderId] = useState("");
// // //     const [itemId, setItemId] = useState("");

// // //     const [vendors, setVendors] = useState([]);
// // //     const [tenders, setTenders] = useState([]);
// // //     const [items, setItems] = useState([]);

// // //     /* ---------------- Data ---------------- */
// // //     const [debits, setDebits] = useState([]);
// // //     const [selected, setSelected] = useState({});
// // //     const [loading, setLoading] = useState(false);

// // //     /* ---------------- Load dropdown data ---------------- */
// // //     useEffect(() => {
// // //       axiosInstance
// // //         .get("/contact")
// // //         .then((res) =>
// // //           setVendors(res.data.filter((c) => c.contactType === "Vendor"))
// // //         );

// // //       axiosInstance.get("/tender").then((res) => setTenders(res.data));
// // //       axiosInstance.get("/item").then((res) => setItems(res.data));
// // //     }, []);

// // //     /* ---------------- Reset results on filter change ---------------- */
// // //     useEffect(() => {
// // //       setDebits([]);
// // //       setSelected({});
// // //     }, [vendorId, tenderId, itemId]);

// // //     /* ---------------- Search Debits ---------------- */
// // //     const fetchDebits = async () => {
// // //       if (!vendorId && !tenderId && !itemId) {
// // //         alert("Select at least one filter");
// // //         return;
// // //       }

// // //       try {
// // //         setLoading(true);

// // //         const params = {};
// // //         if (vendorId) params.vendorId = vendorId;
// // //         if (tenderId) params.tenderId = tenderId;
// // //         if (itemId) params.itemId = itemId;

// // //         const res = await axiosInstance.get("/transaction/debit/open", { params });
// // //         setDebits(res.data);
// // //         setSelected({});
// // //       } catch (err) {
// // //         alert("Failed to fetch debit transactions");
// // //       } finally {
// // //         setLoading(false);
// // //       }
// // //     };

// // //     /* ---------------- Selection Logic ---------------- */
// // //     const toggleSelect = (tx) => {
// // //       const paid = tx.paidAmount || 0;
// // //       const balance = tx.grandTotal - paid;

// // //       if (balance <= 0) return;

// // //       setSelected((prev) => {
// // //         if (prev[tx._id]) {
// // //           const copy = { ...prev };
// // //           delete copy[tx._id];
// // //           return copy;
// // //         }

// // //         return {
// // //           ...prev,
// // //           [tx._id]: { ...tx, payNow: balance },
// // //         };
// // //       });
// // //     };

// // //     const updatePayNow = (id, value) => {
// // //       setSelected((prev) => {
// // //         const tx = prev[id];
// // //         const paid = tx.paidAmount || 0;
// // //         const max = tx.grandTotal - paid;

// // //         return {
// // //           ...prev,
// // //           [id]: {
// // //             ...tx,
// // //             payNow: Math.min(Number(value), max),
// // //           },
// // //         };
// // //       });
// // //     };

// // //     /* ---------------- Proceed ---------------- */
// // //     const proceed = () => {
// // //       navigate("/transactions/credit/pay", {
// // //         state: {
// // //           selected: Object.values(selected),
// // //           filters: { vendorId, tenderId, itemId },
// // //         },
// // //       });
// // //     };

// // //     const totalPaying = Object.values(selected).reduce(
// // //       (sum, t) => sum + (t.payNow || 0),
// // //       0
// // //     );

// // //     /* ---------------- UI ---------------- */
// // //     return (
// // //       <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// // //         <div className="bg-white w-full max-w-7xl rounded-2xl shadow-xl p-6 space-y-6">
// // //           {/* Header */}
// // //           <div className="flex justify-between items-center border-b pb-4">
// // //             <div>
// // //               <h1 className="text-2xl font-semibold text-gray-800">
// // //                 Select Debit Transactions
// // //               </h1>
// // //               <p className="text-sm text-gray-500">
// // //                 Choose any filter to fetch pending debits
// // //               </p>
// // //             </div>
// // //             <button
// // //               onClick={() => navigate("/transactions/credit/list")}
// // //               className="text-blue-600 hover:underline"
// // //             >
// // //               ← Back
// // //             </button>
// // //           </div>

// // //           {/* Filters */}
// // //           <div className="grid md:grid-cols-4 gap-4">
// // //             <select
// // //               className="border-2 rounded-lg p-2"
// // //               value={vendorId}
// // //               onChange={(e) => setVendorId(e.target.value)}
// // //             >
// // //               <option value="">Vendor (optional)</option>
// // //               {vendors.map((v) => (
// // //                 <option key={v._id} value={v._id}>
// // //                   {v.name}
// // //                 </option>
// // //               ))}
// // //             </select>

// // //             <select
// // //               className="border-2 rounded-lg p-2"
// // //               value={tenderId}
// // //               onChange={(e) => setTenderId(e.target.value)}
// // //             >
// // //               <option value="">Tender (optional)</option>
// // //               {tenders.map((t) => (
// // //                 <option key={t._id} value={t._id}>
// // //                   {t.workName}
// // //                 </option>
// // //               ))}
// // //             </select>

// // //             <select
// // //               className="border-2 rounded-lg p-2"
// // //               value={itemId}
// // //               onChange={(e) => setItemId(e.target.value)}
// // //             >
// // //               <option value="">Item (optional)</option>
// // //               {items.map((i) => (
// // //                 <option key={i._id} value={i._id}>
// // //                   {i.itemName}
// // //                 </option>
// // //               ))}
// // //             </select>

// // //             <button
// // //               onClick={fetchDebits}
// // //               disabled={loading || (!vendorId && !tenderId && !itemId)}
// // //               className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50"
// // //             >
// // //               {loading ? "Searching..." : "Search"}
// // //             </button>
// // //           </div>

// // //           {/* Debit Table */}
// // //           {debits.length > 0 && (
// // //             <div className="overflow-x-auto">
// // //               <table className="min-w-full border border-gray-200 rounded-lg">
// // //                 <thead className="bg-gray-50">
// // //                   <tr>
// // //                     <th></th>
// // //                     <th>Item</th>
// // //                     <th>Total</th>
// // //                     <th>Paid</th>
// // //                     <th>Balance</th>
// // //                     <th>Pay Now</th>
// // //                   </tr>
// // //                 </thead>
// // //                 <tbody className="divide-y">
// // //                   {debits.map((tx) => {
// // //                     const paid = tx.paidAmount || 0;
// // //                     const balance = tx.grandTotal - paid;

// // //                     return (
// // //                       <tr key={tx._id}>
// // //                         <td className="text-center">
// // //                           <input
// // //                             type="checkbox"
// // //                             checked={!!selected[tx._id]}
// // //                             disabled={balance <= 0}
// // //                             onChange={() => toggleSelect(tx)}
// // //                           />
// // //                         </td>
// // //                         <td>{tx.itemName || "-"}</td>
// // //                         <td>₹{tx.grandTotal}</td>
// // //                         <td>₹{paid}</td>
// // //                         <td className="font-semibold">₹{balance}</td>
// // //                         <td>
// // //                           {selected[tx._id] && (
// // //                             <input
// // //                               type="number"
// // //                               className="border rounded p-1 w-24"
// // //                               value={selected[tx._id].payNow}
// // //                               onChange={(e) =>
// // //                                 updatePayNow(tx._id, e.target.value)
// // //                               }
// // //                             />
// // //                           )}
// // //                         </td>
// // //                       </tr>
// // //                     );
// // //                   })}
// // //                 </tbody>
// // //               </table>
// // //             </div>
// // //           )}

// // //           {/* Footer */}
// // //           <div className="flex justify-between items-center pt-4">
// // //             <p className="font-semibold">
// // //               Paying Now: ₹ {totalPaying.toFixed(2)}
// // //             </p>
// // //             <button
// // //               disabled={totalPaying <= 0}
// // //               onClick={proceed}
// // //               className="px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
// // //             >
// // //               Proceed to Payment
// // //             </button>
// // //           </div>
// // //         </div>
// // //       </div>
// // //     );
// // //   }

// // //   export default CreditSelection;

// // import { useEffect, useState } from "react";
// // import { useNavigate } from "react-router-dom";
// // import axiosInstance from "../../apis/axiosInstance";

// // function CreditSelection() {
// //   const navigate = useNavigate();

// //   /* ---------------- Filters ---------------- */
// //   const [vendorId, setVendorId] = useState("");
// //   const [tenderId, setTenderId] = useState("");
// //   const [itemId, setItemId] = useState("");

// //   const [vendors, setVendors] = useState([]);
// //   const [tenders, setTenders] = useState([]);
// //   const [items, setItems] = useState([]);

// //   /* ---------------- Data ---------------- */
// //   const [debits, setDebits] = useState([]);
// //   const [selected, setSelected] = useState({});
// //   const [loading, setLoading] = useState(false);

// //   /* ---------------- Load dropdown data ---------------- */
// //   useEffect(() => {
// //     axiosInstance
// //       .get("/contact")
// //       .then((res) =>
// //         setVendors(res.data.filter((c) => c.contactType === "Vendor"))
// //       );

// //     axiosInstance.get("/tender").then((res) => setTenders(res.data));
// //     axiosInstance.get("/item").then((res) => setItems(res.data));
// //   }, []);

// //   /* ---------------- Reset results on filter change ---------------- */
// //   useEffect(() => {
// //     setDebits([]);
// //     setSelected({});
// //   }, [vendorId, tenderId, itemId]);

// //   /* ---------------- Search Debits ---------------- */
// //   const fetchDebits = async () => {
// //     if (!vendorId && !tenderId && !itemId) {
// //       alert("Select at least one filter");
// //       return;
// //     }

// //     try {
// //       setLoading(true);

// //       const params = {};
// //       if (vendorId) params.vendorId = vendorId;
// //       if (tenderId) params.tenderId = tenderId;
// //       if (itemId) params.itemId = itemId;

// //       const res = await axiosInstance.get("/transaction/debit/open", {
// //         params,
// //       });

// //       setDebits(res.data);
// //       setSelected({});
// //     } catch (err) {
// //       alert("Failed to fetch debit transactions",err);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   /* ---------------- Selection Logic ---------------- */
// //   const toggleSelect = (tx) => {
// //     const paid = tx.paidAmount || 0;
// //     const balance = tx.grandTotal - paid;

// //     if (balance <= 0) return;

// //     setSelected((prev) => {
// //       if (prev[tx._id]) {
// //         const copy = { ...prev };
// //         delete copy[tx._id];
// //         return copy;
// //       }

// //       return {
// //         ...prev,
// //         [tx._id]: { ...tx, payNow: balance },
// //       };
// //     });
// //   };

// //   const updatePayNow = (id, value) => {
// //     setSelected((prev) => {
// //       const tx = prev[id];
// //       const paid = tx.paidAmount || 0;
// //       const max = tx.grandTotal - paid;

// //       return {
// //         ...prev,
// //         [id]: {
// //           ...tx,
// //           payNow: Math.min(Number(value), max),
// //         },
// //       };
// //     });
// //   };

// //   /* ---------------- Proceed ---------------- */
// //   const proceed = () => {
// //     navigate("/transactions/credit/pay", {
// //       state: {
// //         selected: Object.values(selected),
// //         filters: { vendorId, tenderId, itemId },
// //       },
// //     });
// //   };

// //   const totalPaying = Object.values(selected).reduce(
// //     (sum, t) => sum + (t.payNow || 0),
// //     0
// //   );

// //   const totalOutstanding = debits.reduce(
// //     (sum, d) => sum + (d.grandTotal - (d.paidAmount || 0)),
// //     0
// //   );

// //   /* ---------------- UI ---------------- */
// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// //       <div className="bg-white w-full max-w-7xl rounded-2xl shadow-xl p-6 space-y-6">

// //         {/* Header */}
// //         <div className="flex justify-between items-center border-b pb-4">
// //           <div>
// //             <h1 className="text-2xl font-semibold text-gray-800">
// //               Select Debit Transactions
// //             </h1>
// //             <p className="text-sm text-gray-500">
// //               Filter and settle pending debit payments
// //             </p>
// //           </div>
// //           <button
// //             onClick={() => navigate("/transactions/credit/list")}
// //             className="text-blue-600 hover:underline"
// //           >
// //             ← Back
// //           </button>
// //         </div>

// //         {/* Filters */}
// //         <div className="bg-gray-50 border rounded-xl p-4">
// //           <h3 className="font-semibold text-gray-700 mb-3">
// //             Filter Pending Debits
// //           </h3>

// //           <div className="grid md:grid-cols-4 gap-4">
// //             <select
// //               className="border rounded-lg p-2"
// //               value={vendorId}
// //               onChange={(e) => setVendorId(e.target.value)}
// //             >
// //               <option value="">Vendor (optional)</option>
// //               {vendors.map((v) => (
// //                 <option key={v._id} value={v._id}>
// //                   {v.name}
// //                 </option>
// //               ))}
// //             </select>

// //             <select
// //               className="border rounded-lg p-2"
// //               value={tenderId}
// //               onChange={(e) => setTenderId(e.target.value)}
// //             >
// //               <option value="">Tender (optional)</option>
// //               {tenders.map((t) => (
// //                 <option key={t._id} value={t._id}>
// //                   {t.workName}
// //                 </option>
// //               ))}
// //             </select>

// //             <select
// //               className="border rounded-lg p-2"
// //               value={itemId}
// //               onChange={(e) => setItemId(e.target.value)}
// //             >
// //               <option value="">Item (optional)</option>
// //               {items.map((i) => (
// //                 <option key={i._id} value={i._id}>
// //                   {i.itemName}
// //                 </option>
// //               ))}
// //             </select>

// //             <button
// //               onClick={fetchDebits}
// //               disabled={loading || (!vendorId && !tenderId && !itemId)}
// //               className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50"
// //             >
// //               {loading ? "Searching..." : "Search"}
// //             </button>
// //           </div>
// //         </div>

// //         {/* Summary Cards */}
// //         {debits.length > 0 && (
// //           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
// //             <SummaryCard title="Transactions" value={debits.length} color="blue" />
// //             <SummaryCard
// //               title="Selected"
// //               value={Object.keys(selected).length}
// //               color="green"
// //             />
// //             <SummaryCard
// //               title="Outstanding"
// //               value={`₹${totalOutstanding}`}
// //               color="red"
// //             />
// //             <SummaryCard
// //               title="Paying Now"
// //               value={`₹${totalPaying.toFixed(2)}`}
// //               color="purple"
// //             />
// //           </div>
// //         )}

// //         {/* Table */}
// //         {loading && (
// //           <div className="text-center py-10 text-gray-500">
// //             Fetching debit transactions...
// //           </div>
// //         )}

// //         {!loading && debits.length === 0 && (
// //           <div className="text-center py-10 text-gray-400">
// //             No pending debit transactions found
// //           </div>
// //         )}

// //         {debits.length > 0 && (
// //           <div className="overflow-x-auto">
// //             <table className="min-w-full border rounded-xl overflow-hidden">
// //               <thead className="bg-gray-100 text-sm">
// //                 <tr>
// //                   <th></th>
// //                   <th className="p-3 text-left">Item</th>
// //                   <th className="p-3">Vendor</th>
// //                   <th className="p-3">Tender</th>
// //                   <th className="p-3 text-right">Total</th>
// //                   <th className="p-3 text-right">Paid</th>
// //                   <th className="p-3 text-right">Balance</th>
// //                   <th className="p-3 text-center">Status</th>
// //                   <th className="p-3 text-center">Pay Now</th>
// //                 </tr>
// //               </thead>

// //               <tbody className="divide-y text-sm">
// //                 {debits.map((tx, idx) => {
// //                   const paid = tx.paidAmount || 0;
// //                   const balance = tx.grandTotal - paid;
// //                   const status =
// //                     balance === 0
// //                       ? "PAID"
// //                       : paid > 0
// //                       ? "PARTIAL"
// //                       : "PENDING";

// //                   return (
// //                     <tr
// //                       key={tx._id}
// //                       className={`hover:bg-blue-50 ${
// //                         idx % 2 === 0 ? "bg-white" : "bg-gray-50"
// //                       }`}
// //                     >
// //                       <td className="text-center">
// //                         <input
// //                           type="checkbox"
// //                           checked={!!selected[tx._id]}
// //                           disabled={balance <= 0}
// //                           onChange={() => toggleSelect(tx)}
// //                           className="accent-blue-600"
// //                         />
// //                       </td>

// //                       <td className="p-3 font-medium">
// //                         {tx.itemName || "-"}
// //                         <p className="text-xs text-gray-500">
// //                           #{tx.invoiceNumber || "N/A"}
// //                         </p>
// //                       </td>

// //                       <td className="p-3">{tx.vendorName || "-"}</td>
// //                       <td className="p-3">{tx.tenderName || "-"}</td>

// //                       <td className="p-3 text-right">₹{tx.grandTotal}</td>
// //                       <td className="p-3 text-right text-green-600">₹{paid}</td>
// //                       <td className="p-3 text-right font-semibold text-red-600">
// //                         ₹{balance}
// //                       </td>

// //                       <td className="p-3 text-center">
// //                         <StatusPill status={status} />
// //                       </td>

// //                       <td className="p-3 text-center">
// //                         {selected[tx._id] && (
// //                           <input
// //                             type="number"
// //                             className="border rounded-md px-2 py-1 w-24"
// //                             value={selected[tx._id].payNow}
// //                             onChange={(e) =>
// //                               updatePayNow(tx._id, e.target.value)
// //                             }
// //                           />
// //                         )}
// //                       </td>
// //                     </tr>
// //                   );
// //                 })}
// //               </tbody>
// //             </table>
// //           </div>
// //         )}

// //         {/* Footer */}
// //         <div className="flex justify-between items-center pt-4 border-t">
// //           <p className="text-lg font-semibold">
// //             Total Paying Now:{" "}
// //             <span className="text-blue-600">
// //               ₹{totalPaying.toFixed(2)}
// //             </span>
// //           </p>

// //           <button
// //             disabled={totalPaying <= 0}
// //             onClick={proceed}
// //             className="px-8 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-50"
// //           >
// //             Proceed to Payment →
// //           </button>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // }

// // /* ---------------- Small UI Components ---------------- */

// // const SummaryCard = ({ title, value, color }) => (
// //   <div className={`bg-${color}-50 border border-${color}-200 rounded-xl p-4`}>
// //     <p className={`text-sm text-${color}-600`}>{title}</p>
// //     <p className="text-2xl font-bold">{value}</p>
// //   </div>
// // );

// // const StatusPill = ({ status }) => {
// //   const styles = {
// //     PAID: "bg-green-100 text-green-700",
// //     PARTIAL: "bg-yellow-100 text-yellow-700",
// //     PENDING: "bg-red-100 text-red-700",
// //   };

// //   return (
// //     <span
// //       className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status]}`}
// //     >
// //       {status}
// //     </span>
// //   );
// // };

// // export default CreditSelection;

// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";

// function CreditSelection() {
//   const navigate = useNavigate();

//   /* ---------------- Filters ---------------- */
//   const [vendorId, setVendorId] = useState("");
//   const [tenderId, setTenderId] = useState("");
//   const [itemId, setItemId] = useState("");

//   const [vendors, setVendors] = useState([]);
//   const [tenders, setTenders] = useState([]);
//   const [items, setItems] = useState([]);

//   /* ---------------- Data ---------------- */
//   const [debits, setDebits] = useState([]);
//   const [selected, setSelected] = useState({});
//   const [loading, setLoading] = useState(false);

//   /* ---------------- Load dropdown data ---------------- */
//   useEffect(() => {
//     axiosInstance
//       .get("/contact")
//       .then(res =>
//         setVendors(res.data.filter(c => c.contactType === "Vendor"))
//       );

//     axiosInstance.get("/tender").then(res => setTenders(res.data));
//     axiosInstance.get("/item").then(res => setItems(res.data));
//   }, []);

//   /* ---------------- Reset results on filter change ---------------- */
//   useEffect(() => {
//     setDebits([]);
//     setSelected({});
//   }, [vendorId, tenderId, itemId]);

//   /* ---------------- Fetch Debits ---------------- */
//   const fetchDebits = async () => {
//     if (!vendorId && !tenderId && !itemId) {
//       alert("Please apply at least one filter");
//       return;
//     }

//     try {
//       setLoading(true);

//       const params = {};
//       if (vendorId) params.vendorId = vendorId;
//       if (tenderId) params.tenderId = tenderId;
//       if (itemId) params.itemId = itemId;

//       const res = await axiosInstance.get(
//         "/transaction/debit/open",
//         { params }
//       );

//       setDebits(res.data);
//       setSelected({});
//     } catch (err) {
//       alert("Unable to load debit transactions");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ---------------- Selection Logic ---------------- */
//   const toggleSelect = (tx) => {
//     const paid = tx.paidAmount || 0;
//     const balance = Math.max(tx.grandTotal - paid, 0);
//     if (balance <= 0) return;

//     setSelected(prev => {
//       if (prev[tx._id]) {
//         const copy = { ...prev };
//         delete copy[tx._id];
//         return copy;
//       }
//       return {
//         ...prev,
//         [tx._id]: { ...tx, payNow: balance },
//       };
//     });
//   };

//   const updatePayNow = (id, value) => {
//     setSelected(prev => {
//       const tx = prev[id];
//       const max = tx.grandTotal - (tx.paidAmount || 0);

//       return {
//         ...prev,
//         [id]: {
//           ...tx,
//           payNow: Math.min(Number(value), max),
//         },
//       };
//     });
//   };

//   /* ---------------- Totals ---------------- */
//   const totalPaying = Object.values(selected)
//     .reduce((sum, t) => sum + (t.payNow || 0), 0);

//   const totalOutstanding = debits
//     .reduce((sum, d) => sum + (d.grandTotal - (d.paidAmount || 0)), 0);

//   /* ---------------- Proceed ---------------- */
//   const proceed = () => {
//     navigate("/transactions/credit/pay", {
//       state: {
//         selected: Object.values(selected),
//         filters: { vendorId, tenderId, itemId },
//       },
//     });
//   };

//   /* ---------------- UI ---------------- */
//   return (
//     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
//       <div className="bg-white w-full max-w-7xl rounded-2xl shadow-xl p-6 space-y-6">

//         {/* Header */}
//         <div className="flex justify-between items-center border-b pb-4">
//           <div>
//             <h1 className="text-2xl font-semibold text-gray-800">
//               Settle Debit Transactions
//             </h1>
//             <p className="text-sm text-gray-500">
//               Review outstanding debits and record payments
//             </p>
//           </div>
//           <button
//             onClick={() => navigate("/transactions/credit/list")}
//             className="text-blue-600 hover:underline"
//           >
//             ← Back
//           </button>
//         </div>

//         {/* Filters */}
//         <div className="bg-gray-50 border rounded-xl p-4">
//           <h3 className="font-semibold text-gray-700 mb-3">
//             Filter Transactions
//           </h3>

//           <div className="grid md:grid-cols-4 gap-4">
//             <select className="border rounded-lg p-2"
//               value={vendorId}
//               onChange={e => setVendorId(e.target.value)}>
//               <option value="">Filter by Vendor</option>
//               {vendors.map(v => (
//                 <option key={v._id} value={v._id}>{v.name}</option>
//               ))}
//             </select>

//             <select className="border rounded-lg p-2"
//               value={tenderId}
//               onChange={e => setTenderId(e.target.value)}>
//               <option value="">Filter by Project / Tender</option>
//               {tenders.map(t => (
//                 <option key={t._id} value={t._id}>{t.workName}</option>
//               ))}
//             </select>

//             <select className="border rounded-lg p-2"
//               value={itemId}
//               onChange={e => setItemId(e.target.value)}>
//               <option value="">Filter by Item</option>
//               {items.map(i => (
//                 <option key={i._id} value={i._id}>{i.itemName}</option>
//               ))}
//             </select>

//             <button
//               onClick={fetchDebits}
//               disabled={loading}
//               className="bg-blue-600 text-white rounded-lg px-4 disabled:opacity-50">
//               {loading ? "Loading..." : "Search"}
//             </button>
//           </div>
//         </div>

//         {/* Summary */}
//         {debits.length > 0 && (
//           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//             <SummaryCard title="Debits" value={debits.length} color="blue" />
//             <SummaryCard title="Selected" value={Object.keys(selected).length} color="green" />
//             <SummaryCard title="Outstanding" value={`₹${totalOutstanding}`} color="red" />
//             <SummaryCard title="Paying Now" value={`₹${totalPaying.toFixed(2)}`} color="purple" />
//           </div>
//         )}

//         {/* Table */}
//         {loading && (
//           <div className="text-center py-10 text-gray-500">
//             Loading debit transactions…
//           </div>
//         )}

//         {!loading && debits.length === 0 && (
//           <div className="text-center py-10 text-gray-400">
//             No outstanding debit transactions match your filters.
//           </div>
//         )}

//         {debits.length > 0 && (
//           <div className="overflow-x-auto">
//             <table className="min-w-full border rounded-xl overflow-hidden text-sm">
//               <thead className="bg-gray-100">
//                 <tr>
//                   <th></th>
//                   <th className="p-3 text-left">Item</th>
//                   <th className="p-3">Vendor</th>
//                   <th className="p-3">Tender</th>
//                   <th className="p-3 text-right">Total</th>
//                   <th className="p-3 text-right">Paid</th>
//                   <th className="p-3 text-right">Balance</th>
//                   <th className="p-3 text-center">Status</th>
//                   <th className="p-3 text-center">Pay Now</th>
//                 </tr>
//               </thead>

//               <tbody className="divide-y">
//                 {debits.map((tx, idx) => {
//                   const paid = tx.paidAmount || 0;
//                   const balance = Math.max(tx.grandTotal - paid, 0);

//                   return (
//                     <tr key={tx._id}
//                       className={`hover:bg-blue-50 ${idx % 2 ? "bg-gray-50" : "bg-white"}`}>

//                       <td className="text-center">
//                         <input
//                           type="checkbox"
//                           checked={!!selected[tx._id]}
//                           disabled={balance <= 0}
//                           onChange={() => toggleSelect(tx)}
//                           className="accent-blue-600"
//                         />
//                       </td>

//                       <td className="p-3 font-medium">
//                         {tx.itemName || tx.itemId?.itemName || "Unnamed Item"}
//                         <p className="text-xs text-gray-500">
//                           Qty: {tx.quantity} {tx.unit || ""}
//                         </p>
//                       </td>

//                       <td className="p-3">
//                         {tx.vendorId?.name || "Vendor not available"}
//                       </td>

//                       <td className="p-3">
//                         {tx.tenderId?.workName || "General Expense"}
//                       </td>

//                       <td className="p-3 text-right">₹{tx.grandTotal}</td>
//                       <td className="p-3 text-right text-green-600">₹{paid}</td>
//                       <td className="p-3 text-right font-semibold text-red-600">
//                         ₹{balance}
//                       </td>

//                       <td className="p-3 text-center">
//                         <StatusPill status={tx.paymentStatus} />
//                       </td>

//                       <td className="p-3 text-center">
//                         {selected[tx._id] && (
//                           <input
//                             type="number"
//                             className="border rounded-md px-2 py-1 w-24"
//                             value={selected[tx._id].payNow}
//                             onChange={e => updatePayNow(tx._id, e.target.value)}
//                           />
//                         )}
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}

//         {/* Footer */}
//         <div className="flex justify-between items-center pt-4 border-t">
//           <p className="text-lg font-semibold">
//             Paying Now: <span className="text-blue-600">₹{totalPaying.toFixed(2)}</span>
//           </p>

//           <button
//             disabled={totalPaying <= 0}
//             onClick={proceed}
//             className="px-8 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-50">
//             Proceed to Payment →
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// /* ---------------- UI Helpers ---------------- */

// const SummaryCard = ({ title, value, color }) => (
//   <div className={`bg-${color}-50 border border-${color}-200 rounded-xl p-4`}>
//     <p className={`text-sm text-${color}-600`}>{title}</p>
//     <p className="text-2xl font-bold">{value}</p>
//   </div>
// );

// const StatusPill = ({ status }) => {
//   const map = {
//     UNPAID: "bg-red-100 text-red-700",
//     PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
//     PAID: "bg-green-100 text-green-700",
//   };

//   return (
//     <span className={`px-3 py-1 rounded-full text-xs font-semibold ${map[status]}`}>
//       {status.replace("_", " ")}
//     </span>
//   );
// };

// export default CreditSelection;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function CreditSelection() {
  const navigate = useNavigate();

  /* ---------------- Vendor ---------------- */
  const [vendorId, setVendorId] = useState("");
  const [vendors, setVendors] = useState([]);

  /* ---------------- Data ---------------- */
  const [debits, setDebits] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- Payment ---------------- */
  const [payAmount, setPayAmount] = useState("");
  const [allocations, setAllocations] = useState([]);

  /* ---------------- Derived ---------------- */
  const outstandingAmount = debits.reduce(
    (sum, d) => sum + (d.grandTotal - (d.paidAmount || 0)),
    0
  );

  /* ---------------- Load Vendors ---------------- */
  useEffect(() => {
    axiosInstance
      .get("/contact")
      .then((res) =>
        setVendors(res.data.filter((c) => c.contactType === "Vendor"))
      );
  }, []);

  /* ---------------- Fetch Vendor Outstanding ---------------- */
  const fetchOutstanding = async () => {
    if (!vendorId) {
      alert("Please select a vendor");
      return;
    }

    try {
      setLoading(true);
      setDebits([]);
      setAllocations([]);
      setPayAmount("");

      const res = await axiosInstance.get("/transaction/debit/open", {
        params: { vendorId },
      });

      setDebits(res.data);
    } catch {
      alert("Unable to fetch outstanding amount");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FIFO Allocation (Hidden) ---------------- */
  const applyPayment = () => {
    let remaining = Number(payAmount);
    if (remaining <= 0) {
      alert("Enter a valid payment amount");
      return;
    }

    if (outstandingAmount <= 0) {
      alert("No outstanding amount to settle");
      return;
    }

    if (remaining > outstandingAmount) {
      alert("Payment amount exceeds outstanding balance");
      return;
    }

    const result = [];

    for (const tx of debits) {
      if (remaining <= 0) break;

      const paid = tx.paidAmount || 0;
      const balance = tx.grandTotal - paid;

      if (balance <= 0) continue;

      const payNow = Math.min(balance, remaining);

      result.push({
        debitTransactionId: tx._id,
        paidAmount: payNow,
      });

      remaining -= payNow;
    }

    setAllocations(result);
  };

  /* ---------------- Proceed ---------------- */
  const proceedToPayment = () => {
    if (allocations.length === 0) {
      alert("Please apply a payment before proceeding");
      return;
    }

    const totalPaidAmount = allocations.reduce(
      (sum, a) => sum + a.paidAmount,
      0
    );

    navigate("/transactions/credit/pay", {
      state: {
        vendorId,
        totalPaidAmount,
        allocations,
      },
    });
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center border-b pb-4">
          <div>
            <h1 className="text-2xl font-semibold">Vendor Payment</h1>
            <p className="text-sm text-gray-500">
              Settle outstanding vendor dues
            </p>
          </div>
          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="text-blue-600 hover:underline"
          >
            ← Back
          </button>
        </div>

        {/* Vendor */}
        <div className="space-y-2">
          <label className="text-sm text-gray-600">Vendor</label>
          <select
            className="border rounded-lg p-2 w-full"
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
        </div>

        {/* Fetch */}
        <button
          onClick={fetchOutstanding}
          className="w-full bg-blue-600 text-white py-2 rounded-lg"
        >
          View Outstanding Amount
        </button>

        {/* Outstanding Display */}
        {debits.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-sm text-red-600">Outstanding Amount</p>
            <p className="text-3xl font-bold text-red-700">
              ₹{outstandingAmount.toFixed(2)}
            </p>
          </div>
        )}

        {/* Payment Input */}
        {debits.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm text-gray-600">Payment Amount</label>
            <input
              type="number"
              placeholder="Enter amount to pay"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="border rounded-lg px-4 py-2 w-full"
            />

            <button
              onClick={applyPayment}
              disabled={outstandingAmount <= 0}
              className="w-full bg-green-600 text-white py-2 rounded-lg disabled:opacity-50"
            >
              Apply Payment
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t">
          <button
            disabled={allocations.length === 0}
            onClick={proceedToPayment}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg disabled:opacity-50"
          >
            Proceed to Payment
          </button>
        </div>

        {loading && (
          <p className="text-center text-sm text-gray-500">Loading…</p>
        )}
      </div>
    </div>
  );
}

export default CreditSelection;

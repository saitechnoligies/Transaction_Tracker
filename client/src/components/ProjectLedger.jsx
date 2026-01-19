// // // // // // // import { useEffect, useState } from "react";
// // // // // // // import axiosInstance from "../apis/axiosInstance";

// // // // // // // /* ---------------- Summary Cards ---------------- */

// // // // // // // function ProjectSummaryCards({ totalBudget = 0, totalSpent = 0, remainingBudget = 0 }) {
// // // // // // //   return (
// // // // // // //     <div className="grid md:grid-cols-3 gap-4 mb-6">
// // // // // // //       <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
// // // // // // //         <p className="text-sm text-blue-700">Total Budget</p>
// // // // // // //         <p className="text-2xl font-bold text-blue-800">
// // // // // // //           ₹{totalBudget.toFixed(2)}
// // // // // // //         </p>
// // // // // // //       </div>

// // // // // // //       <div className="bg-red-50 border border-red-200 rounded-xl p-4">
// // // // // // //         <p className="text-sm text-red-700">Total Spent</p>
// // // // // // //         <p className="text-2xl font-bold text-red-800">
// // // // // // //           ₹{totalSpent.toFixed(2)}
// // // // // // //         </p>
// // // // // // //       </div>

// // // // // // //       <div className="bg-green-50 border border-green-200 rounded-xl p-4">
// // // // // // //         <p className="text-sm text-green-700">Remaining Budget</p>
// // // // // // //         <p className="text-2xl font-bold text-green-800">
// // // // // // //           ₹{remainingBudget.toFixed(2)}
// // // // // // //         </p>
// // // // // // //       </div>
// // // // // // //     </div>
// // // // // // //   );
// // // // // // // }

// // // // // // // /* ---------------- Project Ledger Page ---------------- */

// // // // // // // function ProjectLedger() {
// // // // // // //   const [tenders, setTenders] = useState([]);
// // // // // // //   const [vendors, setVendors] = useState([]);
// // // // // // //   const [items, setItems] = useState([]);

// // // // // // //   const [filters, setFilters] = useState({
// // // // // // //     tenderId: "",
// // // // // // //     vendorId: "",
// // // // // // //     itemId: "",
// // // // // // //   });

// // // // // // //   const [ledger, setLedger] = useState([]);
// // // // // // //   const [summary, setSummary] = useState({
// // // // // // //     totalBudget: 0,
// // // // // // //     totalSpent: 0,
// // // // // // //     remainingBudget: 0,
// // // // // // //   });

// // // // // // //   /* Load dropdown data */
// // // // // // //   useEffect(() => {
// // // // // // //     axiosInstance.get("/tender").then(res => setTenders(res.data));
// // // // // // //     axiosInstance.get("/contact").then(res =>
// // // // // // //       setVendors(res.data.filter(v => v.contactType === "Vendor"))
// // // // // // //     );
// // // // // // //     axiosInstance.get("/item").then(res => setItems(res.data));
// // // // // // //   }, []);

// // // // // // // const loadLedger = async () => {
// // // // // // //   const params = {};
// // // // // // //   if (filters.tenderId) params.tenderId = filters.tenderId;
// // // // // // //   if (filters.vendorId) params.vendorId = filters.vendorId;
// // // // // // //   if (filters.itemId) params.itemId = filters.itemId;

// // // // // // //   const res = await axiosInstance.get("/ledger/project", { params });

// // // // // // //   setLedger(res.data.ledger);
// // // // // // //   setSummary({
// // // // // // //     totalBudget: Number(res.data.totalBudget || 0),
// // // // // // //     totalSpent: Number(res.data.totalSpent || 0),
// // // // // // //     remainingBudget: Number(res.data.remainingBudget || 0),
// // // // // // //   });
// // // // // // // };

// // // // // // //   useEffect(() => {
// // // // // // //   loadLedger(); // load ALL records by default
// // // // // // // }, []);

// // // // // // //   return (
// // // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6">

// // // // // // //         <h1 className="text-2xl font-semibold mb-6">
// // // // // // //           Project Cost Ledger
// // // // // // //         </h1>

// // // // // // //         {/* Filters */}
// // // // // // //         <div className="grid md:grid-cols-4 gap-4 mb-6">
// // // // // // //           <select
// // // // // // //             className="border rounded-lg p-2"
// // // // // // //             value={filters.tenderId}
// // // // // // //             onChange={e => setFilters({ ...filters, tenderId: e.target.value })}
// // // // // // //           >
// // // // // // //             <option value="">All Projects</option>
// // // // // // //             {tenders.map(t => (
// // // // // // //               <option key={t._id} value={t._id}>
// // // // // // //                 {t.workName}
// // // // // // //               </option>
// // // // // // //             ))}
// // // // // // //           </select>

// // // // // // //           <select
// // // // // // //             className="border rounded-lg p-2"
// // // // // // //             value={filters.vendorId}
// // // // // // //             onChange={e => setFilters({ ...filters, vendorId: e.target.value })}
// // // // // // //           >
// // // // // // //             <option value="">All Vendors</option>
// // // // // // //             {vendors.map(v => (
// // // // // // //               <option key={v._id} value={v._id}>
// // // // // // //                 {v.name}
// // // // // // //               </option>
// // // // // // //             ))}
// // // // // // //           </select>

// // // // // // //           <select
// // // // // // //             className="border rounded-lg p-2"
// // // // // // //             value={filters.itemId}
// // // // // // //             onChange={e => setFilters({ ...filters, itemId: e.target.value })}
// // // // // // //           >
// // // // // // //             <option value="">All Items</option>
// // // // // // //             {items.map(i => (
// // // // // // //               <option key={i._id} value={i._id}>
// // // // // // //                 {i.itemName}
// // // // // // //               </option>
// // // // // // //             ))}
// // // // // // //           </select>

// // // // // // //           <button
// // // // // // //             onClick={loadLedger}
// // // // // // //             className="bg-blue-600 text-white rounded-lg"
// // // // // // //           >
// // // // // // //             Apply Filters
// // // // // // //           </button>
// // // // // // //         </div>

// // // // // // //         {/* Summary */}
// // // // // // //         <ProjectSummaryCards {...summary} />
// // // // // // //         <ProjectSummaryCards
// // // // // // //   title="Project Summary"
// // // // // // //   cards={[
// // // // // // //     { label: "Project Budget", value: project.budget },
// // // // // // //     { label: "Total Project Spend", value: project.totalSpent },
// // // // // // //     { label: "Remaining Project Budget", value: project.remainingBudget },
// // // // // // //   ]}
// // // // // // // />

// // // // // // //         {/* Ledger */}
// // // // // // //         {ledger.length > 0 ? (
// // // // // // //           <table className="w-full border rounded-xl text-sm">
// // // // // // //             <thead className="bg-gray-100">
// // // // // // //               <tr>
// // // // // // //                 <th className="p-3 text-left">Date</th>
// // // // // // //                 <th className="p-3 text-left">Project</th>
// // // // // // //                 <th className="p-3 text-left">Item</th>
// // // // // // //                 <th className="p-3 text-left">Quantity</th>
// // // // // // //                 <th className="p-3 text-right">Spent</th>
// // // // // // //               </tr>
// // // // // // //             </thead>

// // // // // // //             <tbody className="divide-y">
// // // // // // //               {ledger.map((l, idx) => (
// // // // // // //                 <tr key={idx}>
// // // // // // //                   <td className="p-3">
// // // // // // //                     {new Date(l.date).toLocaleDateString()}
// // // // // // //                   </td>
// // // // // // //                   <td className="p-3">{l.project}</td>
// // // // // // //                   <td className="p-3">{l.item}</td>
// // // // // // //                   <td className="p-3">{l.quantity}</td>
// // // // // // //                   <td className="p-3 text-right text-red-600">
// // // // // // //                     ₹{l.spent}
// // // // // // //                   </td>
// // // // // // //                 </tr>
// // // // // // //               ))}
// // // // // // //             </tbody>
// // // // // // //           </table>
// // // // // // //         ) : (
// // // // // // //           <p className="text-gray-400">No records found</p>
// // // // // // //         )}
// // // // // // //       </div>
// // // // // // //     </div>
// // // // // // //   );
// // // // // // // }

// // // // // // // export default ProjectLedger;

// // // // // // import { useEffect, useState } from "react";
// // // // // // import axiosInstance from "../apis/axiosInstance";

// // // // // // /* ---------------- Card Components ---------------- */

// // // // // // function StatCard({ label, value, color = "gray" }) {
// // // // // //   const map = {
// // // // // //     blue: "bg-blue-50 border-blue-200 text-blue-800",
// // // // // //     red: "bg-red-50 border-red-200 text-red-800",
// // // // // //     green: "bg-green-50 border-green-200 text-green-800",
// // // // // //     purple: "bg-purple-50 border-purple-200 text-purple-800",
// // // // // //     gray: "bg-gray-50 border-gray-200 text-gray-800",
// // // // // //   };

// // // // // //   return (
// // // // // //     <div className={`border rounded-xl p-4 ${map[color]}`}>
// // // // // //       <p className="text-sm opacity-80">{label}</p>
// // // // // //       <p className="text-2xl font-bold">₹{Number(value).toFixed(2)}</p>
// // // // // //     </div>
// // // // // //   );
// // // // // // }

// // // // // // /* ---------------- Main Page ---------------- */

// // // // // // function ProjectLedger() {
// // // // // //   const [tenders, setTenders] = useState([]);
// // // // // //   const [vendors, setVendors] = useState([]);
// // // // // //   const [items, setItems] = useState([]);

// // // // // //   const [filters, setFilters] = useState({
// // // // // //     tenderId: "",
// // // // // //     vendorId: "",
// // // // // //     itemId: "",
// // // // // //   });

// // // // // //   //   const [project, setProject] = useState({
// // // // // //   //     name: "",
// // // // // //   //     budget: 0,
// // // // // //   //     totalSpent: 0,
// // // // // //   //     remainingBudget: 0,
// // // // // //   //   });

// // // // // //   const [project, setProject] = useState({
// // // // // //     id: null,
// // // // // //     name: "All Projects",
// // // // // //     budget: 0,
// // // // // //     totalSpent: 0,
// // // // // //     remainingBudget: 0,
// // // // // //   });

// // // // // //   const [filtered, setFiltered] = useState({
// // // // // //     spent: 0,
// // // // // //     transactionCount: 0,
// // // // // //   });

// // // // // //   const [ledger, setLedger] = useState([]);
// // // // // //   const [loading, setLoading] = useState(false);

// // // // // //   /* ---------------- Load Dropdown Data ---------------- */
// // // // // //   useEffect(() => {
// // // // // //     axiosInstance.get("/tender").then((res) => setTenders(res.data));
// // // // // //     axiosInstance
// // // // // //       .get("/contact")
// // // // // //       .then((res) =>
// // // // // //         setVendors(res.data.filter((v) => v.contactType === "Vendor"))
// // // // // //       );
// // // // // //     axiosInstance.get("/item").then((res) => setItems(res.data));
// // // // // //   }, []);

// // // // // //   /* ---------------- Load Ledger ---------------- */
// // // // // //   const loadLedger = async () => {
// // // // // //     try {
// // // // // //       setLoading(true);

// // // // // //       const params = {};
// // // // // //       if (filters.tenderId) params.tenderId = filters.tenderId;
// // // // // //       if (filters.vendorId) params.vendorId = filters.vendorId;
// // // // // //       if (filters.itemId) params.itemId = filters.itemId;

// // // // // //       const res = await axiosInstance.get("/ledger/project", { params });

// // // // // //       setProject(res.data.project);
// // // // // //       setFiltered(res.data.filtered);
// // // // // //       setLedger(res.data.ledger);
// // // // // //     } finally {
// // // // // //       setLoading(false);
// // // // // //     }
// // // // // //   };

// // // // // //   /* Load ALL data by default */
// // // // // //   useEffect(() => {
// // // // // //     loadLedger();
// // // // // //   }, []);

// // // // // //   return (
// // // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">
// // // // // //         {/* Header */}
// // // // // //         <div>
// // // // // //           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
// // // // // //           <p className="text-sm text-gray-500">
// // // // // //             Budget vs expenditure analysis
// // // // // //           </p>
// // // // // //         </div>

// // // // // //         {/* Filters */}
// // // // // //         <div className="grid md:grid-cols-4 gap-4">
// // // // // //           <select
// // // // // //             className="border rounded-lg p-2"
// // // // // //             value={filters.tenderId}
// // // // // //             onChange={(e) =>
// // // // // //               setFilters({ ...filters, tenderId: e.target.value })
// // // // // //             }
// // // // // //           >
// // // // // //             <option value="">All Projects</option>
// // // // // //             {tenders.map((t) => (
// // // // // //               <option key={t._id} value={t._id}>
// // // // // //                 {t.workName}
// // // // // //               </option>
// // // // // //             ))}
// // // // // //           </select>

// // // // // //           <select
// // // // // //             className="border rounded-lg p-2"
// // // // // //             value={filters.vendorId}
// // // // // //             onChange={(e) =>
// // // // // //               setFilters({ ...filters, vendorId: e.target.value })
// // // // // //             }
// // // // // //           >
// // // // // //             <option value="">All Vendors</option>
// // // // // //             {vendors.map((v) => (
// // // // // //               <option key={v._id} value={v._id}>
// // // // // //                 {v.name}
// // // // // //               </option>
// // // // // //             ))}
// // // // // //           </select>

// // // // // //           <select
// // // // // //             className="border rounded-lg p-2"
// // // // // //             value={filters.itemId}
// // // // // //             onChange={(e) => setFilters({ ...filters, itemId: e.target.value })}
// // // // // //           >
// // // // // //             <option value="">All Items</option>
// // // // // //             {items.map((i) => (
// // // // // //               <option key={i._id} value={i._id}>
// // // // // //                 {i.itemName}
// // // // // //               </option>
// // // // // //             ))}
// // // // // //           </select>

// // // // // //           <button
// // // // // //             onClick={loadLedger}
// // // // // //             className="bg-blue-600 text-white rounded-lg"
// // // // // //           >
// // // // // //             Apply Filters
// // // // // //           </button>
// // // // // //         </div>

// // // // // //         {/* ---------------- Project Summary (ABSOLUTE) ---------------- */}
// // // // // //         <div>
// // // // // //           <h2 className="font-semibold mb-3">
// // // // // //             Project Summary
// // // // // //             <span className="text-sm font-normal text-gray-500 ml-2">
// // // // // //               ({project.name || "All Projects"})
// // // // // //             </span>
// // // // // //           </h2>

// // // // // //           <div className="grid md:grid-cols-3 gap-4">
// // // // // //             <StatCard
// // // // // //               label="Project Budget"
// // // // // //               value={project.budget}
// // // // // //               color="blue"
// // // // // //             />
// // // // // //             <StatCard
// // // // // //               label="Total Project Spend"
// // // // // //               value={project.totalSpent}
// // // // // //               color="red"
// // // // // //             />
// // // // // //             <StatCard
// // // // // //               label="Remaining Project Budget"
// // // // // //               value={project.remainingBudget}
// // // // // //               color="green"
// // // // // //             />
// // // // // //           </div>
// // // // // //         </div>

// // // // // //         {/* ---------------- Filtered Analysis ---------------- */}
// // // // // //         <div>
// // // // // //           <h2 className="font-semibold mb-3">Filtered Analysis</h2>

// // // // // //           <div className="grid md:grid-cols-2 gap-4">
// // // // // //             <StatCard
// // // // // //               label="Filtered Spend"
// // // // // //               value={filtered.spent}
// // // // // //               color="purple"
// // // // // //             />
// // // // // //             <div className="border rounded-xl p-4 bg-gray-50">
// // // // // //               <p className="text-sm text-gray-600">Transactions</p>
// // // // // //               <p className="text-2xl font-bold">{filtered.transactionCount}</p>
// // // // // //             </div>
// // // // // //           </div>
// // // // // //         </div>

// // // // // //         {/* ---------------- Ledger Table ---------------- */}
// // // // // //         <div>
// // // // // //           <h2 className="font-semibold mb-3">Ledger Entries</h2>

// // // // // //           {loading && (
// // // // // //             <p className="text-gray-500 text-center py-6">Loading…</p>
// // // // // //           )}

// // // // // //           {!loading && ledger.length === 0 && (
// // // // // //             <p className="text-gray-400 text-center py-6">
// // // // // //               No transactions found
// // // // // //             </p>
// // // // // //           )}

// // // // // //           {!loading && ledger.length > 0 && (
// // // // // //             <div className="overflow-x-auto">
// // // // // //               <table className="w-full border rounded-xl text-sm">
// // // // // //                 <thead className="bg-gray-100">
// // // // // //                   <tr>
// // // // // //                     <th className="p-3 text-left">Date</th>
// // // // // //                     <th className="p-3 text-left">Project</th>
// // // // // //                     <th className="p-3 text-left">Item</th>
// // // // // //                     <th className="p-3 text-left">Quantity</th>
// // // // // //                     <th className="p-3 text-right">Spent</th>
// // // // // //                   </tr>
// // // // // //                 </thead>

// // // // // //                 <tbody className="divide-y">
// // // // // //                   {ledger.map((l, idx) => (
// // // // // //                     <tr key={idx} className="hover:bg-gray-50">
// // // // // //                       <td className="p-3">
// // // // // //                         {new Date(l.date).toLocaleDateString()}
// // // // // //                       </td>
// // // // // //                       <td className="p-3">{l.project}</td>
// // // // // //                       <td className="p-3">{l.item}</td>
// // // // // //                       <td className="p-3">{l.quantity}</td>
// // // // // //                       <td className="p-3 text-right text-red-600 font-semibold">
// // // // // //                         ₹{Number(l.spent).toFixed(2)}
// // // // // //                       </td>
// // // // // //                     </tr>
// // // // // //                   ))}
// // // // // //                 </tbody>
// // // // // //               </table>
// // // // // //             </div>
// // // // // //           )}
// // // // // //         </div>
// // // // // //       </div>
// // // // // //     </div>
// // // // // //   );
// // // // // // }

// // // // // // export default ProjectLedger;

// // // // // import { useEffect, useState } from "react";
// // // // // import axiosInstance from "../apis/axiosInstance";

// // // // // /* ---------------- Card Component ---------------- */

// // // // // function StatCard({ label, value = 0, color = "gray" }) {
// // // // //   const map = {
// // // // //     blue: "bg-blue-50 border-blue-200 text-blue-800",
// // // // //     red: "bg-red-50 border-red-200 text-red-800",
// // // // //     green: "bg-green-50 border-green-200 text-green-800",
// // // // //     purple: "bg-purple-50 border-purple-200 text-purple-800",
// // // // //     gray: "bg-gray-50 border-gray-200 text-gray-800",
// // // // //   };

// // // // //   return (
// // // // //     <div className={`border rounded-xl p-4 ${map[color]}`}>
// // // // //       <p className="text-sm opacity-80">{label}</p>
// // // // //       <p className="text-2xl font-bold">₹{Number(value || 0).toFixed(2)}</p>
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // /* ---------------- Main Page ---------------- */

// // // // // function ProjectLedger() {
// // // // //   const [tenders, setTenders] = useState([]);
// // // // //   const [vendors, setVendors] = useState([]);
// // // // //   const [items, setItems] = useState([]);

// // // // //   const [filters, setFilters] = useState({
// // // // //     tenderId: "",
// // // // //     vendorId: "",
// // // // //     itemId: "",
// // // // //   });

// // // // //   const [project, setProject] = useState({
// // // // //     id: null,
// // // // //     name: "All Projects",
// // // // //     budget: 0,
// // // // //     totalSpent: 0,
// // // // //     remainingBudget: 0,
// // // // //   });

// // // // //   const [filtered, setFiltered] = useState({
// // // // //     spent: 0,
// // // // //     transactionCount: 0,
// // // // //   });

// // // // //   const [ledger, setLedger] = useState([]);
// // // // //   const [loading, setLoading] = useState(false);

// // // // //   /* ---------------- Load Dropdown Data ---------------- */
// // // // //   useEffect(() => {
// // // // //     axiosInstance.get("/tender").then((res) => setTenders(res.data || []));
// // // // //     axiosInstance
// // // // //       .get("/contact")
// // // // //       .then((res) =>
// // // // //         setVendors((res.data || []).filter((v) => v.contactType === "Vendor"))
// // // // //       );
// // // // //     axiosInstance.get("/item").then((res) => setItems(res.data || []));
// // // // //   }, []);

// // // // //   /* ---------------- Load Ledger ---------------- */
// // // // //   const loadLedger = async () => {
// // // // //     try {
// // // // //       setLoading(true);

// // // // //       const params = {};
// // // // //       if (filters.tenderId) params.tenderId = filters.tenderId;
// // // // //       if (filters.vendorId) params.vendorId = filters.vendorId;
// // // // //       if (filters.itemId) params.itemId = filters.itemId;

// // // // //       const res = await axiosInstance.get("/ledger/project", { params });

// // // // //       setProject(
// // // // //         res.data.project ?? {
// // // // //           id: null,
// // // // //           name: "All Projects",
// // // // //           budget: 0,
// // // // //           totalSpent: 0,
// // // // //           remainingBudget: 0,
// // // // //         }
// // // // //       );

// // // // //       setFiltered(
// // // // //         res.data.filtered ?? {
// // // // //           spent: 0,
// // // // //           transactionCount: 0,
// // // // //         }
// // // // //       );

// // // // //       setLedger(res.data.ledger ?? []);
// // // // //     } finally {
// // // // //       setLoading(false);
// // // // //     }
// // // // //   };

// // // // //   /* Load ALL records by default */
// // // // //   useEffect(() => {
// // // // //     loadLedger();
// // // // //   }, []);

// // // // //   return (
// // // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">
// // // // //         {/* Header */}
// // // // //         <div>
// // // // //           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
// // // // //           <p className="text-sm text-gray-500">
// // // // //             Budget vs expenditure analysis
// // // // //           </p>
// // // // //         </div>

// // // // //         {/* Filters */}
// // // // //         <div className="grid md:grid-cols-4 gap-4">
// // // // //           <select
// // // // //             className="border rounded-lg p-2"
// // // // //             value={filters.tenderId}
// // // // //             onChange={(e) =>
// // // // //               setFilters({ ...filters, tenderId: e.target.value })
// // // // //             }
// // // // //           >
// // // // //             <option value="">All Projects</option>
// // // // //             {tenders.map((t) => (
// // // // //               <option key={t._id} value={t._id}>
// // // // //                 {t.workName}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <select
// // // // //             className="border rounded-lg p-2"
// // // // //             value={filters.vendorId}
// // // // //             onChange={(e) =>
// // // // //               setFilters({ ...filters, vendorId: e.target.value })
// // // // //             }
// // // // //           >
// // // // //             <option value="">All Vendors</option>
// // // // //             {vendors.map((v) => (
// // // // //               <option key={v._id} value={v._id}>
// // // // //                 {v.name}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <select
// // // // //             className="border rounded-lg p-2"
// // // // //             value={filters.itemId}
// // // // //             onChange={(e) => setFilters({ ...filters, itemId: e.target.value })}
// // // // //           >
// // // // //             <option value="">All Items</option>
// // // // //             {items.map((i) => (
// // // // //               <option key={i._id} value={i._id}>
// // // // //                 {i.itemName}
// // // // //               </option>
// // // // //             ))}
// // // // //           </select>

// // // // //           <button
// // // // //             onClick={loadLedger}
// // // // //             className="bg-blue-600 text-white rounded-lg"
// // // // //           >
// // // // //             Apply Filters
// // // // //           </button>
// // // // //         </div>

// // // // //         {/* Project Summary (ABSOLUTE) */}
// // // // //         <div>
// // // // //           <h2 className="font-semibold mb-3">
// // // // //             Project Summary
// // // // //             <span className="text-sm font-normal text-gray-500 ml-2">
// // // // //               ({project?.name ?? "All Projects"})
// // // // //             </span>
// // // // //           </h2>

// // // // //           <div className="grid md:grid-cols-3 gap-4">
// // // // //             <StatCard
// // // // //               label="Project Budget"
// // // // //               value={project.budget}
// // // // //               color="blue"
// // // // //             />
// // // // //             <StatCard
// // // // //               label="Total Project Spend"
// // // // //               value={project.totalSpent}
// // // // //               color="red"
// // // // //             />
// // // // //             <StatCard
// // // // //               label="Remaining Project Budget"
// // // // //               value={project.remainingBudget}
// // // // //               color="green"
// // // // //             />
// // // // //           </div>
// // // // //         </div>

// // // // //         {/* Filtered Analysis */}
// // // // //         <div>
// // // // //           <h2 className="font-semibold mb-3">Filtered Analysis</h2>

// // // // //           <div className="grid md:grid-cols-2 gap-4">
// // // // //             <StatCard
// // // // //               label="Filtered Spend"
// // // // //               value={filtered.spent}
// // // // //               color="purple"
// // // // //             />
// // // // //             <div className="border rounded-xl p-4 bg-gray-50">
// // // // //               <p className="text-sm text-gray-600">Transactions</p>
// // // // //               <p className="text-2xl font-bold">{filtered.transactionCount}</p>
// // // // //             </div>
// // // // //           </div>
// // // // //         </div>

// // // // //         {/* Ledger Table */}
// // // // //         <div>
// // // // //           <h2 className="font-semibold mb-3">Ledger Entries</h2>

// // // // //           {loading && (
// // // // //             <p className="text-gray-500 text-center py-6">Loading…</p>
// // // // //           )}

// // // // //           {!loading && ledger.length === 0 && (
// // // // //             <p className="text-gray-400 text-center py-6">
// // // // //               No transactions found
// // // // //             </p>
// // // // //           )}

// // // // //           {!loading && ledger.length > 0 && (
// // // // //             <div className="overflow-x-auto">
// // // // //               <table className="w-full border rounded-xl text-sm">
// // // // //                 <thead className="bg-gray-100">
// // // // //                   <tr>
// // // // //                     <th className="p-3 text-left">Date</th>
// // // // //                     <th className="p-3 text-left">Project</th>
// // // // //                     <th className="p-3 text-left">Vendor</th>
// // // // //                     <th className="p-3 text-left">Item</th>
// // // // //                     <th className="p-3 text-left">Quantity</th>
// // // // //                     <th className="p-3 text-right">Spent</th>
// // // // //                   </tr>
// // // // //                 </thead>

// // // // //                 <tbody className="divide-y">
// // // // //                   {ledger.map((l, idx) => (
// // // // //                     <tr key={idx} className="hover:bg-gray-50">
// // // // //                       <td className="p-3">
// // // // //                         {new Date(l.date).toLocaleDateString()}
// // // // //                       </td>
// // // // //                       <td className="p-3">{l.project}</td>
// // // // //                       <td className="p-3">{l.vendor}</td>

// // // // //                       <td className="p-3">{l.item}</td>
// // // // //                       <td className="p-3">{l.quantity}</td>
// // // // //                       <td className="p-3 text-right text-red-600 font-semibold">
// // // // //                         ₹{Number(l.spent || 0).toFixed(2)}
// // // // //                       </td>
// // // // //                     </tr>
// // // // //                   ))}
// // // // //                 </tbody>
// // // // //               </table>
// // // // //             </div>
// // // // //           )}
// // // // //         </div>
// // // // //       </div>
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // export default ProjectLedger;

// // // // import { useEffect, useState, useMemo } from "react";
// // // // import axiosInstance from "../apis/axiosInstance";

// // // // /* ---------------- Card Component ---------------- */

// // // // function StatCard({ label, value = 0, color = "gray" }) {
// // // //   const map = {
// // // //     blue: "bg-blue-50 border-blue-200 text-blue-800",
// // // //     red: "bg-red-50 border-red-200 text-red-800",
// // // //     green: "bg-green-50 border-green-200 text-green-800",
// // // //     purple: "bg-purple-50 border-purple-200 text-purple-800",
// // // //     gray: "bg-gray-50 border-gray-200 text-gray-800",
// // // //   };

// // // //   return (
// // // //     <div className={`border rounded-xl p-4 ${map[color]}`}>
// // // //       <p className="text-sm opacity-80">{label}</p>
// // // //       <p className="text-2xl font-bold">
// // // //         ₹{Number(value || 0).toFixed(2)}
// // // //       </p>
// // // //     </div>
// // // //   );
// // // // }

// // // // /* ---------------- Main Page ---------------- */

// // // // function ProjectLedger() {
// // // //   const [tenders, setTenders] = useState([]);
// // // //   const [vendors, setVendors] = useState([]);
// // // //   const [items, setItems] = useState([]);

// // // //   const [filters, setFilters] = useState({
// // // //     tenderId: "",
// // // //     vendorId: "",
// // // //     itemId: "",
// // // //   });

// // // //   const [project, setProject] = useState({
// // // //     id: null,
// // // //     name: "All Projects",
// // // //     budget: 0,
// // // //     totalSpent: 0,
// // // //     remainingBudget: 0,
// // // //   });

// // // //   const [filtered, setFiltered] = useState({
// // // //     spent: 0,
// // // //     transactionCount: 0,
// // // //   });

// // // //   const [ledger, setLedger] = useState([]);
// // // //   const [loading, setLoading] = useState(false);

// // // //   /* ---------------- Load Dropdown Data ---------------- */
// // // //   useEffect(() => {
// // // //     axiosInstance.get("/tender").then(res => setTenders(res.data || []));
// // // //     axiosInstance.get("/contact").then(res =>
// // // //       setVendors((res.data || []).filter(v => v.contactType === "Vendor"))
// // // //     );
// // // //     axiosInstance.get("/item").then(res => setItems(res.data || []));
// // // //   }, []);

// // // //   /* ---------------- Load Ledger ---------------- */
// // // //   const loadLedger = async () => {
// // // //     try {
// // // //       setLoading(true);

// // // //       const params = {};
// // // //       if (filters.tenderId) params.tenderId = filters.tenderId;
// // // //       if (filters.vendorId) params.vendorId = filters.vendorId;
// // // //       if (filters.itemId) params.itemId = filters.itemId;

// // // //       const res = await axiosInstance.get("/ledger/project", { params });

// // // //       setProject(res.data.project || {
// // // //         id: null,
// // // //         name: "All Projects",
// // // //         budget: 0,
// // // //         totalSpent: 0,
// // // //         remainingBudget: 0,
// // // //       });

// // // //       setFiltered(res.data.filtered || {
// // // //         spent: 0,
// // // //         transactionCount: 0,
// // // //       });

// // // //       setLedger(res.data.ledger || []);
// // // //     } finally {
// // // //       setLoading(false);
// // // //     }
// // // //   };

// // // //   /* Load ALL records by default */
// // // //   useEffect(() => {
// // // //     loadLedger();
// // // //   }, []);

// // // //   /* ---------------- Item Consumption Summary ---------------- */
// // // //   const itemSummary = useMemo(() => {
// // // //     const map = {};

// // // //     ledger.forEach(l => {
// // // //       if (!l.item || !l.quantity) return;

// // // //       const [qtyStr, unit] = l.quantity.split(" ");
// // // //       const qty = Number(qtyStr || 0);

// // // //       if (!map[l.item]) {
// // // //         map[l.item] = {
// // // //           item: l.item,
// // // //           unit: unit || "",
// // // //           totalQuantity: 0,
// // // //           totalSpent: 0,
// // // //         };
// // // //       }

// // // //       map[l.item].totalQuantity += qty;
// // // //       map[l.item].totalSpent += Number(l.spent || 0);
// // // //     });

// // // //     return Object.values(map);
// // // //   }, [ledger]);

// // // //   return (
// // // //     <div className="min-h-screen bg-gray-100 p-6">
// // // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">

// // // //         {/* Header */}
// // // //         <div>
// // // //           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
// // // //           <p className="text-sm text-gray-500">
// // // //             Budget vs expenditure analysis
// // // //           </p>
// // // //         </div>

// // // //         {/* Filters */}
// // // //         <div className="grid md:grid-cols-4 gap-4">
// // // //           <select
// // // //             className="border rounded-lg p-2"
// // // //             value={filters.tenderId}
// // // //             onChange={e => setFilters({ ...filters, tenderId: e.target.value })}
// // // //           >
// // // //             <option value="">All Projects</option>
// // // //             {tenders.map(t => (
// // // //               <option key={t._id} value={t._id}>
// // // //                 {t.workName}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <select
// // // //             className="border rounded-lg p-2"
// // // //             value={filters.vendorId}
// // // //             onChange={e => setFilters({ ...filters, vendorId: e.target.value })}
// // // //           >
// // // //             <option value="">All Vendors</option>
// // // //             {vendors.map(v => (
// // // //               <option key={v._id} value={v._id}>
// // // //                 {v.name}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <select
// // // //             className="border rounded-lg p-2"
// // // //             value={filters.itemId}
// // // //             onChange={e => setFilters({ ...filters, itemId: e.target.value })}
// // // //           >
// // // //             <option value="">All Items</option>
// // // //             {items.map(i => (
// // // //               <option key={i._id} value={i._id}>
// // // //                 {i.itemName}
// // // //               </option>
// // // //             ))}
// // // //           </select>

// // // //           <button
// // // //             onClick={loadLedger}
// // // //             className="bg-blue-600 text-white rounded-lg"
// // // //           >
// // // //             Apply Filters
// // // //           </button>
// // // //         </div>

// // // //         {/* Project Summary */}
// // // //         <div>
// // // //           <h2 className="font-semibold mb-3">
// // // //             Project Summary
// // // //             <span className="text-sm font-normal text-gray-500 ml-2">
// // // //               ({project.name})
// // // //             </span>
// // // //           </h2>

// // // //           <div className="grid md:grid-cols-3 gap-4">
// // // //             <StatCard label="Project Budget" value={project.budget} color="blue" />
// // // //             <StatCard label="Total Project Spend" value={project.totalSpent} color="red" />
// // // //             <StatCard label="Remaining Project Budget" value={project.remainingBudget} color="green" />
// // // //           </div>
// // // //         </div>

// // // //         {/* Filtered Analysis */}
// // // //         <div>
// // // //           <h2 className="font-semibold mb-3">Filtered Analysis</h2>

// // // //           <div className="grid md:grid-cols-2 gap-4">
// // // //             <StatCard label="Filtered Spend" value={filtered.spent} color="purple" />
// // // //             <div className="border rounded-xl p-4 bg-gray-50">
// // // //               <p className="text-sm text-gray-600">Transactions</p>
// // // //               <p className="text-2xl font-bold">
// // // //                 {filtered.transactionCount}
// // // //               </p>
// // // //             </div>
// // // //           </div>
// // // //         </div>

// // // //         {/* Item Consumption Summary */}
// // // //         {itemSummary.length > 0 && (
// // // //           <div>
// // // //             <h2 className="font-semibold mb-3">Item Consumption Summary</h2>

// // // //             <table className="w-full border rounded-xl text-sm">
// // // //               <thead className="bg-gray-100">
// // // //                 <tr>
// // // //                   <th className="p-3 text-left">Item</th>
// // // //                   <th className="p-3 text-right">Total Quantity</th>
// // // //                   <th className="p-3 text-left">Unit</th>
// // // //                   <th className="p-3 text-right">Total Spent</th>
// // // //                 </tr>
// // // //               </thead>
// // // //               <tbody className="divide-y">
// // // //                 {itemSummary.map((i, idx) => (
// // // //                   <tr key={idx} className="hover:bg-gray-50">
// // // //                     <td className="p-3 font-medium">{i.item}</td>
// // // //                     <td className="p-3 text-right">{i.totalQuantity}</td>
// // // //                     <td className="p-3">{i.unit}</td>
// // // //                     <td className="p-3 text-right text-red-600 font-semibold">
// // // //                       ₹{i.totalSpent.toFixed(2)}
// // // //                     </td>
// // // //                   </tr>
// // // //                 ))}
// // // //               </tbody>
// // // //             </table>
// // // //           </div>
// // // //         )}

// // // //         {/* Ledger Table */}
// // // //         <div>
// // // //           <h2 className="font-semibold mb-3">Ledger Entries</h2>

// // // //           {loading && (
// // // //             <p className="text-gray-500 text-center py-6">Loading…</p>
// // // //           )}

// // // //           {!loading && ledger.length === 0 && (
// // // //             <p className="text-gray-400 text-center py-6">
// // // //               No transactions found
// // // //             </p>
// // // //           )}

// // // //           {!loading && ledger.length > 0 && (
// // // //             <div className="overflow-x-auto">
// // // //               <table className="w-full border rounded-xl text-sm">
// // // //                 <thead className="bg-gray-100">
// // // //                   <tr>
// // // //                     <th className="p-3 text-left">Date</th>
// // // //                     <th className="p-3 text-left">Project</th>
// // // //                     <th className="p-3 text-left">Vendor</th>
// // // //                     <th className="p-3 text-left">Item</th>
// // // //                     <th className="p-3 text-left">Quantity</th>
// // // //                     <th className="p-3 text-right">Spent</th>
// // // //                   </tr>
// // // //                 </thead>
// // // //                 <tbody className="divide-y">
// // // //                   {ledger.map((l, idx) => (
// // // //                     <tr key={idx} className="hover:bg-gray-50">
// // // //                       <td className="p-3">
// // // //                         {new Date(l.date).toLocaleDateString()}
// // // //                       </td>
// // // //                       <td className="p-3">{l.project}</td>
// // // //                       <td className="p-3">{l.vendor}</td>
// // // //                       <td className="p-3">{l.item}</td>
// // // //                       <td className="p-3">{l.quantity}</td>
// // // //                       <td className="p-3 text-right text-red-600 font-semibold">
// // // //                         ₹{Number(l.spent || 0).toFixed(2)}
// // // //                       </td>
// // // //                     </tr>
// // // //                   ))}
// // // //                 </tbody>
// // // //               </table>
// // // //             </div>
// // // //           )}
// // // //         </div>

// // // //       </div>
// // // //     </div>
// // // //   );
// // // // }

// // // // export default ProjectLedger;

// // // import { useEffect, useState, useMemo } from "react";
// // // import axiosInstance from "../apis/axiosInstance";

// // // /* ---------------- Card Component ---------------- */

// // // function StatCard({ label, value = 0, color = "gray" }) {
// // //   const map = {
// // //     blue: "bg-blue-50 border-blue-200 text-blue-800",
// // //     red: "bg-red-50 border-red-200 text-red-800",
// // //     green: "bg-green-50 border-green-200 text-green-800",
// // //     purple: "bg-purple-50 border-purple-200 text-purple-800",
// // //     gray: "bg-gray-50 border-gray-200 text-gray-800",
// // //   };

// // //   return (
// // //     <div className={`border rounded-xl p-4 ${map[color]}`}>
// // //       <p className="text-sm opacity-80">{label}</p>
// // //       <p className="text-2xl font-bold">
// // //         ₹{Number(value || 0).toFixed(2)}
// // //       </p>
// // //     </div>
// // //   );
// // // }

// // // /* ---------------- Main Page ---------------- */

// // // function ProjectLedger() {
// // //   const [tenders, setTenders] = useState([]);
// // //   const [vendors, setVendors] = useState([]);
// // //   const [items, setItems] = useState([]);

// // //   const [filters, setFilters] = useState({
// // //     tenderId: "",
// // //     vendorId: "",
// // //     itemId: "",
// // //   });

// // //   const [project, setProject] = useState({
// // //     id: null,
// // //     name: "All Projects",
// // //     budget: 0,
// // //     totalSpent: 0,
// // //     remainingBudget: 0,
// // //   });

// // //   const [filtered, setFiltered] = useState({
// // //     spent: 0,
// // //     transactionCount: 0,
// // //   });

// // //   const [ledger, setLedger] = useState([]);
// // //   const [loading, setLoading] = useState(false);

// // //   /* ---------------- Load Dropdown Data ---------------- */
// // //   useEffect(() => {
// // //     axiosInstance.get("/tender").then(res => setTenders(res.data || []));
// // //     axiosInstance.get("/contact").then(res =>
// // //       setVendors((res.data || []).filter(v => v.contactType === "Vendor"))
// // //     );
// // //     axiosInstance.get("/item").then(res => setItems(res.data || []));
// // //   }, []);

// // //   /* ---------------- Load Ledger ---------------- */
// // //   const loadLedger = async () => {
// // //     try {
// // //       setLoading(true);

// // //       const params = {};
// // //       if (filters.tenderId) params.tenderId = filters.tenderId;
// // //       if (filters.vendorId) params.vendorId = filters.vendorId;
// // //       if (filters.itemId) params.itemId = filters.itemId;

// // //       const res = await axiosInstance.get("/ledger/project", { params });

// // //       setProject(res.data.project);
// // //       setFiltered(res.data.filtered);
// // //       setLedger(res.data.ledger || []);
// // //     } finally {
// // //       setLoading(false);
// // //     }
// // //   };

// // //   useEffect(() => {
// // //     loadLedger();
// // //   }, []);

// // //   /* ---------------- Vendor-wise Item Aggregation ---------------- */
// // //   const vendorItemSummary = useMemo(() => {
// // //     const map = {};

// // //     ledger.forEach(l => {
// // //       if (!l.vendor || !l.item || !l.quantity) return;

// // //       const [qtyStr, unit] = l.quantity.split(" ");
// // //       const qty = Number(qtyStr || 0);

// // //       if (!map[l.vendor]) {
// // //         map[l.vendor] = {
// // //           items: {},
// // //           vendorTotalQty: 0,
// // //           vendorTotalSpent: 0,
// // //         };
// // //       }

// // //       if (!map[l.vendor].items[l.item]) {
// // //         map[l.vendor].items[l.item] = {
// // //           item: l.item,
// // //           unit,
// // //           totalQuantity: 0,
// // //           totalSpent: 0,
// // //         };
// // //       }

// // //       map[l.vendor].items[l.item].totalQuantity += qty;
// // //       map[l.vendor].items[l.item].totalSpent += Number(l.spent || 0);

// // //       map[l.vendor].vendorTotalQty += qty;
// // //       map[l.vendor].vendorTotalSpent += Number(l.spent || 0);
// // //     });

// // //     return map;
// // //   }, [ledger]);

// // //   return (
// // //     <div className="min-h-screen bg-gray-100 p-6">
// // //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">

// // //         {/* Header */}
// // //         <div>
// // //           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
// // //           <p className="text-sm text-gray-500">
// // //             Budget vs expenditure analysis
// // //           </p>
// // //         </div>

// // //         {/* Filters */}
// // //         <div className="grid md:grid-cols-4 gap-4">
// // //           <select
// // //             className="border rounded-lg p-2"
// // //             value={filters.tenderId}
// // //             onChange={e => setFilters({ ...filters, tenderId: e.target.value })}
// // //           >
// // //             <option value="">All Projects</option>
// // //             {tenders.map(t => (
// // //               <option key={t._id} value={t._id}>{t.workName}</option>
// // //             ))}
// // //           </select>

// // //           <select
// // //             className="border rounded-lg p-2"
// // //             value={filters.vendorId}
// // //             onChange={e => setFilters({ ...filters, vendorId: e.target.value })}
// // //           >
// // //             <option value="">All Vendors</option>
// // //             {vendors.map(v => (
// // //               <option key={v._id} value={v._id}>{v.name}</option>
// // //             ))}
// // //           </select>

// // //           <select
// // //             className="border rounded-lg p-2"
// // //             value={filters.itemId}
// // //             onChange={e => setFilters({ ...filters, itemId: e.target.value })}
// // //           >
// // //             <option value="">All Items</option>
// // //             {items.map(i => (
// // //               <option key={i._id} value={i._id}>{i.itemName}</option>
// // //             ))}
// // //           </select>

// // //           <button
// // //             onClick={loadLedger}
// // //             className="bg-blue-600 text-white rounded-lg"
// // //           >
// // //             Apply Filters
// // //           </button>
// // //         </div>

// // //         {/* Project Summary */}
// // //         <div>
// // //           <h2 className="font-semibold mb-3">
// // //             Project Summary
// // //             <span className="text-sm text-gray-500 ml-2">
// // //               ({project.name})
// // //             </span>
// // //           </h2>

// // //           <div className="grid md:grid-cols-3 gap-4">
// // //             <StatCard label="Project Budget" value={project.budget} color="blue" />
// // //             <StatCard label="Total Project Spend" value={project.totalSpent} color="red" />
// // //             <StatCard label="Remaining Project Budget" value={project.remainingBudget} color="green" />
// // //           </div>
// // //         </div>

// // //         {/* Vendor-wise Item Consumption */}
// // //         {Object.keys(vendorItemSummary).length > 0 && (
// // //           <div>
// // //             <h2 className="font-semibold mb-4">Vendor-wise Item Consumption</h2>

// // //             <div className="space-y-6">
// // //               {Object.entries(vendorItemSummary).map(([vendor, data]) => (
// // //                 <div key={vendor} className="border rounded-xl p-4 bg-gray-50">
// // //                   <h3 className="font-semibold mb-3">{vendor}</h3>

// // //                   <table className="w-full text-sm border rounded-lg">
// // //                     <thead className="bg-gray-100">
// // //                       <tr>
// // //                         <th className="p-2 text-left">Item</th>
// // //                         <th className="p-2 text-right">Total Qty</th>
// // //                         <th className="p-2 text-left">Unit</th>
// // //                         <th className="p-2 text-right">Total Spent</th>
// // //                       </tr>
// // //                     </thead>

// // //                     <tbody className="divide-y">
// // //                       {Object.values(data.items).map((i, idx) => (
// // //                         <tr key={idx}>
// // //                           <td className="p-2">{i.item}</td>
// // //                           <td className="p-2 text-right">{i.totalQuantity}</td>
// // //                           <td className="p-2">{i.unit}</td>
// // //                           <td className="p-2 text-right text-red-600 font-semibold">
// // //                             ₹{i.totalSpent.toFixed(2)}
// // //                           </td>
// // //                         </tr>
// // //                       ))}

// // //                       {/* Vendor Subtotal */}
// // //                       <tr className="bg-gray-200 font-semibold">
// // //                         <td className="p-2">Subtotal</td>
// // //                         <td className="p-2 text-right">{data.vendorTotalQty}</td>
// // //                         <td className="p-2">—</td>
// // //                         <td className="p-2 text-right">
// // //                           ₹{data.vendorTotalSpent.toFixed(2)}
// // //                         </td>
// // //                       </tr>
// // //                     </tbody>
// // //                   </table>
// // //                 </div>
// // //               ))}
// // //             </div>
// // //           </div>
// // //         )}

// // //         {/* Ledger Entries */}
// // //         <div>
// // //           <h2 className="font-semibold mb-3">Ledger Entries</h2>

// // //           {!loading && ledger.length > 0 && (
// // //             <table className="w-full border rounded-xl text-sm">
// // //               <thead className="bg-gray-100">
// // //                 <tr>
// // //                   <th className="p-3">Date</th>
// // //                   <th className="p-3">Project</th>
// // //                   <th className="p-3">Vendor</th>
// // //                   <th className="p-3">Item</th>
// // //                   <th className="p-3">Qty</th>
// // //                   <th className="p-3 text-right">Spent</th>
// // //                 </tr>
// // //               </thead>

// // //               <tbody>
// // //                 {ledger.map((l, i) => (
// // //                   <tr key={i}>
// // //                     <td className="p-3">{new Date(l.date).toLocaleDateString()}</td>
// // //                     <td className="p-3">{l.project}</td>
// // //                     <td className="p-3">{l.vendor}</td>
// // //                     <td className="p-3">{l.item}</td>
// // //                     <td className="p-3">{l.quantity}</td>
// // //                     <td className="p-3 text-right text-red-600 font-semibold">
// // //                       ₹{Number(l.spent).toFixed(2)}
// // //                     </td>
// // //                   </tr>
// // //                 ))}
// // //               </tbody>
// // //             </table>
// // //           )}
// // //         </div>

// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default ProjectLedger;

// // import { useEffect, useMemo, useState } from "react";
// // import axiosInstance from "../apis/axiosInstance";

// // /* ---------------- Small Card ---------------- */

// // function StatCard({ label, value = 0, color }) {
// //   const map = {
// //     blue: "bg-blue-50 border-blue-200 text-blue-800",
// //     red: "bg-red-50 border-red-200 text-red-800",
// //     green: "bg-green-50 border-green-200 text-green-800",
// //     purple: "bg-purple-50 border-purple-200 text-purple-800",
// //   };

// //   return (
// //     <div className={`border rounded-xl p-4 ${map[color]}`}>
// //       <p className="text-sm opacity-80">{label}</p>
// //       <p className="text-2xl font-bold">₹{Number(value).toFixed(2)}</p>
// //     </div>
// //   );
// // }

// // /* ---------------- Main Page ---------------- */

// // export default function ProjectLedger() {
// //   const [ledger, setLedger] = useState([]);
// //   const [project, setProject] = useState({});
// //   const [filtered, setFiltered] = useState({});
// //   const [view, setView] = useState("VENDOR"); // VENDOR | ITEM | LEDGER

// //   useEffect(() => {
// //     axiosInstance.get("/ledger/project").then((res) => {
// //       setLedger(res.data.ledger || []);
// //       setProject(res.data.project || {});
// //       setFiltered(res.data.filtered || {});
// //     });
// //   }, []);

// //   /* ---------------- Vendor → Item Summary ---------------- */
// //   const vendorSummary = useMemo(() => {
// //     const map = {};

// //     ledger.forEach((l) => {
// //       if (!map[l.vendor]) map[l.vendor] = {};
// //       if (!map[l.vendor][l.item]) {
// //         map[l.vendor][l.item] = {
// //           qty: 0,
// //           unit: l.quantity.split(" ")[1],
// //           spent: 0,
// //         };
// //       }

// //       const qty = Number(l.quantity.split(" ")[0]);
// //       map[l.vendor][l.item].qty += qty;
// //       map[l.vendor][l.item].spent += Number(l.spent);
// //     });

// //     return map;
// //   }, [ledger]);

// //   /* ---------------- Item Summary ---------------- */
// //   const itemSummary = useMemo(() => {
// //     const map = {};

// //     ledger.forEach((l) => {
// //       if (!map[l.item]) {
// //         map[l.item] = {
// //           qty: 0,
// //           unit: l.quantity.split(" ")[1],
// //           spent: 0,
// //         };
// //       }

// //       map[l.item].qty += Number(l.quantity.split(" ")[0]);
// //       map[l.item].spent += Number(l.spent);
// //     });

// //     return map;
// //   }, [ledger]);

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6">
// //       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">

// //         {/* Header */}
// //         <div>
// //           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
// //           <p className="text-sm text-gray-500">Budget vs expenditure</p>
// //         </div>

// //         {/* Summary */}
// //         <div className="grid md:grid-cols-3 gap-4">
// //           <StatCard label="Project Budget" value={project.budget} color="blue" />
// //           <StatCard label="Total Spend" value={project.totalSpent} color="red" />
// //           <StatCard
// //             label="Remaining Budget"
// //             value={project.remainingBudget}
// //             color="green"
// //           />
// //         </div>

// //         {/* View Toggle */}
//         // <div className="flex gap-3">
//         //   {["VENDOR", "ITEM", "LEDGER"].map((v) => (
//         //     <button
//         //       key={v}
//         //       onClick={() => setView(v)}
//         //       className={`px-4 py-2 rounded-lg border ${
//         //         view === v
//         //           ? "bg-blue-600 text-white"
//         //           : "bg-white text-gray-700"
//         //       }`}
//         //     >
//         //       {v === "VENDOR"
//         //         ? "Vendor Summary"
//         //         : v === "ITEM"
//         //         ? "Item Summary"
//         //         : "Ledger Details"}
//         //     </button>
//         //   ))}
//         // </div>

//         // {/* ---------------- Vendor Summary ---------------- */}
//         // {view === "VENDOR" &&
//         //   Object.entries(vendorSummary).map(([vendor, items]) => (
//         //     <div key={vendor} className="border rounded-xl p-4">
//         //       <h2 className="font-semibold mb-3">{vendor}</h2>

//         //       <table className="w-full text-sm">
//         //         <thead className="bg-gray-100">
//         //           <tr>
//         //             <th className="p-2 text-left">Item</th>
//         //             <th className="p-2 text-left">Total Qty</th>
//         //             <th className="p-2 text-right">Total Spend</th>
//         //           </tr>
//         //         </thead>
//         //         <tbody>
//         //           {Object.entries(items).map(([item, d]) => (
//         //             <tr key={item}>
//         //               <td className="p-2">{item}</td>
//         //               <td className="p-2">
//         //                 {d.qty} {d.unit}
//         //               </td>
//         //               <td className="p-2 text-right text-red-600">
//         //                 ₹{d.spent.toFixed(2)}
//         //               </td>
//         //             </tr>
//         //           ))}
//         //         </tbody>
//         //       </table>
//         //     </div>
//         //   ))}

//         // {/* ---------------- Item Summary ---------------- */}
//         // {view === "ITEM" && (
//         //   <table className="w-full border rounded-xl text-sm">
//         //     <thead className="bg-gray-100">
//         //       <tr>
//         //         <th className="p-3 text-left">Item</th>
//         //         <th className="p-3 text-left">Total Quantity</th>
//         //         <th className="p-3 text-right">Total Spend</th>
//         //       </tr>
//         //     </thead>
//         //     <tbody>
//         //       {Object.entries(itemSummary).map(([item, d]) => (
//         //         <tr key={item}>
//         //           <td className="p-3">{item}</td>
//         //           <td className="p-3">
//         //             {d.qty} {d.unit}
//         //           </td>
//         //           <td className="p-3 text-right text-red-600">
//         //             ₹{d.spent.toFixed(2)}
//         //           </td>
//         //         </tr>
//         //       ))}
//         //     </tbody>
//         //   </table>
//         // )}

//         // {/* ---------------- Ledger ---------------- */}
//         // {view === "LEDGER" && (
//         //   <table className="w-full border rounded-xl text-sm">
//         //     <thead className="bg-gray-100">
//         //       <tr>
//         //         <th className="p-3">Date</th>
//         //         <th className="p-3">Vendor</th>
//         //         <th className="p-3">Item</th>
//         //         <th className="p-3">Qty</th>
//         //         <th className="p-3 text-right">Spent</th>
//         //       </tr>
//         //     </thead>
//         //     <tbody>
//         //       {ledger.map((l, i) => (
//         //         <tr key={i}>
//         //           <td className="p-3">
//         //             {new Date(l.date).toLocaleDateString()}
//         //           </td>
//         //           <td className="p-3">{l.vendor}</td>
//         //           <td className="p-3">{l.item}</td>
//         //           <td className="p-3">{l.quantity}</td>
//         //           <td className="p-3 text-right text-red-600">
//         //             ₹{Number(l.spent).toFixed(2)}
//         //           </td>
//         //         </tr>
//         //       ))}
//         //     </tbody>
//         //   </table>
// //         )}
// //       </div>
// //     </div>
// //   );
// // }

// import { useEffect, useMemo, useState } from "react";
// import axiosInstance from "../apis/axiosInstance";

// /* ---------------- Small UI Card ---------------- */

// function StatCard({ label, value = 0, color = "gray" }) {
//   const map = {
//     blue: "bg-blue-50 border-blue-200 text-blue-800",
//     red: "bg-red-50 border-red-200 text-red-800",
//     green: "bg-green-50 border-green-200 text-green-800",
//     purple: "bg-purple-50 border-purple-200 text-purple-800",
//     gray: "bg-gray-50 border-gray-200 text-gray-800",
//   };

//   return (
//     <div className={`border rounded-xl p-4 ${map[color]}`}>
//       <p className="text-sm opacity-80">{label}</p>
//       <p className="text-2xl font-bold">
//         ₹{Number(value || 0).toFixed(2)}
//       </p>
//     </div>
//   );
// }

// /* ---------------- MAIN PAGE ---------------- */

// function ProjectLedger() {
//   const [tenders, setTenders] = useState([]);
//   const [vendors, setVendors] = useState([]);
//   const [items, setItems] = useState([]);

//   const [filters, setFilters] = useState({
//     tenderId: "",
//     vendorId: "",
//     itemId: "",
//   });

//   const [project, setProject] = useState({
//     id: null,
//     name: "All Projects",
//     budget: 0,
//     totalSpent: 0,
//     remainingBudget: 0,
//   });

//   const [filtered, setFiltered] = useState({
//     spent: 0,
//     transactionCount: 0,
//   });

//   const [ledger, setLedger] = useState([]);
//   const [loading, setLoading] = useState(false);

//   /* ---------------- Load Dropdown Data ---------------- */

//   useEffect(() => {
//     axiosInstance.get("/tender").then(res => setTenders(res.data || []));
//     axiosInstance.get("/contact").then(res =>
//       setVendors((res.data || []).filter(v => v.contactType === "Vendor"))
//     );
//     axiosInstance.get("/item").then(res => setItems(res.data || []));
//   }, []);

//   /* ---------------- Load Ledger ---------------- */

//   const loadLedger = async () => {
//     try {
//       setLoading(true);

//       const params = {};
//       if (filters.tenderId) params.tenderId = filters.tenderId;
//       if (filters.vendorId) params.vendorId = filters.vendorId;
//       if (filters.itemId) params.itemId = filters.itemId;

//       const res = await axiosInstance.get("/ledger/project", { params });

//       setProject(res.data.project);
//       setFiltered(res.data.filtered);
//       setLedger(res.data.ledger || []);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadLedger(); // load ALL by default
//   }, []);

//   /* ---------------- Vendor → Item Quantity Summary ---------------- */

//   const vendorItemSummary = useMemo(() => {
//     const map = {};

//     ledger.forEach(l => {
//       if (!l.vendor || !l.item || !l.quantity) return;

//       const [qtyStr, unit] = l.quantity.split(" ");
//       const qty = Number(qtyStr || 0);

//       if (!map[l.vendor]) map[l.vendor] = {};
//       if (!map[l.vendor][l.item]) {
//         map[l.vendor][l.item] = {
//           qty: 0,
//           unit,
//           spent: 0,
//         };
//       }

//       map[l.vendor][l.item].qty += qty;
//       map[l.vendor][l.item].spent += Number(l.spent || 0);
//     });

//     return map;
//   }, [ledger]);

//   /* ---------------- Item-wise Summary ---------------- */

//   const itemSummary = useMemo(() => {
//     const map = {};

//     ledger.forEach(l => {
//       if (!l.item || !l.quantity) return;

//       const [qtyStr, unit] = l.quantity.split(" ");
//       const qty = Number(qtyStr || 0);

//       if (!map[l.item]) {
//         map[l.item] = {
//           qty: 0,
//           unit,
//           spent: 0,
//         };
//       }

//       map[l.item].qty += qty;
//       map[l.item].spent += Number(l.spent || 0);
//     });

//     return map;
//   }, [ledger]);

//   return (
//     <div className="min-h-screen bg-gray-100 p-6">
//       <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-10">

//         {/* Header */}
//         <div>
//           <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
//           <p className="text-sm text-gray-500">
//             Budget vs expenditure & material tracking
//           </p>
//         </div>

//         {/* Filters */}
//         <div className="grid md:grid-cols-4 gap-4">
//           <select
//             className="border rounded-lg p-2"
//             value={filters.tenderId}
//             onChange={e => setFilters({ ...filters, tenderId: e.target.value })}
//           >
//             <option value="">All Projects</option>
//             {tenders.map(t => (
//               <option key={t._id} value={t._id}>{t.workName}</option>
//             ))}
//           </select>

//           <select
//             className="border rounded-lg p-2"
//             value={filters.vendorId}
//             onChange={e => setFilters({ ...filters, vendorId: e.target.value })}
//           >
//             <option value="">All Vendors</option>
//             {vendors.map(v => (
//               <option key={v._id} value={v._id}>{v.name}</option>
//             ))}
//           </select>

//           <select
//             className="border rounded-lg p-2"
//             value={filters.itemId}
//             onChange={e => setFilters({ ...filters, itemId: e.target.value })}
//           >
//             <option value="">All Items</option>
//             {items.map(i => (
//               <option key={i._id} value={i._id}>{i.itemName}</option>
//             ))}
//           </select>

//           <button
//             onClick={loadLedger}
//             className="bg-blue-600 text-white rounded-lg"
//           >
//             Apply Filters
//           </button>
//         </div>

//         {/* Project Summary (ABSOLUTE) */}
//         <div>
//           <h2 className="font-semibold mb-3">
//             Project Summary
//             <span className="text-sm text-gray-500 ml-2">
//               ({project.name})
//             </span>
//           </h2>

//           <div className="grid md:grid-cols-3 gap-4">
//             <StatCard label="Project Budget" value={project.budget} color="blue" />
//             <StatCard label="Total Project Spend" value={project.totalSpent} color="red" />
//             <StatCard label="Remaining Budget" value={project.remainingBudget} color="green" />
//           </div>
//         </div>

//         {/* Filtered Insights */}
//         <div>
//           <h2 className="font-semibold mb-3">Filtered Insights</h2>

//           <div className="grid md:grid-cols-2 gap-4">
//             <StatCard label="Filtered Spend" value={filtered.spent} color="purple" />
//             <div className="border rounded-xl p-4 bg-gray-50">
//               <p className="text-sm text-gray-600">Transactions</p>
//               <p className="text-2xl font-bold">{filtered.transactionCount}</p>
//             </div>
//           </div>
//         </div>

//         {/* Vendor-wise Item Quantity */}
//         {Object.keys(vendorItemSummary).length > 0 && (
//           <div>
//             <h2 className="font-semibold mb-4">Vendor-wise Item Consumption</h2>

//             <div className="space-y-6">
//               {Object.entries(vendorItemSummary).map(([vendor, items]) => (
//                 <div key={vendor} className="border rounded-xl p-4 bg-gray-50">
//                   <h3 className="font-semibold mb-2">{vendor}</h3>

//                   <table className="w-full text-sm">
//                     <thead className="bg-gray-100">
//                       <tr>
//                         <th className="p-2 text-left">Item</th>
//                         <th className="p-2 text-left">Total Qty</th>
//                         <th className="p-2 text-right">Spent</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {Object.entries(items).map(([item, d]) => (
//                         <tr key={item}>
//                           <td className="p-2">{item}</td>
//                           <td className="p-2">{d.qty} {d.unit}</td>
//                           <td className="p-2 text-right text-red-600">
//                             ₹{d.spent.toFixed(2)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Ledger Table */}
//         <div>
//           <h2 className="font-semibold mb-3">Ledger Entries</h2>

//           {loading && <p className="text-center text-gray-500">Loading…</p>}

//           {!loading && ledger.length === 0 && (
//             <p className="text-center text-gray-400">No transactions found</p>
//           )}

//           {!loading && ledger.length > 0 && (
//             <div className="overflow-x-auto">
//               <table className="w-full border rounded-xl text-sm">
//                 <thead className="bg-gray-100">
//                   <tr>
//                     <th className="p-3 text-left">Date</th>
//                     <th className="p-3 text-left">Project</th>
//                     <th className="p-3 text-left">Vendor</th>
//                     <th className="p-3 text-left">Item</th>
//                     <th className="p-3 text-left">Quantity</th>
//                     <th className="p-3 text-right">Spent</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y">
//                   {ledger.map((l, idx) => (
//                     <tr key={idx}>
//                       <td className="p-3">{new Date(l.date).toLocaleDateString()}</td>
//                       <td className="p-3">{l.project}</td>
//                       <td className="p-3">{l.vendor}</td>
//                       <td className="p-3">{l.item}</td>
//                       <td className="p-3">{l.quantity}</td>
//                       <td className="p-3 text-right text-red-600">
//                         ₹{Number(l.spent).toFixed(2)}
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

// export default ProjectLedger;

import { useEffect, useMemo, useState } from "react";
import axiosInstance from "../apis/axiosInstance";

/* ---------------- Stat Card ---------------- */

function StatCard({ label, value = 0, color = "gray" }) {
  const map = {
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    red: "bg-red-50 border-red-200 text-red-800",
    green: "bg-green-50 border-green-200 text-green-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
    gray: "bg-gray-50 border-gray-200 text-gray-800",
  };

  return (
    <div className={`border rounded-xl p-4 ${map[color]}`}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="text-2xl font-bold">₹{Number(value || 0).toFixed(2)}</p>
    </div>
  );
}

/* ---------------- MAIN PAGE ---------------- */

function ProjectLedger() {
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  const [filters, setFilters] = useState({
    tenderId: "",
    vendorId: "",
    itemId: "",
  });

  const [view, setView] = useState("VENDOR"); // VENDOR | ITEM | LEDGER

  const [project, setProject] = useState({
    id: null,
    name: "All Projects",
    budget: 0,
    totalSpent: 0,
    remainingBudget: 0,
  });

  const [filtered, setFiltered] = useState({
    spent: 0,
    transactionCount: 0,
  });

  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- Load Dropdowns ---------------- */

  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data || []));
    axiosInstance
      .get("/contact")
      .then((res) =>
        setVendors((res.data || []).filter((v) => v.contactType === "Vendor"))
      );
    axiosInstance.get("/item").then((res) => setItems(res.data || []));
  }, []);

  /* ---------------- Load Ledger ---------------- */

  const loadLedger = async () => {
    try {
      setLoading(true);

      const params = {};
      if (filters.tenderId) params.tenderId = filters.tenderId;
      if (filters.vendorId) params.vendorId = filters.vendorId;
      if (filters.itemId) params.itemId = filters.itemId;

      const res = await axiosInstance.get("/ledger/project", { params });

      setProject(res.data.project);
      setFiltered(res.data.filtered);
      setLedger(res.data.ledger || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, []);

  /* ---------------- Vendor → Item Summary ---------------- */

  const vendorSummary = useMemo(() => {
    const map = {};

    ledger.forEach((l) => {
      if (!l.vendor || !l.item || !l.quantity) return;

      const [qtyStr, unit] = l.quantity.split(" ");
      const qty = Number(qtyStr || 0);

      if (!map[l.vendor]) map[l.vendor] = {};
      if (!map[l.vendor][l.item]) {
        map[l.vendor][l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.vendor][l.item].qty += qty;
      map[l.vendor][l.item].spent += Number(l.spent || 0);
    });

    return map;
  }, [ledger]);

  /* ---------------- Item Summary ---------------- */

  const itemSummary = useMemo(() => {
    const map = {};

    ledger.forEach((l) => {
      if (!l.item || !l.quantity) return;

      const [qtyStr, unit] = l.quantity.split(" ");
      const qty = Number(qtyStr || 0);

      if (!map[l.item]) {
        map[l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.item].qty += qty;
      map[l.item].spent += Number(l.spent || 0);
    });

    return map;
  }, [ledger]);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-6 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold">Project Cost Ledger</h1>
          <p className="text-sm text-gray-500">
            Budget vs expenditure & material tracking
          </p>
        </div>

        {/* Filters */}
        <div className="grid md:grid-cols-4 gap-4">
          <select
            className="border rounded-lg p-2"
            value={filters.tenderId}
            onChange={(e) =>
              setFilters({ ...filters, tenderId: e.target.value })
            }
          >
            <option value="">All Projects</option>
            {tenders.map((t) => (
              <option key={t._id} value={t._id}>
                {t.workName}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg p-2"
            value={filters.vendorId}
            onChange={(e) =>
              setFilters({ ...filters, vendorId: e.target.value })
            }
          >
            <option value="">All Vendors</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg p-2"
            value={filters.itemId}
            onChange={(e) => setFilters({ ...filters, itemId: e.target.value })}
          >
            <option value="">All Items</option>
            {items.map((i) => (
              <option key={i._id} value={i._id}>
                {i.itemName}
              </option>
            ))}
          </select>

          <button
            onClick={loadLedger}
            className="bg-blue-600 text-white rounded-lg"
          >
            Apply Filters
          </button>
        </div>

        {/* Project Summary */}
        <div>
          <h2 className="font-semibold mb-3">
            Project Summary ({project.name})
          </h2>

          <div className="grid md:grid-cols-3 gap-4">
            <StatCard
              label="Project Budget"
              value={project.budget}
              color="blue"
            />
            <StatCard
              label="Total Project Spend"
              value={project.totalSpent}
              color="red"
            />
            <StatCard
              label="Remaining Budget"
              value={project.remainingBudget}
              color="green"
            />
          </div>
        </div>
        <div>
          <h2 className="font-semibold mb-3">Filtered Insights</h2>

          <div className="grid md:grid-cols-2 gap-4">
            <StatCard
              label="Filtered Spend"
              value={filtered.spent}
              color="purple"
            />
            <div className="border rounded-xl p-4 bg-gray-50">
              <p className="text-sm text-gray-600">Transactions</p>
              <p className="text-2xl font-bold">{filtered.transactionCount}</p>
            </div>
          </div>
        </div>

        {/* View Switch */}
        <div className="flex gap-3">
          {["VENDOR", "ITEM", "LEDGER"].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-2 rounded-lg border ${
                view === v ? "bg-blue-600 text-white" : "bg-white text-gray-700"
              }`}
            >
              {v === "VENDOR"
                ? "Vendor Summary"
                : v === "ITEM"
                ? "Item Summary"
                : "Ledger Details"}
            </button>
          ))}
        </div>

        {/* Vendor Summary */}
        {view === "VENDOR" &&
          Object.entries(vendorSummary).map(([vendor, items]) => (
            <div key={vendor} className="border rounded-xl p-4">
              <h2 className="font-semibold mb-3">{vendor}</h2>

              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-2 text-left">Item</th>
                    <th className="p-2">Total Qty</th>
                    <th className="p-2 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(items).map(([item, d]) => (
                    <tr key={item}>
                      <td className="p-2">{item}</td>
                      <td className="p-2">
                        {d.qty} {d.unit}
                      </td>
                      <td className="p-2 text-right text-red-600">
                        ₹{d.spent.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Item Summary */}
        {view === "ITEM" && (
          <table className="w-full border rounded-xl text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Total Quantity</th>
                <th className="p-3 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(itemSummary).map(([item, d]) => (
                <tr key={item}>
                  <td className="p-3">{item}</td>
                  <td className="p-3">
                    {d.qty} {d.unit}
                  </td>
                  <td className="p-3 text-right text-red-600">
                    ₹{d.spent.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Ledger */}
        {view === "LEDGER" && (
          <table className="w-full border rounded-xl text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Vendor</th>
                <th className="p-3">Item</th>
                <th className="p-3">Qty</th>
                <th className="p-3 text-right">Spent</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((l, i) => (
                <tr key={i}>
                  <td className="p-3">
                    {new Date(l.date).toLocaleDateString()}
                  </td>
                  <td className="p-3">{l.vendor}</td>
                  <td className="p-3">{l.item}</td>
                  <td className="p-3">{l.quantity}</td>
                  <td className="p-3 text-right text-red-600">
                    ₹{Number(l.spent).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ProjectLedger;

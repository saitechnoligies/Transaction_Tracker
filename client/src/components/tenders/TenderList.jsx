// import { useEffect, useState } from "react";
// import axiosInstance from "../../apis/axiosInstance";

// function TenderList() {
//   const [tenders, setTenders] = useState([]);

//   useEffect(() => {
//     axiosInstance.get("/tender").then((res) => setTenders(res.data));
//   }, []);

//   const markCompleted = async (id) => {
//     if (!confirm("Mark this tender as completed?")) return;

//     await axiosInstance.patch(`/tender/${id}/complete`);
//     setTenders((prev) =>
//       prev.map((t) =>
//         t._id === id ? { ...t, status: "COMPLETED" } : t
//       )
//     );
//   };

//   return (
//     <div className="p-6 bg-gray-100 min-h-screen">
//       <div className="bg-white rounded-xl shadow p-6">
//         <h1 className="text-xl font-semibold mb-4">Tenders</h1>

//         <table className="w-full">
//           <thead>
//             <tr className="text-left bg-gray-50">
//               <th className="p-3">Work</th>
//               <th className="p-3">Value</th>
//               <th className="p-3">Status</th>
//               <th className="p-3">Action</th>
//             </tr>
//           </thead>
//           <tbody>
//             {tenders.map((t) => (
//               <tr key={t._id} className="border-t">
//                 <td className="p-3">{t.workName}</td>
//                 <td className="p-3">₹ {t.workValue}</td>
//                 <td className="p-3">
//                   <span
//                     className={`px-2 py-1 rounded text-xs ${
//                       t.status === "ACTIVE"
//                         ? "bg-blue-100 text-blue-700"
//                         : "bg-green-100 text-green-700"
//                     }`}
//                   >
//                     {t.status}
//                   </span>
//                 </td>
//                 <td className="p-3">
//                   {t.status === "ACTIVE" && (
//                     <button
//                       onClick={() => markCompleted(t._id)}
//                       className="text-green-600 hover:underline"
//                     >
//                       Mark Completed
//                     </button>
//                   )}
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }

// export default TenderList;



import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function TenderList() {
  const [tenders, setTenders] = useState([]);

  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data));
  }, []);

  const markCompleted = async (id) => {
    if (!window.confirm("Mark this tender as completed?")) return;

    await axiosInstance.patch(`/tender/${id}/complete`);
    setTenders((prev) =>
      prev.map((t) =>
        t._id === id ? { ...t, status: "COMPLETED" } : t
      )
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <div className="flex justify-between mb-6">
          <h1 className="text-2xl font-semibold">Tenders</h1>
          <Link
            to="/tenders/new"
            className="px-5 py-2 bg-blue-600 text-white rounded-lg"
          >
            + Add Tender
          </Link>
        </div>

        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left">Work</th>
              <th className="p-3">Value</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {tenders.map((t) => (
              <tr key={t._id} className="border-t">
                <td className="p-3">{t.workName}</td>
                <td className="p-3 text-center">₹ {t.workValue}</td>
                <td className="p-3 text-center">
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      t.status === "ACTIVE"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="p-3 flex gap-3 justify-center">
                  <Link
                    to={`/tenders/${t._id}`}
                    className="text-blue-600"
                  >
                    View
                  </Link>

                  <Link
                    to={`/tenders/${t._id}/edit`}
                    className="text-green-600"
                  >
                    Edit
                  </Link>

                  {t.status === "ACTIVE" && (
                    <button
                      onClick={() => markCompleted(t._id)}
                      className="text-purple-600"
                    >
                      Complete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TenderList;

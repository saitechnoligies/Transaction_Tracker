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

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      // "Delete this payment?\n\nThis will reverse all allocations.",
      "Delete this payment?",
    );

    if (!confirmDelete) return;

    try {
      await axiosInstance.delete(`/transaction/credit/${id}`);

      setCredits((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment");
    }
  };

  const handleReceipt = async (id) => {
    try {
      const { data } = await axiosInstance.get(
        `/transaction/credit/${id}/receipt`,
        {
          responseType: "blob",
        },
      );

      const pdfUrl = URL.createObjectURL(data);

      const newTab = window.open(pdfUrl, "_blank");

      if (!newTab) {
        alert("Please allow pop-ups to view the receipt.");
      }

      // Release memory after a minute
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
    } catch (err) {
      console.error(err);
      alert("Unable to open receipt.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white max-w-6xl mx-auto rounded-2xl shadow-xl p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <h1 className="text-xl sm:text-2xl font-semibold">Vendor Payments</h1>

          <button
            onClick={() => navigate("/transactions/credit")}
            className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            + Add Payment
          </button>
        </div>

        {/* Skeleton */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-50 p-4 rounded-xl border">
                <div className="h-4 bg-gray-300 rounded w-1/3 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && credits.length === 0 && (
          <p className="text-center text-gray-400">No payments recorded</p>
        )}

        {/* Data */}
        {!loading && credits.length > 0 && (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {credits.map((c) => (
                <div
                  key={c._id}
                  className="border rounded-xl p-4 bg-gray-50 shadow-sm"
                >
                  <p className="text-xs text-gray-500">
                    {new Date(c.paymentDate).toLocaleDateString()}
                  </p>

                  <h2 className="font-semibold mt-1 wrap-break-word">
                    {c.vendorId?.name || "—"}
                  </h2>

                  <p className="text-sm mt-1">Mode: {c.paymentMode}</p>

                  <p className="text-green-700 font-semibold mt-2">
                    ₹{Number(c.totalPaidAmount).toFixed(2)}
                  </p>

                  <div className="flex gap-3 mt-3">
                    <button
                      onClick={() => navigate(`/transactions/credit/${c._id}`)}
                      className="text-blue-600 text-sm"
                    >
                      View
                    </button>
                    <button
                      onClick={() => {
                        if (c.isInstant) {
                          alert(
                            "This payment cannot be edited because it was created from an instant transaction.",
                          );
                          return;
                        }
                        navigate(`/transactions/credit/edit/${c._id}`);
                      }}
                      disabled={c.isInstant}
                      className={`text-sm ${
                        c.isInstant
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-yellow-600"
                      }`}
                    >
                      Edit
                    </button>

                    {/* <a
                      href={`${import.meta.env.VITE_API_URL}/transaction/credit/${c._id}/receipt`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-green-600 text-sm"
                    >
                      Receipt
                    </a> */}

                    <button
                      onClick={() => handleReceipt(c._id)}
                      className="text-green-600 text-sm"
                    >
                      Receipt
                    </button>

                    <button
                      onClick={() => {
                        if (c.isInstant) {
                          alert(
                            "This payment cannot be deleted because it was created from an instant transaction.",
                          );
                          return;
                        }
                        handleDelete(c._id);
                      }}
                      disabled={c.isInstant}
                      className={`text-sm ${
                        c.isInstant
                          ? "text-gray-400 cursor-not-allowed"
                          : "text-red-600"
                      }`}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 🖥 Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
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
                      <td className="p-3 whitespace-nowrap">
                        {new Date(c.paymentDate).toLocaleDateString()}
                      </td>

                      <td className="p-3 font-medium wrap-break-word">
                        {c.vendorId?.name || "—"}
                      </td>

                      <td className="p-3">{c.paymentMode}</td>

                      <td className="p-3 text-right font-semibold text-green-700">
                        ₹{Number(c.totalPaidAmount).toFixed(2)}
                      </td>

                      <td className="p-3 text-center space-x-2">
                        <button
                          onClick={() =>
                            navigate(`/transactions/credit/${c._id}`)
                          }
                          className="px-3 py-1 text-sm border rounded-lg text-blue-600 hover:bg-blue-50"
                        >
                          View
                        </button>

                        <button
                          onClick={() => {
                            if (c.isInstant) {
                              alert(
                                "This payment cannot be edited because it was created from an instant transaction.",
                              );
                              return;
                            }
                            navigate(`/transactions/credit/edit/${c._id}`);
                          }}
                          disabled={c.isInstant}
                          className={`px-3 py-1 text-sm border rounded-lg ${
                            c.isInstant
                              ? "text-gray-400 cursor-not-allowed"
                              : "text-yellow-600 hover:bg-yellow-50"
                          }`}
                        >
                          Edit
                        </button>

                        {/* <a
                          href={`${import.meta.env.VITE_API_URL}/transaction/credit/${c._id}/receipt`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 text-sm border rounded-lg text-green-600 hover:bg-green-50"
                        >
                          Receipt
                        </a> */}

                        <button
                          onClick={() => handleReceipt(c._id)}
                          className="px-3 py-1 text-sm border rounded-lg text-green-600 hover:bg-green-50"
                        >
                          Receipt
                        </button>

                        <button
                          onClick={() => {
                            if (c.isInstant) {
                              alert(
                                "This payment cannot be deleted because it was created from an instant transaction.",
                              );
                              return;
                            }
                            handleDelete(c._id);
                          }}
                          disabled={c.isInstant}
                          className={`px-3 py-1 text-sm border rounded-lg ${
                            c.isInstant
                              ? "text-gray-400 cursor-not-allowed"
                              : "text-red-600 hover:bg-red-50"
                          }`}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default CreditTransactionList;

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

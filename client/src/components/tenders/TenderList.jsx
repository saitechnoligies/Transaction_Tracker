import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function TenderList() {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get("/tender")
      .then((res) => setTenders(res.data))
      .finally(() => setLoading(false));
  }, []);

  const markCompleted = async (id) => {
    if (!window.confirm("Mark this tender as completed?")) return;

    await axiosInstance.patch(`/tender/${id}/complete`);
    setTenders((prev) =>
      prev.map((t) => (t._id === id ? { ...t, status: "COMPLETED" } : t)),
    );
  };

  const reopenTender = async (id) => {
    if (!window.confirm("Reopen this tender?")) return;

    try {
      await axiosInstance.patch(`/tender/${id}/reopen`);

      setTenders((prev) =>
        prev.map((t) => (t._id === id ? { ...t, status: "ACTIVE" } : t)),
      );
    } catch (err) {
      alert("Failed to reopen tender");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold">Tenders</h1>

          <Link
            to="/tenders/new"
            className="w-full sm:w-auto text-center px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Tender
          </Link>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-50 p-4 rounded-xl border">
                <div className="h-4 bg-gray-300 rounded w-1/3 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {tenders.map((t) => (
                <div
                  key={t._id}
                  className="border rounded-xl p-4 shadow-sm bg-gray-50"
                >
                  <h2 className="font-semibold wrap-break-word">
                    {t.workName}
                  </h2>

                  <p className="text-sm text-gray-600 mt-1">₹ {t.workValue}</p>

                  <span
                    className={`inline-block mt-2 px-2 py-1 rounded text-xs ${
                      t.status === "ACTIVE"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {t.status}
                  </span>

                  <div className="flex flex-wrap gap-4 mt-3 text-sm">
                    <Link to={`/tenders/${t._id}`} className="text-blue-600">
                      View
                    </Link>

                    {t.status === "ACTIVE" && (
                      <Link
                        to={`/tenders/${t._id}/edit`}
                        className="text-green-600"
                      >
                        Edit
                      </Link>
                    )}

                    {t.status === "ACTIVE" && (
                      <button
                        onClick={() => markCompleted(t._id)}
                        className="text-purple-600"
                      >
                        Complete
                      </button>
                    )}

                    {t.status === "COMPLETED" && (
                      <button
                        onClick={() => reopenTender(t._id)}
                        className="text-orange-600"
                      >
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* 🖥 Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 text-left">Work</th>
                    <th className="p-3 text-center">Value</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {tenders.map((t) => (
                    <tr key={t._id} className="border-t">
                      <td className="p-3 wrap-break-word">{t.workName}</td>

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

                        {t.status === "ACTIVE" && (
                          <Link
                            to={`/tenders/${t._id}/edit`}
                            className="text-green-600"
                          >
                            Edit
                          </Link>
                        )}

                        {t.status === "ACTIVE" && (
                          <button
                            onClick={() => markCompleted(t._id)}
                            className="text-purple-600"
                          >
                            Complete
                          </button>
                        )}

                        {t.status === "COMPLETED" && (
                          <button
                            onClick={() => reopenTender(t._id)}
                            className="text-orange-600"
                          >
                            Reopen
                          </button>
                        )}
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

export default TenderList;

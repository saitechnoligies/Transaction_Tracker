const InfoCard = ({ label, value }) => (
  <div className="bg-gray-50 p-4 rounded-lg">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="font-medium wrap-break-word">{value || "-"}</p>
  </div>
);

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import { formatAmount } from "../../utils/money";

function ViewTender() {
  const { id } = useParams();
  const [tender, setTender] = useState(null);

  useEffect(() => {
    axiosInstance.get(`/tender/${id}`).then((res) => setTender(res.data));
  }, [id]);

  const handleComplete = async () => {
    if (!window.confirm("Mark this tender as completed?")) return;

    try {
      const res = await axiosInstance.patch(`/tender/${id}/complete`);
      setTender(res.data);
    } catch {
      alert("Failed to complete tender");
    }
  };

  const handleReopen = async () => {
    if (!window.confirm("Reopen this tender?")) return;

    try {
      const res = await axiosInstance.patch(`/tender/${id}/reopen`);
      setTender(res.data);
    } catch {
      alert("Failed to reopen tender");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-4 sm:p-6">
        {!tender ? (
          /* Skeleton */
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-300 rounded w-1/2"></div>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded w-2/3"></div>
            ))}
            <div className="h-8 bg-gray-300 rounded w-32 mt-6"></div>
          </div>
        ) : (
          <>
            <h1 className="text-xl sm:text-2xl font-semibold mb-6 wrap-break-word">
              {tender.workName}
            </h1>

            {/* Tender Information */}
            <h2 className="text-lg font-semibold mt-4 mb-3 text-gray-700">
              Tender Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-800">
              <InfoCard label="Department" value={tender.department} />
              <InfoCard label="Notice No" value={tender.tenderNoticeNo} />
              <InfoCard label="Work Name" value={tender.workName} />
              <InfoCard label="Place" value={tender.placeOfWork} />
              <InfoCard
                label="Tender Date"
                value={new Date(tender.tenderDate).toDateString()}
              />
              <InfoCard label="Tenderer Name" value={tender.tendererName} />
            </div>

            {/* Financial Details */}
            <h2 className="text-lg font-semibold mt-6 mb-3 text-gray-700">
              Financial Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <InfoCard
                label="Tender Value"
                value={tender.tenderValue != null ? `₹ ${formatAmount(tender.tenderValue)}` : "-"}
              />
              <InfoCard
                label="Tender %"
                value={`${tender.tenderPercentage} %`}
              />
              <InfoCard
                label="Work Value"
                value={tender.workValue != null ? `₹ ${formatAmount(tender.workValue)}` : "-"}
              />
              <InfoCard
                label="Balance"
                value={tender.balance != null ? `₹ ${formatAmount(tender.balance)}` : "-"}
              />
              <InfoCard
                label="EMD 1"
                value={tender.emd1 != null ? `₹ ${formatAmount(tender.emd1)}` : "-"}
              />
              <InfoCard
                label="EMD 1.5"
                value={tender.emd1_5 != null ? `₹ ${formatAmount(tender.emd1_5)}` : "-"}
              />
              <InfoCard
                label="FSD"
                value={tender.fsd != null ? `₹ ${formatAmount(tender.fsd)}` : "-"}
              />
            </div>

            {/* Additional Details */}
            <h2 className="text-lg font-semibold mt-6 mb-3 text-gray-700">
              Additional Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <InfoCard label="MBook No" value={tender.mbookNumber || "-"} />
              <InfoCard
                label="Cheque Measure Date"
                value={
                  tender.chequeMeasureDate
                    ? new Date(tender.chequeMeasureDate).toDateString()
                    : "-"
                }
              />
              <InfoCard
                label="Liability End"
                value={
                  tender.liabilityPeriodEnd
                    ? new Date(tender.liabilityPeriodEnd).toDateString()
                    : "-"
                }
              />
            </div>

            {/* Status */}
            <div className="mt-6">
              <p className="text-sm text-gray-500">Status</p>
              <span
                className={`inline-block mt-1 px-3 py-1 rounded text-xs font-medium ${
                  tender.status === "ACTIVE"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {tender.status}
              </span>
            </div>
            {tender.completedAt && (
  <p className="text-xs text-gray-500 mt-2">
    Completed on: {new Date(tender.completedAt).toDateString()}
  </p>
)}

            {/* Actions */}
            <div className="flex gap-4 mt-4">
              {tender.status === "ACTIVE" && (
                <button
                  onClick={handleComplete}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Complete Tender
                </button>
              )}

              {tender.status === "COMPLETED" && (
                <button
                  onClick={handleReopen}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
                >
                  Reopen Tender
                </button>
              )}
            </div>
            {/* Back Button */}
            <div className="flex justify-end mt-6">
              <Link
                to="/tenders"
                className="w-full sm:w-auto text-center px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
              >
                ← Back to Tenders
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ViewTender;

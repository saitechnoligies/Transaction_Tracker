import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewTender() {
  const { id } = useParams();
  const [tender, setTender] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/tender/${id}`)
      .then((res) => setTender(res.data));
  }, [id]);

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

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-800">

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Department</p>
                <p className="font-medium wrap-break-word">
                  {tender.department}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Notice No</p>
                <p className="font-medium wrap-break-word">
                  {tender.tenderNoticeNo}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Place</p>
                <p className="font-medium wrap-break-word">
                  {tender.placeOfWork}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Date</p>
                <p className="font-medium">
                  {new Date(tender.tenderDate).toDateString()}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Tender Value</p>
                <p className="font-medium">
                  ₹ {tender.tenderValue?.toLocaleString()}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Tender Percentage</p>
                <p className="font-medium">{tender.tenderPercentage} %</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Work Value</p>
                <p className="font-medium">
                  ₹ {tender.workValue?.toLocaleString()}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Balance</p>
                <p className="font-medium">
                  ₹ {tender.balance?.toLocaleString()}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Status</p>
                <span
                  className={`inline-block mt-1 px-2 py-1 rounded text-xs ${
                    tender.status === "ACTIVE"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {tender.status}
                </span>
              </div>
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

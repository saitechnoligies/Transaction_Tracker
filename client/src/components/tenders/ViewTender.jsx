import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewTender() {
  const { id } = useParams();
  const [tender, setTender] = useState(null);

  useEffect(() => {
    axiosInstance.get(`/tender/${id}`).then((res) => setTender(res.data));
  }, [id]);

  if (!tender) return <p className="p-6">Loading...</p>;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-4">
          {tender.workName}
        </h1>

        <div className="grid grid-cols-2 gap-4">
          <p><strong>Department:</strong> {tender.department}</p>
          <p><strong>Notice No:</strong> {tender.tenderNoticeNo}</p>
          <p><strong>Place:</strong> {tender.placeOfWork}</p>
          <p><strong>Date:</strong> {new Date(tender.tenderDate).toDateString()}</p>
          <p><strong>Value:</strong> ₹ {tender.workValue}</p>
          <p><strong>Status:</strong> {tender.status}</p>
        </div>

        <div className="flex justify-end mt-6">
          <Link to="/tenders" className="text-blue-600">
            ← Back to Tenders
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ViewTender;

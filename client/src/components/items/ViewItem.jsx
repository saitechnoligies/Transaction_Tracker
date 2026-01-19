import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewItem() {
  const { id } = useParams();
  const [item, setItem] = useState(null);

  useEffect(() => {
    axiosInstance.get(`/item/${id}`).then(res => setItem(res.data));
  }, [id]);

  if (!item) return <p className="p-6">Loading...</p>;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-6">

        <h1 className="text-2xl font-semibold mb-4">{item.itemName}</h1>

        <div className="grid grid-cols-2 gap-4 text-gray-700">
          <p><strong>Code:</strong> {item.itemCode}</p>
          <p><strong>Unit:</strong> {item.unit}</p>
          <p><strong>Price:</strong> ₹ {item.price}</p>
          <p><strong>Tax %:</strong> {item.taxPercentage}</p>
          <p><strong>Discount:</strong> {item.discount}</p>
        </div>

        <div className="flex justify-end mt-6">
          <Link to="/items" className="text-blue-600">
            ← Back to Items
          </Link>
        </div>

      </div>
    </div>
  );
}

export default ViewItem;

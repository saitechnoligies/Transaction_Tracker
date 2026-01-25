import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewItem() {
  const { id } = useParams();
  const [item, setItem] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/item/${id}`)
      .then(res => setItem(res.data));
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-4 sm:p-6">

        {!item ? (
          /* Skeleton */
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-300 rounded w-1/3"></div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded w-2/3"></div>
            ))}
            <div className="h-8 bg-gray-300 rounded w-32 mt-6"></div>
          </div>
        ) : (
          <>
            <h1 className="text-xl sm:text-2xl font-semibold mb-6 wrap-break-word">
              {item.itemName}
            </h1>

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-800">

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Code</p>
                <p className="font-medium wrap-break-word">
                  {item.itemCode}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Unit</p>
                <p className="font-medium">
                  {item.unit}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Price</p>
                <p className="font-medium">
                  ₹ {item.price}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Tax %</p>
                <p className="font-medium">
                  {item.taxPercentage ?? "-"}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Discount</p>
                <p className="font-medium">
                  {item.discount ?? "-"}
                </p>
              </div>

            </div>

            {/* Back Button */}
            <div className="flex justify-end mt-6">
              <Link
                to="/items"
                className="w-full sm:w-auto text-center px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
              >
                ← Back to Items
              </Link>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default ViewItem;

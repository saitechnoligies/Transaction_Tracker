import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ItemList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get("/item")
      .then(res => setItems(res.data))
      .finally(() => setLoading(false));
  }, []);

  const deleteItem = async (id) => {
    if (!window.confirm("Remove this item?")) return;

    await axiosInstance.delete(`/item/${id}`);
    setItems(prev => prev.filter(i => i._id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold">Items</h1>

          <Link
            to="/items/new"
            className="w-full sm:w-auto text-center px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Item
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
        ) : items.length === 0 ? (
          <p className="text-gray-500">No items found</p>
        ) : (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {items.map(item => (
                <div
                  key={item._id}
                  className="border rounded-xl p-4 shadow-sm bg-gray-50"
                >
                  <h2 className="font-semibold wrap-break-word">
                    {item.itemName}
                  </h2>

                  <p className="text-sm text-gray-600 mt-1 wrap-break-word">
                    Code: {item.itemCode}
                  </p>

                  <p className="text-sm text-gray-800 mt-1">
                    ₹ {item.price}
                  </p>

                  <div className="flex flex-wrap gap-4 mt-3 text-sm">
                    <Link
                      to={`/items/${item._id}`}
                      className="text-blue-600"
                    >
                      View
                    </Link>

                    <Link
                      to={`/items/${item._id}/edit`}
                      className="text-green-600"
                    >
                      Edit
                    </Link>

                    <button
                      onClick={() => deleteItem(item._id)}
                      className="text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 🖥 Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 text-left">Name</th>
                    <th className="p-3 text-center">Code</th>
                    <th className="p-3 text-center">Price</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map(item => (
                    <tr key={item._id} className="border-t">
                      <td className="p-3 wrap-break-word">
                        {item.itemName}
                      </td>

                      <td className="p-3 text-center wrap-break-word">
                        {item.itemCode}
                      </td>

                      <td className="p-3 text-center">
                        ₹ {item.price}
                      </td>

                      <td className="p-3 flex justify-center gap-4">
                        <Link
                          to={`/items/${item._id}`}
                          className="text-blue-600"
                        >
                          View
                        </Link>

                        <Link
                          to={`/items/${item._id}/edit`}
                          className="text-green-600"
                        >
                          Edit
                        </Link>

                        <button
                          onClick={() => deleteItem(item._id)}
                          className="text-red-600"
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

export default ItemList;

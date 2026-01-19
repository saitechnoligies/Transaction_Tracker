import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ItemList() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    axiosInstance.get("/item").then(res => setItems(res.data));
  }, []);

  const deleteItem = async (id) => {
    if (!confirm("Remove this item?")) return;
    await axiosInstance.delete(`/item/${id}`);
    setItems(prev => prev.filter(i => i._id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-6">

        <div className="flex justify-between mb-6">
          <h1 className="text-2xl font-semibold">Items</h1>
          <Link
            to="/items/new"
            className="px-5 py-2 bg-blue-600 text-white rounded-lg"
          >
            + Add Item
          </Link>
        </div>

        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left">Name</th>
              <th className="p-3">Code</th>
              <th className="p-3">Price</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {items.map(item => (
              <tr key={item._id} className="border-t">
                <td className="p-3">{item.itemName}</td>
                <td className="p-3 text-center">{item.itemCode}</td>
                <td className="p-3 text-center">₹ {item.price}</td>
                <td className="p-3 flex justify-center gap-4">
                  <Link to={`/items/${item._id}`} className="text-blue-600">
                    View
                  </Link>
                  <Link to={`/items/${item._id}/edit`} className="text-green-600">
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
    </div>
  );
}

export default ItemList;

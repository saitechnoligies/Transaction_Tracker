import { useEffect, useState } from "react";
import axiosInstance from "../../apis/axiosInstance";
import { Link } from "react-router-dom";

function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get("/contact")
      .then((res) => setContacts(res.data))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this contact?",
    );
    if (!confirmDelete) return;

    try {
      await axiosInstance.delete(`/contact/${id}`);

      // Remove from UI instantly
      setContacts((prev) => prev.filter((c) => c._id !== id));
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Failed to delete contact");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
            Contacts
          </h1>

          <Link
            to="/contacts/new"
            className="w-full sm:w-auto text-center px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            + Add Contact
          </Link>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="animate-pulse bg-gray-50 p-4 rounded-xl border"
              >
                <div className="h-4 bg-gray-300 rounded w-1/3 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <p className="text-gray-500">No contacts found</p>
        ) : (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {contacts.map((c) => (
                <div
                  key={c._id}
                  className="border rounded-xl p-4 shadow-sm bg-gray-50"
                >
                  <h2 className="font-semibold text-gray-800">
                    {c.name}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    Type: {c.contactType}
                  </p>
                  <p className="text-sm text-gray-600">
                    Phone: {c.phone}
                  </p>

                  <div className="flex gap-4 mt-3 text-sm">
                    <Link
                      to={`/contacts/${c._id}`}
                      className="text-blue-600 hover:underline"
                    >
                      View
                    </Link>
                    <Link
                      to={`/contacts/${c._id}/edit`}
                      className="text-green-600 hover:underline"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(c._id)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 🖥 Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="p-3">Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((c) => (
                    <tr key={c._id} className="border-t">
                      <td className="p-3">{c.name}</td>
                      <td className="p-3">{c.contactType}</td>
                      <td className="p-3">{c.phone}</td>
                      <td className="p-3 flex gap-3">
                        <Link
                          to={`/contacts/${c._id}`}
                          className="text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                        <Link
                          to={`/contacts/${c._id}/edit`}
                          className="text-green-600 hover:underline"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(c._id)}
                          className="text-red-600 hover:underline"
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

export default ContactList;

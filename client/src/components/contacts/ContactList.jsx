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

  if (loading) return <p className="p-6">Loading contacts...</p>;

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <div className="flex justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">Contacts</h1>
          <Link
            to="/contacts/new"
            className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            + Add Contact
          </Link>
        </div>

        {contacts.length === 0 ? (
          <p className="text-gray-500">No contacts found</p>
        ) : (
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ContactList;

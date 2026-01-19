import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewContact() {
  const { id } = useParams();
  const [contact, setContact] = useState(null);

  useEffect(() => {
    axiosInstance.get(`/contact/${id}`).then((res) => setContact(res.data));
  }, [id]);

  if (!contact) return <p className="p-6">Loading...</p>;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-4">{contact.name}</h1>

        <div className="grid grid-cols-2 gap-4 text-gray-700">
          <p><strong>Type:</strong> {contact.contactType}</p>
          <p><strong>Phone:</strong> {contact.phone}</p>
          <p><strong>Email:</strong> {contact.email || "-"}</p>
          <p><strong>GSTIN:</strong> {contact.gstin || "-"}</p>
          <p><strong>PAN:</strong> {contact.pan || "-"}</p>
          <p><strong>Aadhaar:</strong> {contact.aadhaar || "-"}</p>
        </div>

        <p className="mt-4"><strong>Address:</strong> {contact.address}</p>

        <div className="flex justify-end mt-6">
          <Link
            to="/contacts"
            className="px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
          >
            Back
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ViewContact;

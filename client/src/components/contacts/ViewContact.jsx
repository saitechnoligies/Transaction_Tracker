import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewContact() {
  const { id } = useParams();
  const [contact, setContact] = useState(null);

  useEffect(() => {
    axiosInstance.get(`/contact/${id}`).then((res) => setContact(res.data));
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white max-w-3xl w-full rounded-2xl shadow-xl p-4 sm:p-6">
        {!contact ? (
          /* Skeleton */
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-300 rounded w-1/3"></div>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded w-1/2"></div>
            ))}
            <div className="h-10 bg-gray-300 rounded w-24 mt-6"></div>
          </div>
        ) : (
          <>
            <h1 className="text-xl sm:text-2xl font-semibold mb-6 text-gray-800">
              {contact.name}
            </h1>

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-700">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Type</p>
                <p className="font-medium">{contact.contactType}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Phone</p>
                <p className="font-medium">{contact.phone}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium wrap-break-word text-sm sm:text-base">
                  {contact.email || "-"}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">GSTIN</p>
                <p className="font-medium">{contact.gstin || "-"}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">PAN</p>
                <p className="font-medium">{contact.pan || "-"}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Aadhaar</p>
                <p className="font-medium">{contact.aadhaar || "-"}</p>
              </div>
            </div>

            {/* Address & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-gray-700">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Address</p>
                <p className="font-medium">{contact.address || "-"}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Notes</p>
                <p className="font-medium">{contact.notes || "-"}</p>
              </div>
            </div>

            {/* Action */}
            <div className="flex justify-end mt-6">
              <Link
                to="/contacts"
                className="w-full sm:w-auto text-center px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
              >
                Back
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ViewContact;

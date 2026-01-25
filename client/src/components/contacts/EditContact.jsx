import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function EditContact() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    axiosInstance
      .get(`/contact/${id}`)
      .then((res) => {
        Object.entries(res.data).forEach(([key, value]) =>
          setValue(key, value)
        );
      })
      .finally(() => setLoading(false));
  }, [id, setValue]);

  async function onSubmit(data) {
    await axiosInstance.put(`/contact/${id}`, data);
    alert("✅ Contact updated");
    navigate("/contacts");
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white max-w-4xl w-full rounded-2xl shadow-xl p-4 sm:p-6">

        <h1 className="text-xl sm:text-2xl font-semibold mb-6">
          Edit Contact
        </h1>

        {loading ? (
          /* Skeleton */
          <div className="space-y-4 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 bg-gray-300 rounded w-1/4"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            ))}
            <div className="flex gap-4 pt-4">
              <div className="h-10 w-24 bg-gray-300 rounded"></div>
              <div className="h-10 w-28 bg-gray-300 rounded"></div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input
                label="Name"
                name="name"
                required
                register={register}
                errors={errors}
              />

              <Select
                label="Contact Type"
                name="contactType"
                options={["Vendor", "Client", "Contractor"]}
                register={register}
                errors={errors}
                required
              />

              <Input
                label="Phone"
                name="phone"
                required
                register={register}
                errors={errors}
              />

              <Input
                label="Email"
                name="email"
                register={register}
                errors={errors}
              />
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/contacts")}
                className="w-full sm:w-auto px-6 py-2 border rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? "Updating..." : "Update"}
              </button>
            </div>

          </form>
        )}
      </div>
    </div>
  );
}

export default EditContact;

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";

function EditTender() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const { register, handleSubmit, setValue, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    axiosInstance
      .get(`/tender/${id}`)
      .then((res) => {
        Object.entries(res.data).forEach(([k, v]) =>
          setValue(k, v)
        );
      })
      .finally(() => setLoading(false));
  }, [id, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.put(`/tender/${id}`, data);
    alert("✅ Tender updated");
    navigate("/tenders");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl p-4 sm:p-6">

        <h1 className="text-lg sm:text-xl font-semibold mb-6">
          Edit Tender
        </h1>

        {loading ? (
          /* Skeleton */
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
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
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 sm:grid-cols-2 gap-5"
          >
            <Input
              label="Work Name"
              name="workName"
              register={register}
            />

            <Input
              label="Department"
              name="department"
              register={register}
            />

            <Input
              label="Work Value"
              name="workValue"
              type="number"
              register={register}
            />

            {/* Buttons */}
            <div className="sm:col-span-2 flex flex-col sm:flex-row justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/tenders")}
                className="w-full sm:w-auto border px-5 py-2 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default EditTender;

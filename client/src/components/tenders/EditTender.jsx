import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";

function EditTender() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { register, handleSubmit, setValue } = useForm();

  useEffect(() => {
    axiosInstance.get(`/tender/${id}`).then((res) => {
      Object.entries(res.data).forEach(([k, v]) => setValue(k, v));
    });
  }, [id, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.put(`/tender/${id}`, data);
    alert("✅ Tender updated");
    navigate("/tenders");
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <div className="bg-white rounded-xl shadow p-6 max-w-4xl mx-auto">
        <h1 className="text-xl font-semibold mb-4">Edit Tender</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="grid md:grid-cols-2 gap-5">
          <Input label="Work Name" name="workName" register={register} />
          <Input label="Department" name="department" register={register} />
          <Input label="Work Value" name="workValue" type="number" register={register} />

          <div className="md:col-span-2 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate("/tenders")}
              className="border px-5 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button className="bg-blue-600 text-white px-5 py-2 rounded-lg">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditTender;

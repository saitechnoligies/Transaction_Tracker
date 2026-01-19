import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function EditContact() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    axiosInstance.get(`/contact/${id}`).then((res) => {
      Object.entries(res.data).forEach(([key, value]) =>
        setValue(key, value)
      );
    });
  }, [id, setValue]);

  async function onSubmit(data) {
    await axiosInstance.put(`/contact/${id}`, data);
    alert("✅ Contact updated");
    navigate("/contacts");
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white max-w-4xl w-full rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-6">Edit Contact</h1>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            <Input label="Name" name="name" required register={register} errors={errors} />
            <Select
              label="Contact Type"
              name="contactType"
              options={["Vendor", "Client", "Contractor"]}
              register={register}
              errors={errors}
              required
            />
            <Input label="Phone" name="phone" required register={register} errors={errors} />
            <Input label="Email" name="email" register={register} errors={errors} />
          </div>

          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate("/contacts")}
              className="px-6 py-2 border rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg"
            >
              Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditContact;

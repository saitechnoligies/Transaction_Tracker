// import { useForm } from "react-hook-form";
// import Input from "../Input";
// import Select from "../Select";
// import { useNavigate } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";

// function AddTender() {
//   const {
//     register,
//     handleSubmit,
//     formState: { errors },
//     reset,
//   } = useForm();

//   const navigate = useNavigate();

//   function onSubmit(data) {
//     axiosInstance
//       .post("/tender/newtender", data)
//       .then(() => {
//         alert("✅ Tender added successfully");
//         reset();
//         navigate("/TendersList");
//       })
//       .catch((err) => {
//         console.error(err);
//         alert("❌ Failed to add tender");
//       });
//   }

//   return (
//     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
//       <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
//         {/* Header */}
//         <div className="border-b px-8 py-6">
//           <h1 className="text-2xl font-semibold text-gray-800">Add Tender</h1>
//           <p className="text-sm text-gray-500 mt-1">
//             Enter tender and work-related details
//           </p>
//         </div>

//         <form
//           className="px-8 py-6 space-y-8"
//           onSubmit={handleSubmit(onSubmit)}
//           noValidate
//         >
//           {/* Tender Info */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">
//               Tender Information
//             </h2>

//             <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
//               <Input
//                 label="Department"
//                 name="department"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Tender Notice No"
//                 name="tenderNoticeNo"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Name of Work"
//                 name="workName"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Place of Work"
//                 name="placeOfWork"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Tender Date"
//                 name="tenderDate"
//                 type="date"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Tenderer Name"
//                 name="tendererName"
//                 required
//                 register={register}
//                 errors={errors}
//               />
//             </div>
//           </div>

//           {/* Financial Details */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">
//               Financial Details
//             </h2>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
//               <Input
//                 label="Tender Percentage (%)"
//                 name="tenderPercentage"
//                 type="number"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Work Value"
//                 name="workValue"
//                 type="number"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Balance"
//                 name="balance"
//                 type="number"
//                 required
//                 register={register}
//                 errors={errors}
//               />
//             </div>
//           </div>

//           {/* Actions */}
//           <div className="flex justify-end gap-4 pt-4">
//             <button
//               type="reset"
//               onClick={reset}
//               className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
//             >
//               Clear
//             </button>
//             <button
//               type="submit"
//               className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow"
//             >
//               Save Tender
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// export default AddTender;

import { useForm } from "react-hook-form";
import Input from "../Input";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function AddTender() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm();

  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/tender/newtender", data);
      alert("✅ Tender added successfully");
      navigate("/tenders"); // ✅ correct route
    } catch (err) {
      console.error(err);
      alert("❌ Failed to add tender");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="border-b px-8 py-6 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Add Tender</h1>
            <p className="text-sm text-gray-500 mt-1">
              Enter tender and work-related details
            </p>
          </div>

          {/* ✅ Return to Tenders */}
          <Link to="/tenders" className="text-sm text-blue-600 hover:underline">
            ← Back to Tenders
          </Link>
        </div>

        <form
          className="px-8 py-6 space-y-8"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Tender Info */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Tender Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Department"
                name="department"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tender Notice No"
                name="tenderNoticeNo"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Name of Work"
                name="workName"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Place of Work"
                name="placeOfWork"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tender Date"
                name="tenderDate"
                type="date"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tenderer Name"
                name="tendererName"
                required
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Financial Details */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Financial Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Input
                label="Tender Percentage (%)"
                name="tenderPercentage"
                type="number"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Work Value"
                name="workValue"
                type="number"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Balance"
                name="balance"
                type="number"
                required
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4">
            {/* ✅ Cancel / Return */}
            <button
              type="button"
              onClick={() => navigate("/tenders")}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save Tender"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddTender;

// import { useForm } from "react-hook-form";
// import Input from "../Input";
// import Select from "../Select";
// import axiosInstance from "../../apis/axiosInstance";

// function AddContact() {
//   const {
//     register,
//     handleSubmit,
//     formState: { errors },
//     reset,
//   } = useForm();

//   async function onSubmit(data) {
//     console.log("SUBMIT FIRED", data);




//     axiosInstance
//       .post("contact/newcontact", data)
//       .then((response) => {
//         console.log(response);

//         alert("✅ Contact added successfully");
//         reset();
//         // navigate("/contacts");
//       })
//       .catch((error) => {
//         if (error.response?.status === 409) {
//           alert("❌ Email already exists. Use a different email.");
//         } else {
//           alert("❌ Failed to add contact", error);
//         }
//       });
//   }

//   return (
//     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
//       <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl">
//         {/* Header */}
//         <div className="border-b px-8 py-6">
//           <h1 className="text-2xl font-semibold text-gray-800">Add Contact</h1>
//           <p className="text-sm text-gray-500 mt-1">
//             Store vendor, client, or contractor details securely
//           </p>
//         </div>

//         <form
//           className="px-8 py-6 space-y-8"
//           onSubmit={handleSubmit(onSubmit)}
//           noValidate
//         >
//           {/* Basic Information */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">
//               Basic Information
//             </h2>

//             <div className="grid grid-col-1 md:grid-cols-2 gap-5">
//               <Input
//                 label="Contact Name"
//                 name="name"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Select
//                 label="Contact Type"
//                 name="contactType"
//                 options={["Vendor", "Client", "Contractor"]}
//                 register={register}
//                 errors={errors}
//                 required
//               />

//               <Input
//                 label="Phone Number"
//                 name="phone"
//                 required
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Email Address"
//                 name="email"
//                 type="email"
//                 required
//                 register={register}
//                 errors={errors}
//               />
//             </div>
//           </div>

//           {/* Tax & Identity */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">
//               Tax & Identity Details
//             </h2>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
//               <Input
//                 label="GSTIN"
//                 name="gstin"
//                 placeholder="15-character GSTIN"
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="PAN Card"
//                 name="pan"
//                 placeholder="ABCDE1234F"
//                 register={register}
//                 errors={errors}
//               />

//               <Input
//                 label="Aadhaar Number"
//                 name="aadhaar"
//                 placeholder="12-digit Aadhaar"
//                 register={register}
//                 errors={errors}
//               />
//             </div>
//           </div>

//           {/* Address */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">Address</h2>
//             <textarea
//               rows="3"
//               placeholder="Complete address"
//               {...register("address", { required: "Address is required" })}
//               className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
//             />
//             {errors.address && (
//               <p className="text-sm text-red-600 mt-1">
//                 {errors.address.message}
//               </p>
//             )}
//           </div>

//           {/* Notes */}
//           <div>
//             <h2 className="text-lg font-medium text-gray-700 mb-4">
//               Additional Notes
//             </h2>
//             <textarea
//               rows="3"
//               placeholder="Any extra information"
//               {...register("notes")}
//               className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
//             />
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
//               Save Contact
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// export default AddContact;



import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import Input from "../Input";
import Select from "../Select";
import axiosInstance from "../../apis/axiosInstance";

function AddContact() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    // reset,
  } = useForm();

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/contact/newcontact", data);

      alert("✅ Contact added successfully");
      navigate("/contacts"); // clean, expected behavior
    } catch (error) {
      if (error.response?.status === 409) {
        alert("❌ Contact with same email or phone already exists");
      } else {
        alert("❌ Failed to add contact");
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl">

        {/* Header */}
        <div className="border-b px-8 py-6 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Add Contact</h1>
            <p className="text-sm text-gray-500 mt-1">
              Store vendor, client, or contractor details securely
            </p>
          </div>

          {/* Optional navigation */}
          <Link
            to="/contacts"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Contacts
          </Link>
        </div>

        <form
          className="px-8 py-6 space-y-8"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Basic Information */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Basic Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Contact Name"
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
                label="Phone Number"
                name="phone"
                required
                register={register}
                errors={errors}
              />

              <Input
                label="Email Address"
                name="email"
                type="email"
                required
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Tax & Identity */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Tax & Identity Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Input
                label="GSTIN"
                name="gstin"
                placeholder="15-character GSTIN"
                register={register}
                errors={errors}
              />

              <Input
                label="PAN Card"
                name="pan"
                placeholder="ABCDE1234F"
                register={register}
                errors={errors}
              />

              <Input
                label="Aadhaar Number"
                name="aadhaar"
                placeholder="12-digit Aadhaar"
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Address */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">Address</h2>
            <textarea
              rows="3"
              placeholder="Complete address"
              {...register("address", { required: "Address is required" })}
              className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
            />
            {errors.address && (
              <p className="text-sm text-red-600 mt-1">
                {errors.address.message}
              </p>
            )}
          </section>

          {/* Notes */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Additional Notes
            </h2>
            <textarea
              rows="3"
              placeholder="Any extra information"
              {...register("notes")}
              className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
            />
          </section>

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4">
            <button
              type="button"
              onClick={() => navigate("/contacts")}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddContact;

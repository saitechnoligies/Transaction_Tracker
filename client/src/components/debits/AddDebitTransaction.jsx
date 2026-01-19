// // // import { useEffect, useState } from "react";
// // // import { useForm, useWatch } from "react-hook-form";
// // // import { useNavigate } from "react-router-dom";
// // // import axiosInstance from "../../apis/axiosInstance";
// // // import Input from "../Input";
// // // import Select from "../Select";

// // // function AddDebitTransaction() {
// // //   const {
// // //     register,
// // //     handleSubmit,
// // //     control,
// // //     formState: { errors },
// // //     setValue,
// // //     reset,
// // //   } = useForm();

// // //   const navigate = useNavigate();

// // //   const [tenders, setTenders] = useState([]);
// // //   const [contacts, setContacts] = useState([]);
// // //   const [items, setItems] = useState([]);

// // //   const price = useWatch({ control, name: "price" });
// // //   const quantity = useWatch({ control, name: "quantity" });
// // //   const taxPercentage = useWatch({ control, name: "taxPercentage" });

// // //   /* 🔄 Auto calculations */
// // //   useEffect(() => {
// // //     const taxable = (price || 0) * (quantity || 0);
// // //     const tax = taxable * ((taxPercentage || 0) / 100);

// // //     setValue("taxableAmount", taxable.toFixed(2));
// // //     setValue("cgst", (tax / 2).toFixed(2));
// // //     setValue("sgst", (tax / 2).toFixed(2));
// // //     setValue("grandTotal", (taxable + tax).toFixed(2));
// // //   }, [price, quantity, taxPercentage, setValue]);

// // //   /* 🔽 Load dropdown data */
// // //   useEffect(() => {
// // //     axiosInstance.get("/tender").then((res) => setTenders(res.data));
// // //     axiosInstance.get("/contact").then((res) => setContacts(res.data));
// // //     axiosInstance.get("/item").then((res) => setItems(res.data));
// // //   }, []);

// // //   /* 🔁 Auto-fill price & tax from item */
// // //   const selectedItemId = useWatch({ control, name: "itemId" });
// // //   useEffect(() => {
// // //     if (!selectedItemId) return;

// // //     const item = items.find((i) => i._id === selectedItemId);
// // //     if (item) {
// // //       setValue("price", item.price);
// // //       setValue("taxPercentage", item.taxPercentage || 0);
// // //       setValue("uom", item.unit);
// // //     }
// // //   }, [selectedItemId, items, setValue]);


// // //   useEffect(() => {
// // //     const taxable = (price || 0) * (quantity || 0);
// // //     const tax = taxable * ((taxPercentage || 0) / 100);

// // //     setValue("taxableAmount", taxable.toFixed(2), { shouldDirty: true });
// // //     setValue("cgst", (tax / 2).toFixed(2), { shouldDirty: true });
// // //     setValue("sgst", (tax / 2).toFixed(2), { shouldDirty: true });
// // //     setValue("grandTotal", (taxable + tax).toFixed(2), { shouldDirty: true });
// // //   }, [price, quantity, taxPercentage, setValue]);

// // //   function onSubmit(data) {
// // //     axiosInstance
// // //       .post("/transaction/debit-transaction", data)
// // //       .then(() => {
// // //         alert("✅ Debit transaction recorded");
// // //         reset();
// // //         navigate("/transactions/debit");
// // //       })
// // //       .catch(() => alert("❌ Failed to record transaction"));
// // //   }

// // //   return (
// // //     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// // //       <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
// // //         <div className="border-b px-8 py-6">
// // //           <h1 className="text-2xl font-semibold text-gray-800">
// // //             Add Debit Transaction
// // //           </h1>
// // //           <p className="text-sm text-gray-500 mt-1">
// // //             Record expenses with tax & invoice reference
// // //           </p>
// // //         </div>

// // //         <form className="px-8 py-6 space-y-8" onSubmit={handleSubmit(onSubmit)}>
// // //           {/* Invoice */}
// // //           <Input
// // //             label="Invoice Number"
// // //             name="invoiceNumber"
// // //             // required
// // //             register={register}
// // //             errors={errors}
// // //           />

// // //           {/* Tender / Vendor */}
// // //           <div className="grid md:grid-cols-2 gap-5">
// // //             <Select
// // //               label="Tender"
// // //               name="tenderId"
// // //               required
// // //               options={tenders.map((t) => ({
// // //                 label: t.workName,
// // //                 value: t._id,
// // //               }))}
// // //               register={register}
// // //               errors={errors}
// // //             />

// // //             <Select
// // //               label="Vendor"
// // //               name="contactId"
// // //               required
// // //               options={contacts.map((c) => ({
// // //                 label: c.name,
// // //                 value: c._id,
// // //               }))}
// // //               register={register}
// // //               errors={errors}
// // //             />
// // //           </div>

// // //           {/* Item */}
// // //           <div className="grid md:grid-cols-2 gap-5">
// // //             <Select
// // //               label="Item"
// // //               name="itemId"
// // //               options={items.map((i) => ({
// // //                 label: i.itemName,
// // //                 value: i._id,
// // //               }))}
// // //               register={register}
// // //               errors={errors}
// // //             />
// // //             <Input label="UOM" name="uom" register={register} disabled />
// // //           </div>

// // //           {/* Amount */}
// // //           <div className="grid md:grid-cols-3 gap-5">
// // //             <Input
// // //               label="Price"
// // //               name="price"
// // //               type="number"
// // //               register={register}
// // //             />
// // //             <Input
// // //               label="Quantity"
// // //               name="quantity"
// // //               type="number"
// // //               register={register}
// // //             />
// // //             <Input
// // //               label="Tax %"
// // //               name="taxPercentage"
// // //               type="number"
// // //               register={register}
// // //             />
// // //           </div>

// // //           {/* Tax breakup */}
// // //           <div className="grid md:grid-cols-4 gap-5">
// // //             {/* <Input label="Taxable Amount" name="taxableAmount" disabled />
// // //             <Input label="CGST" name="cgst" disabled />
// // //             <Input label="SGST" name="sgst" disabled />
// // //             <Input label="Grand Total" name="grandTotal" disabled /> */}
// // //             <Input
// // //               label="Taxable Amount"
// // //               name="taxableAmount"
// // //               readOnly
// // //               register={register}
// // //             />

// // //             <Input label="CGST" name="cgst" readOnly register={register} />

// // //             <Input label="SGST" name="sgst" readOnly register={register} />

// // //             <Input
// // //               label="Grand Total"
// // //               name="grandTotal"
// // //               readOnly
// // //               register={register}
// // //             />
// // //           </div>

// // //           <div className="flex justify-end gap-4">
// // //             <button
// // //               type="button"
// // //               onClick={() => navigate("/transactions/debit")}
// // //               className="px-6 py-2 border rounded-lg"
// // //             >
// // //               Cancel
// // //             </button>
// // //             <button className="px-6 py-2 bg-blue-600 text-white rounded-lg">
// // //               Save Transaction
// // //             </button>
// // //           </div>
// // //         </form>
// // //       </div>
// // //     </div>
// // //   );
// // // }

// // // export default AddDebitTransaction;


// // import { useEffect, useState } from "react";
// // import { useForm } from "react-hook-form";
// // import { useNavigate, Link } from "react-router-dom";
// // import axiosInstance from "../../apis/axiosInstance";
// // import Input from "../Input";
// // import Select from "../Select";

// // function AddDebitTransaction() {
// //   const navigate = useNavigate();
// //   const { register, handleSubmit, setValue, watch } = useForm();

// //   const [tenders, setTenders] = useState([]);
// //   const [vendors, setVendors] = useState([]);
// //   const [items, setItems] = useState([]);

// //   const price = watch("price") || 0;
// //   const quantity = watch("quantity") || 0;
// //   const taxPercentage = watch("taxPercentage") || 0;

// //   const taxableAmount = price * quantity;
// //   const taxAmount = (taxableAmount * taxPercentage) / 100;
// //   const cgst = taxAmount / 2;
// //   const sgst = taxAmount / 2;
// //   const grandTotal = taxableAmount + taxAmount;

// //   useEffect(() => {
// //     axiosInstance.get("/tender").then(res => setTenders(res.data));
// //     axiosInstance.get("/contact").then(res =>
// //       setVendors(res.data.filter(c => c.contactType === "Vendor"))
// //     );
// //     axiosInstance.get("/item").then(res => setItems(res.data));
// //   }, []);

// //   const onItemChange = (itemId) => {
// //     const item = items.find(i => i._id === itemId);
// //     if (!item) return;

// //     setValue("price", item.price);
// //     setValue("taxPercentage", item.taxPercentage || 0);
// //     setValue("unit", item.unit);
// //   };

// //   const onSubmit = async (data) => {
// //     await axiosInstance.post("/transaction/debit", {
// //       tenderId: data.tenderId,
// //       vendorId: data.vendorId,
// //       itemId: data.itemId,
// //       price: Number(data.price),
// //       quantity: Number(data.quantity),
// //       taxPercentage: Number(data.taxPercentage),
// //       notes: data.notes,
// //     });

// //     alert("✅ Debit transaction recorded");
// //     navigate("/transactions/debit");
// //   };

// //   return (
// //     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
// //       <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">

// //         <div className="border-b px-8 py-6 flex justify-between">
// //           <h1 className="text-2xl font-semibold">Add Debit Transaction</h1>
// //           <Link to="/transactions/debit" className="text-blue-600">← Back</Link>
// //         </div>

// //         <form onSubmit={handleSubmit(onSubmit)} className="px-8 py-6 space-y-8">

// //           {/* Selections */}
// //           <div className="grid md:grid-cols-3 gap-5">
// //             <Select label="Tender" name="tenderId"
// //               options={tenders.map(t => ({ label: t.workName, value: t._id }))}
// //               register={register} required />

// //             <Select label="Vendor" name="vendorId"
// //               options={vendors.map(v => ({ label: v.name, value: v._id }))}
// //               register={register} required />

// //             <Select label="Item" name="itemId"
// //               options={items.map(i => ({ label: i.itemName, value: i._id }))}
// //               register={register}
// //               required
// //               onChange={e => onItemChange(e.target.value)}
// //             />
// //           </div>

// //           {/* Item Info */}
// //           <div className="grid md:grid-cols-4 gap-5">
// //             <Input label="Unit" name="unit" readOnly register={register} />
// //             <Input label="Price" name="price" type="number" register={register} />
// //             <Input label="Quantity" name="quantity" type="number" register={register} />
// //             <Input label="Tax %" name="taxPercentage" type="number" register={register} />
// //           </div>

// //           {/* Calculations */}
// //           <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
// //             <p>Taxable Amount</p><p>₹ {taxableAmount.toFixed(2)}</p>
// //             <p>CGST</p><p>₹ {cgst.toFixed(2)}</p>
// //             <p>SGST</p><p>₹ {sgst.toFixed(2)}</p>
// //             <p className="font-bold">Grand Total</p>
// //             <p className="font-bold text-green-700">₹ {grandTotal.toFixed(2)}</p>
// //           </div>

// //           <textarea
// //             placeholder="Notes"
// //             {...register("notes")}
// //             className="w-full border-2 rounded-lg p-3"
// //           />

// //           <div className="flex justify-end">
// //             <button className="px-6 py-2 bg-blue-600 text-white rounded-lg">
// //               Save Transaction
// //             </button>
// //           </div>
// //         </form>
// //       </div>
// //     </div>
// //   );
// // }

// // export default AddDebitTransaction;



// import { useEffect, useState } from "react";
// import { useForm, useWatch } from "react-hook-form";
// import { useNavigate, Link } from "react-router-dom";
// import axiosInstance from "../../apis/axiosInstance";
// import Input from "../Input";
// import Select from "../Select";

// function AddDebitTransaction() {
//   const navigate = useNavigate();

//   const {
//     register,
//     handleSubmit,
//     setValue,
//     control,
//   } = useForm({
//     defaultValues: {
//       price: 0,
//       quantity: 1,
//       taxPercentage: 0,
//     },
//   });

//   /* ---------------- Live watched fields (SAFE) ---------------- */
//   const price = useWatch({ control, name: "price" }) || 0;
//   const quantity = useWatch({ control, name: "quantity" }) || 0;
//   const taxPercentage = useWatch({ control, name: "taxPercentage" }) || 0;

//   /* ---------------- Calculations ---------------- */
//   const taxableAmount = price * quantity;
//   const taxAmount = (taxableAmount * taxPercentage) / 100;
//   const cgst = taxAmount / 2;
//   const sgst = taxAmount / 2;
//   const grandTotal = taxableAmount + taxAmount;

//   /* ---------------- Dropdown data ---------------- */
//   const [tenders, setTenders] = useState([]);
//   const [vendors, setVendors] = useState([]);
//   const [items, setItems] = useState([]);

//   useEffect(() => {
//     axiosInstance.get("/tender").then(res => setTenders(res.data));
//     axiosInstance.get("/contact").then(res =>
//       setVendors(res.data.filter(c => c.contactType === "Vendor"))
//     );
//     axiosInstance.get("/item").then(res => setItems(res.data));
//   }, []);

//   /* ---------------- Item auto-fill ---------------- */
//   const onItemChange = (itemId) => {
//     const item = items.find(i => i._id === itemId);
//     if (!item) return;

//     setValue("price", item.price || 0);
//     setValue("taxPercentage", item.taxPercentage || 0);
//     setValue("unit", item.unit || "");
//   };

//   /* ---------------- Submit ---------------- */
//   const onSubmit = async (data) => {
//     await axiosInstance.post("/transaction/debit", {
//       tenderId: data.tenderId,
//       vendorId: data.vendorId,
//       itemId: data.itemId,
//       price: Number(data.price),
//       quantity: Number(data.quantity),
//       taxPercentage: Number(data.taxPercentage),
//       notes: data.notes,
//     });

//     alert("✅ Debit transaction recorded");
//     navigate("/transactions/debit");
//   };

//   /* ---------------- UI ---------------- */
//   return (
//     <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
//       <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">

//         {/* Header */}
//         <div className="border-b px-8 py-6 flex justify-between items-center">
//           <div>
//             <h1 className="text-2xl font-semibold text-gray-800">
//               Add Debit Transaction
//             </h1>
//             <p className="text-sm text-gray-500">
//               Record a purchase or expense made on credit
//             </p>
//           </div>
//           <Link to="/transactions/debit" className="text-blue-600 hover:underline">
//             ← Back
//           </Link>
//         </div>

//         <form onSubmit={handleSubmit(onSubmit)} className="px-8 py-6 space-y-8">

//           {/* Selections */}
//           <div className="grid md:grid-cols-3 gap-5">
//             <Select
//               label="Project / Tender"
//               name="tenderId"
//               options={tenders.map(t => ({ label: t.workName, value: t._id }))}
//               register={register}
//               required
//             />

//             <Select
//               label="Vendor / Supplier"
//               name="vendorId"
//               options={vendors.map(v => ({ label: v.name, value: v._id }))}
//               register={register}
//               required
//             />

//             <Select
//               label="Item / Material"
//               name="itemId"
//               options={items.map(i => ({ label: i.itemName, value: i._id }))}
//               register={register}
//               required
//               onChange={e => onItemChange(e.target.value)}
//             />
//           </div>

//           {/* Item Info */}
//           <div className="grid md:grid-cols-4 gap-5">
//             <Input label="Unit" name="unit" readOnly register={register} />
//             <Input label="Price per Unit" name="price" type="number" register={register} />
//             <Input label="Quantity" name="quantity" type="number" register={register} />
//             <Input label="Tax Percentage (%)" name="taxPercentage" type="number" register={register} />
//           </div>

//           {/* Calculations */}
//           <div className="grid md:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
//             <CalcRow label="Taxable Amount" value={taxableAmount} />
//             <CalcRow label="CGST" value={cgst} />
//             <CalcRow label="SGST" value={sgst} />
//             <CalcRow
//               label="Grand Total"
//               value={grandTotal}
//               highlight
//             />
//           </div>

//           {/* Notes */}
//           <textarea
//             {...register("notes")}
//             placeholder="Additional notes or remarks (optional)"
//             className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
//           />

//           {/* Submit */}
//           <div className="flex justify-end">
//             <button className="px-8 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl">
//               Save Transaction
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// /* ---------------- Small UI Helpers ---------------- */

// const CalcRow = ({ label, value, highlight }) => (
//   <>
//     <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
//       {label}
//     </p>
//     <p className={`text-right ${highlight ? "font-bold text-green-700" : ""}`}>
//       ₹ {value.toFixed(2)}
//     </p>
//   </>
// );

// export default AddDebitTransaction;



import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function AddDebitTransaction() {
  const navigate = useNavigate();

  /* ---------------- Form Setup ---------------- */
  const {
    register,
    handleSubmit,
    setValue,
    control,
  } = useForm({
    defaultValues: {
      price: 0,
      quantity: 1,
      taxPercentage: 0,
      unit: "",
    },
  });

  /* ---------------- Watched Fields (SAFE) ---------------- */
  const price = useWatch({ control, name: "price" }) || 0;
  const quantity = useWatch({ control, name: "quantity" }) || 0;
  const taxPercentage = useWatch({ control, name: "taxPercentage" }) || 0;
  const selectedItemId = useWatch({ control, name: "itemId" });

  /* ---------------- Calculations ---------------- */
  const taxableAmount = price * quantity;
  const taxAmount = (taxableAmount * taxPercentage) / 100;
  const cgst = taxAmount / 2;
  const sgst = taxAmount / 2;
  const grandTotal = taxableAmount + taxAmount;

  /* ---------------- Dropdown Data ---------------- */
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  useEffect(() => {
    axiosInstance.get("/tender").then(res => setTenders(res.data));
    axiosInstance.get("/contact").then(res =>
      setVendors(res.data.filter(c => c.contactType === "Vendor"))
    );
    axiosInstance.get("/item").then(res => setItems(res.data));
  }, []);

  /* ---------------- Auto-fill from Item ---------------- */
  useEffect(() => {
    if (!selectedItemId || items.length === 0) return;

    const item = items.find(i => i._id === selectedItemId);
    if (!item) return;

    setValue("price", item.price);
    setValue("taxPercentage", item.taxPercentage ?? 0);
    setValue("unit", item.unit);

  }, [selectedItemId, items, setValue]);

  /* ---------------- Submit ---------------- */
  const onSubmit = async (data) => {
    await axiosInstance.post("/transaction/debit", {
      tenderId: data.tenderId,
      vendorId: data.vendorId,
      itemId: data.itemId,
      price: Number(data.price),
      quantity: Number(data.quantity),
      taxPercentage: Number(data.taxPercentage),
      notes: data.notes,
    });

    alert("✅ Debit transaction recorded successfully");
    navigate("/transactions/debit");
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">

        {/* Header */}
        <div className="border-b px-8 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Add Debit Transaction
            </h1>
            <p className="text-sm text-gray-500">
              Record a purchase or expense made on credit
            </p>
          </div>

          <Link
            to="/transactions/debit"
            className="text-blue-600 hover:underline"
          >
            ← Back
          </Link>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="px-8 py-6 space-y-8"
        >

          {/* Selections */}
          <div className="grid md:grid-cols-3 gap-5">
            <Select
              label="Project / Tender"
              name="tenderId"
              options={tenders.map(t => ({
                label: t.workName,
                value: t._id,
              }))}
              register={register}
              required
            />

            <Select
              label="Vendor / Supplier"
              name="vendorId"
              options={vendors.map(v => ({
                label: v.name,
                value: v._id,
              }))}
              register={register}
              required
            />

            <Select
              label="Item / Material"
              name="itemId"
              options={items.map(i => ({
                label: `${i.itemName} (${i.itemCode})`,
                value: i._id,
              }))}
              register={register}
              required
            />
          </div>

          {/* Item Details */}
          <div className="grid md:grid-cols-4 gap-5">
            <Input
              label="Unit"
              name="unit"
              readOnly
              register={register}
              className="bg-gray-100 cursor-not-allowed"
            />

            <Input
              label="Price per Unit"
              name="price"
              type="number"
              register={register}
              className="bg-gray-50"
            />

            <Input
              label="Quantity"
              name="quantity"
              type="number"
              register={register}
            />

            <Input
              label="Tax Percentage (%)"
              name="taxPercentage"
                            readOnly

              // type="number"
              register={register}
              className="bg-gray-50"
            />
          </div>

          {/* Calculations */}
          <div className="grid md:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow label="Taxable Amount" value={taxableAmount} />
            <CalcRow label="CGST" value={cgst} />
            <CalcRow label="SGST" value={sgst} />
            <CalcRow
              label="Grand Total"
              value={grandTotal}
              highlight
            />
          </div>

          {/* Notes */}
          <textarea
            {...register("notes")}
            placeholder="Additional notes or remarks (optional)"
            className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
          />

          {/* Submit */}
          <div className="flex justify-end">
            <button
              className="px-8 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl"
            >
              Save Transaction
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

/* ---------------- Small UI Helper ---------------- */

const CalcRow = ({ label, value, highlight }) => (
  <>
    <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
      {label}
    </p>
    <p className={`text-right ${highlight ? "font-bold text-green-700" : ""}`}>
      ₹ {value.toFixed(2)}
    </p>
  </>
);

export default AddDebitTransaction;

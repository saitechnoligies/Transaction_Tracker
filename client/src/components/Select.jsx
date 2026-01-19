// import React from "react";

// function Select({ label, name, options, register, errors, required }) {
//   return (
//     <div>
//       <label className="block text-sm font-semibold text-gray-700 mb-1">
//         {label}
//         {required && <span className="text-red-600"> *</span>}
//       </label>

//       <select
//         {...register(name, {
//           required: required ? `${label} is required` : false,
//         })}
//         className="mt-1 w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
//       >
//         <option value="">Select</option>
//         {options.map((opt) => (
//           <option key={opt} value={opt}>
//             {opt}
//           </option>
//         ))}
//       </select>

//       {errors?.[name] && (
//         <p className="text-sm text-red-600 mt-1">{errors[name].message}</p>
//       )}
//     </div>
//   );
// }

// export default Select;


import React from "react";

function Select({
  label,
  name,
  options = [],
  register,
  errors,
  required = false,
  disabled = false,
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>

      <select
        disabled={disabled}
        {...(register
          ? register(name, {
              required: required ? `${label} is required` : false,
            })
          : {})}
        className={`mt-1 w-full rounded-lg border-2 px-4 py-2.5 text-gray-800
          ${disabled ? "bg-gray-200 cursor-not-allowed" : "bg-gray-50"}
          border-gray-300 shadow-sm
          focus:border-blue-600 focus:ring-2 focus:ring-blue-200
          outline-none transition`}
      >
        <option value="">Select</option>

        {options.map((opt) =>
          typeof opt === "string" ? (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          )
        )}
      </select>

      {errors?.[name] && (
        <p className="text-sm text-red-600 mt-1">
          {errors[name].message}
        </p>
      )}
    </div>
  );
}

export default Select;

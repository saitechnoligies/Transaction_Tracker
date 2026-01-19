// import React from "react";

// function Input({
//   label,
//   name,
//   type = "text",
//   placeholder,
//   required,
//   register,
//   errors,
// }) {
//   return (
//     <div>
//       <label className="block text-sm font-semibold text-gray-700 mb-1">
//         {label}
//         {required && <span className="text-red-600"> *</span>}
//       </label>

//       <input
//         type={type}
//         placeholder={placeholder}
//         {...register(name, {
//           required: required ? `${label} is required` : false,
//         })}
//         className="mt-1 w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-2.5 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
//       />

//       {errors?.[name] && (
//         <p className="text-sm text-red-600 mt-1">{errors[name].message}</p>
//       )}
//     </div>
//   );
// }

// export default Input;


import React from "react";

function Input({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
  register,
  errors,
  disabled = false,
  readOnly = false,
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>

      <input
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        {...(register
          ? register(name, {
              required: required ? `${label} is required` : false,
            })
          : {})}
        className={`mt-1 w-full rounded-lg border-2 px-4 py-2.5 text-gray-800
          ${disabled ? "bg-gray-200 cursor-not-allowed" : "bg-gray-50"}
          border-gray-300 placeholder-gray-400 shadow-sm
          focus:border-blue-600 focus:ring-2 focus:ring-blue-200
          outline-none transition`}
      />

      {errors?.[name] && (
        <p className="text-sm text-red-600 mt-1">
          {errors[name].message}
        </p>
      )}
    </div>
  );
}

export default Input;

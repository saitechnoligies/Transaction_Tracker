import React from "react";

function Select({
  label,
  name,
  options = [],
  register,
  errors,
  required = false,
  disabled = false,
  onChange,
  value,
}) {
  const registerProps = register
    ? register(name, {
        required: required ? `${label} is required` : false,
      })
    : {};

  return (
    <div className="w-full max-w-full space-y-1.5">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>

      <div className="relative w-full">
        <select
          disabled={disabled}
          {...registerProps}
          value={value} // ✅ ADD THIS
          onChange={(e) => {
            // Call react-hook-form's internal onChange
            if (registerProps.onChange) {
              registerProps.onChange(e);
            }

            // Call custom onChange if provided
            if (onChange) {
              onChange(e);
            }
          }}
          className={`
            w-full max-w-full box-border
            rounded-lg border
            px-3 py-2.5
            text-sm
            appearance-none
            transition
            ${
              disabled
                ? "bg-gray-100 text-gray-500 cursor-not-allowed"
                : "bg-white"
            }
            ${
              errors?.[name]
                ? "border-red-500 focus:ring-2 focus:ring-red-200"
                : "border-gray-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
            }
            outline-none
          `}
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
            ),
          )}
        </select>

        {/* Arrow */}
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {errors?.[name] && (
        <p className="text-xs text-red-600 wrap-break-word">
          {errors[name].message}
        </p>
      )}
    </div>
  );
}

export default Select;

import React from "react";

function Input({
  label,
  name,
  type = "text",
  step,
  placeholder,
  required = false,
  register,
  errors,
  disabled = false,
  readOnly = false,
  value,
  onChange,
}) {
  const isRHF = !!register;

  return (
    <div className="w-full max-w-full space-y-1.5">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>

      <input
        type={type}
        // Browsers default number inputs to step=1, which rejects decimals
        // like 12.5 on submit. Allow any decimal unless a step is given.
        step={step ?? (type === "number" ? "any" : undefined)}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        value={isRHF ? undefined : value}
        onChange={isRHF ? undefined : onChange}
        {...(isRHF
          ? register(name, {
              required: required ? `${label} is required` : false,
            })
          : {})}
        className={`
          w-full max-w-full box-border
          rounded-lg border
          px-3 py-2.5
          text-sm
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
          placeholder-gray-400
          outline-none
        `}
      />

      {errors?.[name] && (
        <p className="text-xs text-red-600 wrap-break-word">
          {errors[name].message}
        </p>
      )}
    </div>
  );
}

export default Input;

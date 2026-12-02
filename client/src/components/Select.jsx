import { ChevronDown } from "lucide-react";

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
  placeholder = "Select",
}) {
  const registerProps = register
    ? register(name, {
        required: required ? `${label} is required` : false,
      })
    : {};
  const error = errors?.[name];

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={name} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <div className="relative">
        <select
          id={name}
          disabled={disabled}
          {...registerProps}
          value={value}
          onChange={(e) => {
            if (registerProps.onChange) registerProps.onChange(e);
            if (onChange) onChange(e);
          }}
          className={`input appearance-none pr-9 ${error ? "input-error" : ""}`}
        >
          <option value="">{placeholder}</option>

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

        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      </div>

      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}

export default Select;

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
  className = "",
  hint,
  list,
}) {
  const isRHF = !!register;
  const error = errors?.[name];

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={name} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <input
        id={name}
        type={type}
        // Browsers default number inputs to step=1, which rejects decimals
        // like 12.5 on submit. Allow any decimal unless a step is given.
        step={step ?? (type === "number" ? "any" : undefined)}
        placeholder={placeholder}
        list={list}
        disabled={disabled}
        readOnly={readOnly}
        value={isRHF ? undefined : value}
        onChange={isRHF ? undefined : onChange}
        {...(isRHF
          ? register(name, {
              required: required ? `${label} is required` : false,
            })
          : {})}
        className={`input ${error ? "input-error" : ""} ${className}`}
      />

      {hint && !error && <p className="muted mt-1 text-xs">{hint}</p>}
      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}

export default Input;

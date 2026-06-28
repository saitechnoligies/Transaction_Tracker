import { useState, useEffect, useMemo, useRef } from "react";

export default function SearchableDropdown({
  options = [],
  value = [], // String (single) or Array (multi-select)
  onChange,
  placeholder = "Select...",
  label,
  isMulti = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  const filteredOptions = useMemo(() => {
    if (!search) return options;
    return options.filter(opt =>
      String(opt.label || "").toLowerCase().includes(search.toLowerCase())
    );
  }, [options, search]);

  const selectedLabels = useMemo(() => {
    if (isMulti) {
      const vals = Array.isArray(value) ? value : [];
      if (vals.length === 0) return "";
      const matches = options.filter(o => vals.includes(o.value)).map(o => o.label);
      if (matches.length <= 2) return matches.join(", ");
      return `${matches[0]} + ${matches.length - 1} more`;
    } else {
      const match = options.find(o => o.value === value);
      return match ? match.label : "";
    }
  }, [options, value, isMulti]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (val) => {
    if (isMulti) {
      const currentVals = Array.isArray(value) ? value : [];
      let newVals;
      if (currentVals.includes(val)) {
        newVals = currentVals.filter(v => v !== val);
      } else {
        newVals = [...currentVals, val];
      }
      onChange(newVals);
    } else {
      onChange(val);
      setIsOpen(false);
    }
  };

  const isSelected = (val) => {
    if (isMulti) {
      return Array.isArray(value) && value.includes(val);
    }
    return value === val;
  };

  return (
    <div ref={dropdownRef} className="relative flex flex-col space-y-1 w-full select-none" aria-label={label || placeholder}>
      {label && <label className="text-xs font-bold text-gray-500 dark:text-gray-400">{label}</label>}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-gray-100 cursor-pointer flex justify-between items-center h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span className="truncate text-left">
          {selectedLabels || placeholder}
        </span>
        <svg className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-350 dark:border-gray-700 rounded-lg shadow-xl z-50 max-h-60 overflow-hidden flex flex-col">
          <input
            type="text"
            className="p-2 text-sm border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="overflow-y-auto flex-1 max-h-48 divide-y divide-gray-100 dark:divide-gray-700">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className={`p-2.5 text-sm hover:bg-blue-50 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 cursor-pointer flex items-center space-x-2 ${
                    isSelected(opt.value) ? "bg-blue-50/50 dark:bg-gray-700/50 font-semibold" : ""
                  }`}
                >
                  {isMulti && (
                    <input
                      type="checkbox"
                      checked={isSelected(opt.value)}
                      readOnly
                      className="rounded text-blue-600 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-700"
                    />
                  )}
                  <span className="truncate">{opt.label}</span>
                </div>
              ))
            ) : (
              <div className="p-3 text-sm text-gray-400 text-center">No options found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

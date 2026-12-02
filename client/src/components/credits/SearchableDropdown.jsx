import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

/** Select with a search box. `value` is a string, or an array when isMulti. */
export default function SearchableDropdown({
  options = [],
  value = [],
  onChange,
  placeholder = "Select…",
  label,
  isMulti = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  const filtered = useMemo(() => {
    if (!search) return options;
    const q = search.toLowerCase();
    return options.filter((o) => String(o.label || "").toLowerCase().includes(q));
  }, [options, search]);

  const selectedLabel = useMemo(() => {
    if (isMulti) {
      const vals = Array.isArray(value) ? value : [];
      const names = options.filter((o) => vals.includes(o.value)).map((o) => o.label);
      if (names.length <= 2) return names.join(", ");
      return `${names[0]} + ${names.length - 1} more`;
    }
    return options.find((o) => o.value === value)?.label || "";
  }, [options, value, isMulti]);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setIsOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const isSelected = (v) => (isMulti ? Array.isArray(value) && value.includes(v) : value === v);

  const select = (v) => {
    if (isMulti) {
      const cur = Array.isArray(value) ? value : [];
      onChange(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
    } else {
      onChange(v);
      setIsOpen(false);
    }
  };

  return (
    <div ref={ref} className="relative w-full">
      {label && <span className="label text-xs">{label}</span>}
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className="input flex items-center justify-between gap-2 text-left"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={`truncate ${selectedLabel ? "" : "text-gray-400"}`}>{selectedLabel || placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="card absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden shadow-lg">
          <div className="relative border-b border-gray-100 dark:border-gray-800">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              type="text"
              className="w-full bg-transparent py-2 pl-8 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <ul className="max-h-56 overflow-y-auto p-1" role="listbox">
            {filtered.length ? (
              filtered.map((o) => (
                <li key={o.value}>
                  <button
                    type="button"
                    onClick={() => select(o.value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800 ${
                      isSelected(o.value) ? "font-medium text-blue-700 dark:text-blue-300" : "text-gray-700 dark:text-gray-200"
                    }`}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSelected(o.value) && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                </li>
              ))
            ) : (
              <li className="muted px-3 py-4 text-center text-sm">No matches</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

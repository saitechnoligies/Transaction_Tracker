import { useState } from "react";
import { Bookmark, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import toast from "react-hot-toast";
import SearchableDropdown from "./SearchableDropdown";
import { Field } from "../report";

function loadPresets() {
  try {
    return JSON.parse(localStorage.getItem("payment_presets")) || {};
  } catch {
    return {};
  }
}

/** Advanced filters for the Payments list (applied with the Apply button). */
export default function PaymentFilters({ tempFilters, setTempFilters, onApply, onReset, vendorOptions, paymentModeOptions }) {
  const [open, setOpen] = useState(false);
  const [presets, setPresets] = useState(loadPresets);
  const [presetName, setPresetName] = useState("");

  const set = (key) => (value) => setTempFilters((prev) => ({ ...prev, [key]: value }));
  const setFromEvent = (key) => (e) => set(key)(e.target.value);

  const savePresets = (next) => {
    setPresets(next);
    try {
      localStorage.setItem("payment_presets", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const handleSavePreset = () => {
    const name = presetName.trim();
    if (!name) return toast.error("Enter a preset name");
    savePresets({ ...presets, [name]: tempFilters });
    setPresetName("");
    toast.success(`Preset “${name}” saved`);
  };

  const handleDeletePreset = (name) => {
    const next = { ...presets };
    delete next[name];
    savePresets(next);
  };

  return (
    <div className="card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
          <SlidersHorizontal className="h-4 w-4 text-gray-400" /> More filters
        </span>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="space-y-5 border-t border-gray-100 px-5 pb-5 pt-4 dark:border-gray-800">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SearchableDropdown
              label="Vendors"
              options={vendorOptions}
              value={tempFilters.vendorIds || []}
              onChange={set("vendorIds")}
              placeholder="All vendors"
              isMulti
            />
            <SearchableDropdown
              label="Payment modes"
              options={paymentModeOptions}
              value={tempFilters.paymentModes || []}
              onChange={set("paymentModes")}
              placeholder="All modes"
              isMulti
            />
            <Field label="Status">
              <select value={tempFilters.status || "All"} onChange={setFromEvent("status")} className="input">
                <option value="All">All statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
                <option value="REVERSED">Reversed</option>
              </select>
            </Field>
            <Field label="Reference no.">
              <input value={tempFilters.referenceNo || ""} onChange={setFromEvent("referenceNo")} className="input" placeholder="UTR / cheque no." />
            </Field>
            <Field label="From">
              <input type="date" value={tempFilters.fromDate || ""} onChange={setFromEvent("fromDate")} className="input" />
            </Field>
            <Field label="To">
              <input type="date" value={tempFilters.toDate || ""} onChange={setFromEvent("toDate")} className="input" />
            </Field>
            <Field label="Min amount (₹)">
              <input type="number" step="any" value={tempFilters.minAmount || ""} onChange={setFromEvent("minAmount")} className="input" />
            </Field>
            <Field label="Max amount (₹)">
              <input type="number" step="any" value={tempFilters.maxAmount || ""} onChange={setFromEvent("maxAmount")} className="input" />
            </Field>
          </div>

          {/* Presets */}
          <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <Bookmark className="h-4 w-4 text-gray-400" />
              {Object.keys(presets).length === 0 ? (
                <span className="muted text-xs">No saved presets</span>
              ) : (
                Object.keys(presets).map((name) => (
                  <span key={name} className="badge badge-gray gap-1 py-1 pl-2.5 pr-1.5">
                    <button type="button" onClick={() => setTempFilters(presets[name])} className="hover:underline">
                      {name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePreset(name)}
                      className="rounded-full p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700"
                      aria-label={`Delete preset ${name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
            <div className="flex gap-2">
              <input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name"
                className="input w-40"
              />
              <button type="button" onClick={handleSavePreset} className="btn btn-secondary">
                Save
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onReset} className="btn btn-secondary">
              Reset
            </button>
            <button type="button" onClick={onApply} className="btn btn-primary">
              Apply filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

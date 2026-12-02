import { useState, useEffect } from "react";
import SearchableDropdown from "./SearchableDropdown";

export default function PaymentFilters({
  tempFilters,
  setTempFilters,
  onApply,
  onReset,
  vendorOptions,
  paymentModeOptions
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [presets, setPresets] = useState(() => {
    const saved = localStorage.getItem("payment_presets");
    return saved ? JSON.parse(saved) : {};
  });
  const [presetNameInput, setPresetNameInput] = useState("");

  const handleSavePreset = () => {
    if (!presetNameInput.trim()) {
      alert("Please enter a valid preset name");
      return;
    }
    const updated = {
      ...presets,
      [presetNameInput.trim()]: tempFilters
    };
    setPresets(updated);
    localStorage.setItem("payment_presets", JSON.stringify(updated));
    setPresetNameInput("");
    alert(`Preset "${presetNameInput.trim()}" saved successfully!`);
  };

  const handleLoadPreset = (name) => {
    if (presets[name]) {
      setTempFilters(presets[name]);
      alert(`Preset "${name}" loaded!`);
    }
  };

  const handleDeletePreset = (name, e) => {
    e.stopPropagation();
    const updated = { ...presets };
    delete updated[name];
    setPresets(updated);
    localStorage.setItem("payment_presets", JSON.stringify(updated));
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 transition-colors">
      <div className="flex justify-between items-center border-b dark:border-gray-800 pb-3">
        <div className="flex items-center space-x-2">
          <h3 className="font-bold text-gray-800 dark:text-gray-200">Advanced Filter Controls</h3>
          <span className="text-xs text-gray-400 select-none">(Date, Vendors, Amounts, Status, Search)</span>
        </div>
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer select-none"
        >
          {isCollapsed ? "▲ Expand" : "▼ Collapse"}
        </button>
      </div>

      {!isCollapsed && (
        <div className="space-y-5 animate-fadeIn">
          {/* Row 1: Primary Dropdowns & Text searches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SearchableDropdown
              label="Vendors (Multi-select)"
              options={vendorOptions}
              value={tempFilters.vendorIds || []}
              onChange={(val) => setTempFilters(prev => ({ ...prev, vendorIds: val }))}
              placeholder="All Vendors"
              isMulti={true}
            />

            <SearchableDropdown
              label="Payment Modes (Multi-select)"
              options={paymentModeOptions}
              value={tempFilters.paymentModes || []}
              onChange={(val) => setTempFilters(prev => ({ ...prev, paymentModes: val }))}
              placeholder="All Modes"
              isMulti={true}
            />

            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Payment Status</label>
              <select
                value={tempFilters.status || "All"}
                onChange={(e) => setTempFilters(prev => ({ ...prev, status: e.target.value }))}
                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-gray-100 h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="All">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
                <option value="Reversed">Reversed</option>
              </select>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Payment Reference</label>
              <input
                type="text"
                value={tempFilters.referenceNo || ""}
                onChange={(e) => setTempFilters(prev => ({ ...prev, referenceNo: e.target.value }))}
                placeholder="Search reference..."
                className="border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Row 2: Secondary Numeric Bounds, IDs and Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Min Amount Paid</label>
              <input
                type="number"
                step="any"
                value={tempFilters.minAmount || ""}
                onChange={(e) => setTempFilters(prev => ({ ...prev, minAmount: e.target.value }))}
                placeholder="Min value..."
                className="border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Max Amount Paid</label>
              <input
                type="number"
                step="any"
                value={tempFilters.maxAmount || ""}
                onChange={(e) => setTempFilters(prev => ({ ...prev, maxAmount: e.target.value }))}
                placeholder="Max value..."
                className="border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Transaction / Receipt ID</label>
              <input
                type="text"
                value={tempFilters.transactionId || ""}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  transactionId: e.target.value,
                  receiptNo: e.target.value
                }))}
                placeholder="Search matching ID..."
                className="border border-gray-300 dark:border-gray-700 rounded-lg p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm h-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Date Range Selection</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={tempFilters.fromDate || ""}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, fromDate: e.target.value }))}
                  className="border border-gray-300 dark:border-gray-700 rounded-lg p-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-xs h-10 focus:outline-none"
                />
                <input
                  type="date"
                  value={tempFilters.toDate || ""}
                  onChange={(e) => setTempFilters(prev => ({ ...prev, toDate: e.target.value }))}
                  className="border border-gray-300 dark:border-gray-700 rounded-lg p-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-xs h-10 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Preset Saver & Preset Loader list */}
          <div className="pt-3 border-t dark:border-gray-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center space-x-2 w-full md:w-auto">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="Name this preset..."
                className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSavePreset}
                className="bg-blue-600 text-white px-3 py-1.5 text-xs font-bold rounded-lg hover:bg-blue-700 transition cursor-pointer select-none"
              >
                💾 Save Preset
              </button>
            </div>

            {Object.keys(presets).length > 0 && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-bold text-gray-400 select-none">Presets:</span>
                {Object.keys(presets).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleLoadPreset(name)}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-gray-50 dark:bg-gray-800 border border-gray-250 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                  >
                    <span>{name}</span>
                    <span
                      onClick={(e) => handleDeletePreset(name, e)}
                      className="hover:text-red-500 font-extrabold ml-1.5 text-[10px]"
                    >
                      &times;
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex space-x-3 pt-3 border-t dark:border-gray-800">
            <button
              type="button"
              onClick={onApply}
              className="bg-blue-600 text-white font-bold rounded-xl px-5 py-2.5 text-sm hover:bg-blue-700 transition shadow-md active:scale-95 cursor-pointer"
            >
              Apply Filter Conditions
            </button>
            <button
              type="button"
              onClick={onReset}
              className="bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl px-5 py-2.5 text-sm hover:bg-gray-300 dark:hover:bg-gray-800 transition active:scale-95 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

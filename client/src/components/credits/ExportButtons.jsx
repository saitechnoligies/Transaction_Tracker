import { useState } from "react";

export default function ExportButtons({
  onExportPDF,
  onExportExcel,
  onExportCSV,
  onPrint,
  visibleColumns,
  onToggleColumn,
  hasSelected,
  exportScope,
  setExportScope,
  disabled
}) {
  const [showCols, setShowCols] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t dark:border-gray-800">
      <div className="flex flex-wrap items-center gap-3">
        {/* Scope selector */}
        <div className="flex items-center space-x-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
          <span>Export Scope:</span>
          <select
            value={exportScope}
            onChange={(e) => setExportScope(e.target.value)}
            className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-gray-900 dark:text-gray-105"
          >
            <option value="FILTERED">Filtered Records</option>
            {hasSelected && <option value="SELECTED">Selected Rows Only</option>}
            <option value="ALL">All Payments</option>
          </select>
        </div>

        {/* Columns selector dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCols(!showCols)}
            className="flex items-center space-x-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
          >
            <span>📊 Columns</span>
            <span className="text-[10px]">▼</span>
          </button>
          {showCols && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowCols(false)} />
              <div className="absolute right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-3 z-50 w-48 space-y-2">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b dark:border-gray-700 pb-1.5">Toggle Columns</p>
                {Object.keys(visibleColumns).map((col) => (
                  <label key={col} className="flex items-center space-x-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={visibleColumns[col]}
                      onChange={() => onToggleColumn(col)}
                      className="rounded text-blue-600 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-700"
                    />
                    <span className="capitalize">{col === "referenceNo" ? "Reference No" : col}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onExportPDF}
          disabled={disabled}
          className="bg-red-600 text-white font-bold rounded-xl px-4 py-2 text-xs hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
        >
          📄 Export PDF
        </button>
        <button
          type="button"
          onClick={onExportExcel}
          disabled={disabled}
          className="bg-green-600 text-white font-bold rounded-xl px-4 py-2 text-xs hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
        >
          📥 Export Excel
        </button>
        <button
          type="button"
          onClick={onExportCSV}
          disabled={disabled}
          className="bg-blue-600 text-white font-bold rounded-xl px-4 py-2 text-xs hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
        >
          📝 Export CSV
        </button>
        <button
          type="button"
          onClick={onPrint}
          disabled={disabled}
          className="bg-purple-600 text-white font-bold rounded-xl px-4 py-2 text-xs hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
        >
          🖨️ Print Report
        </button>
      </div>
    </div>
  );
}

export default function DateShortcutBar({ onShortcutSelect, onClearDates }) {
  const shortcuts = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "thisWeek", label: "This Week" },
    { key: "lastWeek", label: "Last Week" },
    { key: "last7Days", label: "Last 7 Days" },
    { key: "last30Days", label: "Last 30 Days" },
    { key: "last90Days", label: "Last 90 Days" },
    { key: "thisMonth", label: "This Month" },
    { key: "lastMonth", label: "Last Month" },
    { key: "thisQuarter", label: "This Quarter" },
    { key: "lastQuarter", label: "Last Quarter" },
    { key: "thisFinancialYear", label: "This FY" },
    { key: "previousFinancialYear", label: "Prev FY" }
  ];

  return (
    <div className="flex flex-wrap gap-2 text-xs py-2 border-b border-gray-100 dark:border-gray-800 items-center">
      <span className="text-gray-505 dark:text-gray-400 font-bold mr-1">Quick Dates:</span>
      {shortcuts.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onShortcutSelect(item.key)}
          className="px-2.5 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 rounded-full border border-gray-200 dark:border-gray-700 transition font-semibold cursor-pointer"
        >
          {item.label}
        </button>
      ))}
      <button
        type="button"
        onClick={onClearDates}
        className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-650 rounded-full border border-red-150 transition font-semibold cursor-pointer dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400"
      >
        Clear Dates
      </button>
    </div>
  );
}

/**
 * Shared pieces for list/report screens (Debits, Payments, Ledgers):
 * popover menus, export menu, column picker, date shortcuts, filter chips,
 * sortable table headers.
 */
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Sheet,
  X,
} from "lucide-react";

/* ---------------- Popover ---------------- */
export function Popover({ trigger, children, align = "right", width = "w-56" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={`card absolute z-40 mt-2 p-1.5 shadow-lg ${width} ${align === "right" ? "right-0" : "left-0"}`}
          onClick={(e) => e.target.closest("[data-close]") && setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, children, onClick, disabled }) {
  const Icon = icon;
  return (
    <button
      type="button"
      data-close
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      {Icon && <Icon className="h-4 w-4 text-gray-400" />}
      {children}
    </button>
  );
}

/* ---------------- Export menu ---------------- */
export function ExportMenu({ onCSV, onExcel, onPDF, onPrint, disabled, children }) {
  return (
    <Popover
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} disabled={disabled} className="btn btn-secondary">
          <Download className="h-4 w-4" /> Export <ChevronDown className="h-3.5 w-3.5" />
        </button>
      )}
    >
      {onPDF && (
        <MenuItem icon={FileText} onClick={onPDF}>
          PDF
        </MenuItem>
      )}
      {onExcel && (
        <MenuItem icon={FileSpreadsheet} onClick={onExcel}>
          Excel
        </MenuItem>
      )}
      {onCSV && (
        <MenuItem icon={Sheet} onClick={onCSV}>
          CSV
        </MenuItem>
      )}
      {onPrint && (
        <MenuItem icon={Printer} onClick={onPrint}>
          Print
        </MenuItem>
      )}
      {children && <div className="mt-1 border-t border-gray-100 px-2.5 pb-1 pt-2 dark:border-gray-800">{children}</div>}
    </Popover>
  );
}

/* ---------------- Column picker ---------------- */
export function ColumnsMenu({ columns, visible, onToggle }) {
  return (
    <Popover
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="btn btn-secondary">
          <Columns3 className="h-4 w-4" /> Columns
        </button>
      )}
      width="w-52"
    >
      <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Show columns</p>
      {Object.entries(columns).map(([key, label]) => (
        <label
          key={key}
          className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <input
            type="checkbox"
            checked={!!visible[key]}
            onChange={() => onToggle(key)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          {label}
        </label>
      ))}
    </Popover>
  );
}

/* ---------------- Date shortcuts ---------------- */
const DATE_SHORTCUTS = [
  ["today", "Today"],
  ["thisWeek", "This week"],
  ["thisMonth", "This month"],
  ["lastMonth", "Last month"],
  ["last3Months", "Last 3 months"],
  ["thisFinancialYear", "This FY"],
];

export function DateShortcuts({ onSelect, onClear, shortcuts = DATE_SHORTCUTS, hasDates }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shortcuts.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onSelect(key)}
          className="rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
        >
          {label}
        </button>
      ))}
      {hasDates && (
        <button type="button" onClick={onClear} className="px-2 py-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400">
          Clear dates
        </button>
      )}
    </div>
  );
}

/* ---------------- Filter chips ---------------- */
export function FilterChips({ chips, onRemove, onClearAll }) {
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span key={chip.key} className="badge badge-blue gap-1 py-1 pl-2.5 pr-1.5">
          {chip.label}
          <button
            type="button"
            onClick={() => onRemove(chip.key)}
            className="rounded-full p-0.5 hover:bg-blue-100 dark:hover:bg-blue-900"
            aria-label={`Remove ${chip.label}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <button type="button" onClick={onClearAll} className="text-xs font-medium text-gray-500 hover:text-gray-900 hover:underline dark:hover:text-gray-100">
        Clear all
      </button>
    </div>
  );
}

/* ---------------- Sortable header ---------------- */
export function SortTh({ label, sortKey, activeKey, direction, onSort, className = "" }) {
  const active = activeKey === sortKey;
  const Icon = !active ? ArrowUpDown : direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-gray-900 dark:hover:text-gray-100 ${active ? "text-gray-900 dark:text-gray-100" : ""}`}
      >
        {label}
        <Icon className={`h-3 w-3 ${active ? "" : "opacity-40"}`} />
      </button>
    </th>
  );
}

/* ---------------- Filter field wrapper ---------------- */
export function Field({ label, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="label text-xs">{label}</span>
      {children}
    </label>
  );
}

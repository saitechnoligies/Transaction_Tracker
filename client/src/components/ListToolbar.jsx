import { Search } from "lucide-react";

/** Search box (+ optional filters on the right) used above every list. */
export default function ListToolbar({ search, onSearch, placeholder = "Search…", children, count }) {
  return (
    <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center dark:border-gray-800">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="input pl-9"
        />
      </div>
      <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
        {children}
        {count !== undefined && <span className="muted text-xs">{count} records</span>}
      </div>
    </div>
  );
}

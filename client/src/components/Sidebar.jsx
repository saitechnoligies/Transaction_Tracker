import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FileText,
  Package,
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  BarChart3,
  Wallet,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";

const menuSections = [
  {
    items: [{ label: "Dashboard", path: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Masters",
    items: [
      { label: "Contacts", path: "/contacts", icon: Users },
      { label: "Tenders", path: "/tenders", icon: FileText },
      { label: "Items", path: "/items", icon: Package },
    ],
  },
  {
    title: "Transactions",
    items: [
      { label: "Debits", path: "/transactions/debit", icon: ArrowDownCircle },
      { label: "Payments", path: "/transactions/credit/list", icon: ArrowUpCircle },
    ],
  },
  {
    title: "Reports",
    items: [
      { label: "Vendor Ledger", path: "/reports/vendor-ledger", icon: BookOpen },
      { label: "Project Ledger", path: "/reports/project-ledger", icon: BarChart3 },
    ],
  },
];

/**
 * collapsed  – desktop icon-only mode
 * mobileOpen – phone drawer visible
 */
function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }) {
  const showLabels = !collapsed || mobileOpen;

  return (
    <>
      {/* Phone backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-gray-900/40 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-gray-200 bg-white transition-all duration-200
          dark:border-gray-800 dark:bg-gray-900
          lg:static lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          ${showLabels ? "w-64" : "w-[72px]"}`}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-4 dark:border-gray-800">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            {showLabels && (
              <span className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                Transaction Tracker
              </span>
            )}
          </div>
          <button onClick={onCloseMobile} className="icon-btn lg:hidden" aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {menuSections.map((section, i) => (
            <div key={section.title || i} className="space-y-1">
              {section.title &&
                (showLabels ? (
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    {section.title}
                  </p>
                ) : (
                  <div className="mx-3 mb-2 border-t border-gray-100 dark:border-gray-800" />
                ))}

              {section.items.map(({ label, path, icon }) => {
                const Icon = icon;
                return (
                <NavLink
                  key={path}
                  to={path}
                  title={showLabels ? undefined : label}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors
                    ${showLabels ? "" : "justify-center"}
                    ${
                      isActive
                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {showLabels && <span className="truncate">{label}</span>}
                </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Collapse (desktop only) */}
        <div className="hidden border-t border-gray-200 p-3 lg:block dark:border-gray-800">
          <button
            onClick={onToggleCollapsed}
            className={`btn btn-ghost w-full ${collapsed ? "px-0" : "justify-start"}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;

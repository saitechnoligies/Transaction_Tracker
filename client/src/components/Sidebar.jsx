import { useState } from "react";
import { NavLink } from "react-router-dom";

const menuSections = [
  {
    title: "Contacts",
    items: [{ label: "Contacts", path: "/contacts", icon: "👥" }],
  },
  {
    title: "Tenders & Items",
    items: [
      { label: "Tenders", path: "/tenders", icon: "📋" },
      { label: "Items", path: "/items", icon: "📦" },
    ],
  },
  {
    title: "Transactions",
    collapsible: true,
    items: [
      { label: "Debit Transactions", path: "/transactions/debit", icon: "➖" },
      {
        label: "Credit / Payments",
        path: "/transactions/credit/list",
        icon: "➕",
      },
    ],
  },
  {
    title: "Reports",
    items: [
      { label: "Vendor Ledger", path: "/reports/vendor-ledger", icon: "📒" },
      { label: "Project Ledger", path: "/reports/project-ledger", icon: "📊" },
    ],
  },
];

function Sidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const [openSection, setOpenSection] = useState("Transactions");

  return (
    <aside
      className={`bg-gray-900 text-white transition-all duration-300
      ${isOpen ? "w-64" : "w-16"}
      flex flex-col h-screen`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-700">
        {isOpen && (
          <h1 className="text-lg font-semibold tracking-wide">
            Transaction Tracker
          </h1>
        )}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-xl hover:text-blue-400 transition"
          aria-label="Toggle Sidebar"
        >
          ☰
        </button>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-4">
        {menuSections.map((section) => {
          const isCollapsible = section.collapsible;
          const isExpanded = openSection === section.title;

          return (
            <div key={section.title}>
              {/* Section Title */}
              {isOpen && (
                <button
                  onClick={() =>
                    isCollapsible &&
                    setOpenSection(isExpanded ? "" : section.title)
                  }
                  className={`w-full px-4 mb-1 flex justify-between items-center
                  text-xs uppercase tracking-wider text-gray-400
                  ${isCollapsible ? "hover:text-gray-300" : ""}`}
                >
                  {section.title}
                  {isCollapsible && (
                    <span
                      className={`transition-transform ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    >
                      ▶
                    </span>
                  )}
                </button>
              )}

              {/* Menu Items */}
              {(isExpanded || !isCollapsible || !isOpen) &&
                section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-4 py-2 text-sm
                      transition-all duration-200
                      hover:bg-gray-800
                      ${
                        isActive
                          ? "bg-gray-800 border-l-4 border-blue-500 text-white"
                          : "text-gray-300"
                      }`
                    }
                    title={!isOpen ? item.label : ""}
                  >
                    <span className="text-lg group-hover:scale-110 transition">
                      {item.icon}
                    </span>
                    {isOpen && <span className="truncate">{item.label}</span>}
                  </NavLink>
                ))}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-700 text-xs text-gray-400">
        {isOpen ? "© 2026 Transaction Tracker" : "©"}
      </div>
    </aside>
  );
}

export default Sidebar;

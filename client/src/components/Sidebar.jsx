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
  const [isOpen, setIsOpen] = useState(false);
  const [openSection, setOpenSection] = useState("Transactions");

  return (
    <aside
      className={`bg-white border-r border-gray-200 transition-all duration-300
      ${isOpen ? "w-64" : "w-16"}
      flex flex-col h-screen`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100">
        {isOpen && (
          <h1 className="text-base font-semibold text-gray-800">Tracker</h1>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-gray-500 hover:text-gray-800 transition"
        >
          ☰
        </button>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-6">
        {menuSections.map((section) => {
          const isCollapsible = section.collapsible;
          const isExpanded = openSection === section.title;

          return (
            <div key={section.title} className="space-y-1">
              {/* Section Title */}
              {isOpen && (
                <button
                  onClick={() =>
                    isCollapsible &&
                    setOpenSection(isExpanded ? "" : section.title)
                  }
                  className={`w-full px-4 text-xs font-medium uppercase tracking-wider
                  text-gray-400 flex justify-between items-center`}
                >
                  {section.title}
                  {isCollapsible && (
                    <span
                      className={`text-gray-400 transition-transform ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    >
                      ▶
                    </span>
                  )}
                </button>
              )}

              {/* Items */}
              {(isExpanded || !isCollapsible || !isOpen) &&
                section.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={!isOpen ? item.label : ""}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition
                      ${
                        isActive
                          ? "bg-blue-50 text-blue-600 font-medium"
                          : "text-gray-600 hover:bg-gray-100"
                      }`
                    }
                  >
                    <span className="text-base group-hover:scale-110 transition">
                      {item.icon}
                    </span>

                    {isOpen && <span>{item.label}</span>}
                  </NavLink>
                ))}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-100 text-xs text-gray-400">
        {isOpen ? "© 2026 Tracker" : "©"}
      </div>
    </aside>
  );
}

export default Sidebar;

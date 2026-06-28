import { formatCurrency, formatCompactCurrency } from "../../utils/exportPayments";

function SummaryCard({ label, value, tooltip, color = "blue", icon }) {
  const colorMap = {
    blue: "bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/20 dark:border-blue-900/50 dark:text-blue-400",
    green: "bg-green-50 border-green-200 text-green-900 dark:bg-green-950/20 dark:border-green-900/50 dark:text-green-400",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400",
    purple: "bg-purple-50 border-purple-200 text-purple-900 dark:bg-purple-950/20 dark:border-purple-900/50 dark:text-purple-400",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-900 dark:bg-indigo-950/20 dark:border-indigo-900/50 dark:text-indigo-400",
    pink: "bg-pink-50 border-pink-200 text-pink-900 dark:bg-pink-950/20 dark:border-pink-900/50 dark:text-pink-400",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-900 dark:bg-yellow-950/20 dark:border-yellow-900/50 dark:text-yellow-400",
    orange: "bg-orange-50 border-orange-200 text-orange-900 dark:bg-orange-950/20 dark:border-orange-900/50 dark:text-orange-400",
    cyan: "bg-cyan-50 border-cyan-200 text-cyan-900 dark:bg-cyan-950/20 dark:border-cyan-900/50 dark:text-cyan-400",
    rose: "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400",
    teal: "bg-teal-50 border-teal-200 text-teal-900 dark:bg-teal-950/20 dark:border-teal-900/50 dark:text-teal-400"
  };

  return (
    <div 
      className={`min-w-[170px] min-h-[110px] flex-shrink-0 border rounded-2xl p-4.5 shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-md flex flex-col justify-between gap-3 ${colorMap[color] || colorMap.blue}`}
      title={tooltip}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider opacity-75 whitespace-normal break-words">{label}</p>
        {icon && <span className="text-2xl opacity-75 flex-shrink-0 select-none">{icon}</span>}
      </div>
      <h4 className="text-lg sm:text-xl md:text-2xl font-extrabold font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
        {value}
      </h4>
    </div>
  );
}

export default function PaymentSummaryCards({ summary }) {
  const cards = [
    { label: "Total Payments", value: summary.totalPayments, color: "blue", icon: "📊" },
    { label: "Total Paid", value: formatCompactCurrency(summary.totalAmount), tooltip: formatCurrency(summary.totalAmount), color: "green", icon: "💰" },
    { label: "Unique Vendors", value: summary.uniqueVendors, color: "purple", icon: "🤝" },
    { label: "Average Payment", value: formatCompactCurrency(summary.averagePayment), tooltip: formatCurrency(summary.averagePayment), color: "orange", icon: "⚖️" },
    { label: "Highest Payment", value: formatCompactCurrency(summary.highestPayment), tooltip: formatCurrency(summary.highestPayment), color: "rose", icon: "🏆" },
    { label: "Lowest Payment", value: formatCompactCurrency(summary.lowestPayment), tooltip: formatCurrency(summary.lowestPayment), color: "cyan", icon: "📉" },
    { label: "Median Payment", value: formatCompactCurrency(summary.medianPayment), tooltip: formatCurrency(summary.medianPayment), color: "indigo", icon: "📊" },
    { label: "Today's Payments", value: formatCompactCurrency(summary.todayPayments), tooltip: formatCurrency(summary.todayPayments), color: "pink", icon: "📅" },
    { label: "This Month Paid", value: formatCompactCurrency(summary.thisMonthPayments), tooltip: formatCurrency(summary.thisMonthPayments), color: "teal", icon: "📅" },
    { label: "Total Vendors Paid", value: summary.totalVendorsPaid, color: "emerald", icon: "🏢" },
    { label: "Top Frequent Vendor", value: summary.mostFrequentlyPaidVendor, color: "yellow", icon: "👑" },
    { label: "Most Used Mode", value: summary.mostUsedPaymentMode, color: "purple", icon: "💳" }
  ];

  return (
    <div className="space-y-3">
      <h3 className="text-xs uppercase tracking-wider font-extrabold text-gray-500 dark:text-gray-400 select-none">
        Payments Statistics Dashboard
      </h3>
      <div className="flex overflow-x-auto pb-3 gap-4 snap-x sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5 scrollbar-thin">
        {cards.map((card, index) => (
          <div key={index} className="snap-start min-w-[200px] sm:min-w-0">
            <SummaryCard
              label={card.label}
              value={card.value}
              tooltip={card.tooltip}
              color={card.color}
              icon={card.icon}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { formatCurrency } from "../../utils/exportPayments";

const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload && payload.length) {
    return (
      <div className={`p-3 rounded-lg border shadow-md ${
        darkMode ? "bg-gray-900 border-gray-800 text-white" : "bg-white border-gray-200 text-gray-900"
      }`}>
        <p className="text-xs font-semibold mb-1">{label}</p>
        {payload.map((item, idx) => (
          <p key={idx} className="text-xs font-medium" style={{ color: item.color }}>
            {item.name}: {typeof item.value === "number" ? formatCurrency(item.value) : item.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function PaymentAnalytics({ credits = [], insights = {}, darkMode }) {
  // Safe array wrapper to prevent null/undefined crashes
  const safeCredits = useMemo(() => (Array.isArray(credits) ? credits : []), [credits]);

  // Safe default values
  const largestVal = insights?.largestPayment || 0;
  const smallestVal = insights?.smallestPayment || 0;
  const avgDailyVal = insights?.avgDailyPayment || 0;
  const avgMonthlyVal = insights?.avgMonthlyPayment || 0;
  const todayVal = insights?.totalPaymentsToday || 0;
  const weekVal = insights?.totalPaymentsThisWeek || 0;
  const usedMode = insights?.mostUsedPaymentMode || "—";

  // Mode Color Mapping
  const getModeColor = (mode) => {
    const m = String(mode || "").toUpperCase();
    if (m === "CASH") return "#10B981";
    if (m === "BANK") return "#3B82F6";
    if (m === "UPI") return "#8B5CF6";
    if (m === "CHEQUE") return "#F59E0B";
    return "#6B7280"; // Other
  };

  // Prepared data sets
  const monthlyData = useMemo(() => {
    const map = {};
    safeCredits.forEach(c => {
      if (!c?.paymentDate) return;
      const m = c.paymentDate.split("T")[0].substring(0, 7);
      map[m] = (map[m] || 0) + Number(c.totalPaidAmount || 0);
    });
    return Object.entries(map)
      .map(([name, Amount]) => ({ name, Amount: Amount || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [safeCredits]);

  const vendorSpend = useMemo(() => {
    const map = {};
    safeCredits.forEach(c => {
      if (c?.vendorId?.name) {
        map[c.vendorId.name] = (map[c.vendorId.name] || 0) + Number(c.totalPaidAmount || 0);
      }
    });
    return Object.entries(map)
      .map(([name, Amount]) => ({ name, Amount: Amount || 0 }))
      .sort((a, b) => b.Amount - a.Amount);
  }, [safeCredits]);

  const topVendorsData = useMemo(() => vendorSpend.slice(0, 10), [vendorSpend]);

  const modeData = useMemo(() => {
    const map = {};
    safeCredits.forEach(c => {
      if (c?.paymentMode) {
        map[c.paymentMode] = (map[c.paymentMode] || 0) + Number(c.totalPaidAmount || 0);
      }
    });
    return Object.entries(map).map(([name, value]) => ({ name, value: value || 0 }));
  }, [safeCredits]);

  const dailyData = useMemo(() => {
    const map = {};
    safeCredits.forEach(c => {
      if (!c?.paymentDate) return;
      const day = c.paymentDate.split("T")[0];
      map[day] = (map[day] || 0) + Number(c.totalPaidAmount || 0);
    });
    return Object.entries(map)
      .map(([name, Amount]) => ({ name, Amount: Amount || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(-15);
  }, [safeCredits]);

  const weeklyData = useMemo(() => {
    const map = {};
    safeCredits.forEach(c => {
      if (!c?.paymentDate) return;
      const d = new Date(c.paymentDate);
      if (isNaN(d.getTime())) return;
      const year = d.getFullYear();
      const oneJan = new Date(year, 0, 1);
      const numberOfDays = Math.floor((d - oneJan) / (24 * 60 * 60 * 1000));
      const week = Math.ceil((d.getDay() + 1 + numberOfDays) / 7);
      const weekLabel = `${year}-W${String(week).padStart(2, "0")}`;
      map[weekLabel] = (map[weekLabel] || 0) + Number(c.totalPaidAmount || 0);
    });
    return Object.entries(map)
      .map(([name, Amount]) => ({ name, Amount: Amount || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(-10);
  }, [safeCredits]);

  const heatmapData = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const map = days.reduce((acc, d) => ({ ...acc, [d]: 0 }), {});
    safeCredits.forEach(c => {
      if (!c?.paymentDate) return;
      const d = new Date(c.paymentDate);
      if (isNaN(d.getTime())) return;
      const idx = d.getDay();
      map[days[idx]] += Number(c.totalPaidAmount || 0);
    });
    return Object.entries(map).map(([name, Amount]) => ({ name, Amount: Amount || 0 }));
  }, [safeCredits]);

  // If no data exists show "No analytics available"
  if (safeCredits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-2xl shadow-sm text-center">
        <span className="text-5xl block animate-bounce" role="img" aria-label="No data">📊</span>
        <p className="font-extrabold text-gray-900 dark:text-gray-100 text-lg mt-4">No analytics available</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xs">Record payments in the database to display dynamic spending visualisations.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI Analytical Insights list */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider select-none">Analytical Insights</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          
          <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 transition duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Largest vs Smallest</span>
            <p className="text-sm font-semibold mt-2 text-gray-900 dark:text-gray-100">
              Max: <span className="font-mono text-blue-700 dark:text-blue-400">{formatCurrency(largestVal)}</span>
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Min: <span className="font-mono text-blue-700 dark:text-blue-400">{formatCurrency(smallestVal)}</span>
            </p>
          </div>

          <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 transition duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Average Frequency Spend</span>
            <p className="text-sm font-semibold mt-2 text-gray-900 dark:text-gray-100">
              Daily Avg: <span className="font-mono text-blue-700 dark:text-blue-400">{formatCurrency(avgDailyVal)}</span>
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Monthly Avg: <span className="font-mono text-blue-700 dark:text-blue-400">{formatCurrency(avgMonthlyVal)}</span>
            </p>
          </div>

          <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 transition duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Top Vendor & Mode</span>
            <p className="text-sm font-semibold mt-2 text-gray-900 dark:text-gray-100 truncate" title={insights?.topVendor}>
              Vendor: {insights?.topVendor || "—"}
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate" title={insights?.topPaymentMode}>
              Mode: {insights?.topPaymentMode || "—"}
            </p>
          </div>

          <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 transition duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Current Periods Payments</span>
            <p className="text-sm font-semibold mt-2 text-gray-900 dark:text-gray-100">
              Today: <span className="font-mono text-green-700 dark:text-green-400">{formatCurrency(todayVal)}</span>
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              This Week: <span className="font-mono text-green-700 dark:text-green-400">{formatCurrency(weekVal)}</span>
            </p>
          </div>

          <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 transition duration-300 hover:scale-[1.02] hover:shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Growth / Peak Performer</span>
            <p className="text-sm font-semibold mt-2 text-gray-900 dark:text-gray-100 truncate" title={insights?.fastestGrowingVendor}>
              Top Avg: {insights?.fastestGrowingVendor || "—"}
            </p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Frequent Mode: <span className="text-blue-700 dark:text-blue-400 font-bold">{usedMode}</span>
            </p>
          </div>
        </div>
      </div>

      {/* 2x3 Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Monthly Payment Trend */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Monthly Payment Trend</h4>
          <div className="h-72 w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#374151" : "#e5e7eb"} />
                  <XAxis dataKey="name" stroke={darkMode ? "#9ca3af" : "#4b5563"} />
                  <YAxis stroke={darkMode ? "#9ca3af" : "#4b5563"} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                  <Area type="monotone" dataKey="Amount" name="Payment Amount" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorArea)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No monthly data available</div>
            )}
          </div>
        </div>

        {/* Top 10 Vendors by Amount */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Top 10 Vendors by Amount</h4>
          <div className="h-72 w-full">
            {topVendorsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topVendorsData} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#374151" : "#e5e7eb"} />
                  <XAxis type="number" stroke={darkMode ? "#9ca3af" : "#4b5563"} tickFormatter={(val) => `₹${val}`} />
                  <YAxis dataKey="name" type="category" stroke={darkMode ? "#9ca3af" : "#4b5563"} width={75} />
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                  <Bar dataKey="Amount" name="Total Paid" fill="#2563EB">
                    {topVendorsData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={idx === 0 ? "#10B981" : "#2563EB"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No vendor data available</div>
            )}
          </div>
        </div>

        {/* Payment Mode Distribution */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Payment Mode Distribution</h4>
          <div className="h-72 w-full">
            {modeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={modeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {modeData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={getModeColor(entry.name)} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No payment mode data available</div>
            )}
          </div>
        </div>

        {/* Weekly Payment Trend */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Weekly Payment Trend</h4>
          <div className="h-72 w-full">
            {weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#374151" : "#e5e7eb"} />
                  <XAxis dataKey="name" stroke={darkMode ? "#9ca3af" : "#4b5563"} />
                  <YAxis stroke={darkMode ? "#9ca3af" : "#4b5563"} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                  <Legend />
                  <Line type="monotone" dataKey="Amount" name="Weekly Paid" stroke="#06B6D4" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No weekly data available</div>
            )}
          </div>
        </div>

        {/* Daily Payment Trend */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Daily Payment Trend (Last 15 active days)</h4>
          <div className="h-72 w-full">
            {dailyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#374151" : "#e5e7eb"} />
                  <XAxis dataKey="name" stroke={darkMode ? "#9ca3af" : "#4b5563"} />
                  <YAxis stroke={darkMode ? "#9ca3af" : "#4b5563"} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                  <Legend />
                  <Line type="monotone" dataKey="Amount" name="Daily Paid" stroke="#06B6D4" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No daily data available</div>
            )}
          </div>
        </div>

        {/* Payment Heatmap */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 transition duration-300 hover:scale-[1.02] hover:shadow-md">
          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Payment Heatmap (Day-of-Week distribution)</h4>
          <div className="h-72 w-full">
            {heatmapData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={heatmapData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#374151" : "#e5e7eb"} />
                  <XAxis dataKey="name" stroke={darkMode ? "#9ca3af" : "#4b5563"} />
                  <YAxis stroke={darkMode ? "#9ca3af" : "#4b5563"} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip content={<CustomTooltip darkMode={darkMode} />} />
                  <Bar dataKey="Amount" name="Paid Amount" fill="#3B82F6">
                    {heatmapData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={getModeColor(idx % 2 === 0 ? "Bank" : "UPI")} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">No day-of-week data available</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

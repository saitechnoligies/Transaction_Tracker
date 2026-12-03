import { Amount, StatCard } from "../ui";
import { modeLabel } from "../../utils/format";

export default function PaymentSummaryCards({ summary }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label="Payments" value={summary.totalPayments} hint={`${summary.uniqueVendors} vendors`} />
      <StatCard label="Total paid" value={<Amount value={summary.totalAmount} />} tone="green" />
      <StatCard label="This month" value={<Amount value={summary.thisMonthPayments} />} hint={<>Today <Amount value={summary.todayPayments} /></>} />
      <StatCard
        label="Average payment"
        value={<Amount value={summary.averagePayment} />}
        hint={summary.mostUsedPaymentMode && summary.mostUsedPaymentMode !== "—" ? `Mostly ${modeLabel(summary.mostUsedPaymentMode)}` : undefined}
      />
    </div>
  );
}

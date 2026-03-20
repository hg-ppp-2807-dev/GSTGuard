// components/ReportsSummary.tsx
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

interface Props {
  totalInvoices: number;
  totalEligible: number;
  totalBlocked:  number;
  totalPending:  number;
  totalGST:      number;
  errorCount:    number;
}

function inr(n: number) {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function ReportsSummary({
  totalInvoices,
  totalEligible,
  totalBlocked,
  totalPending,
  totalGST,
  errorCount,
}: Props) {
  const itcRecoveryRate =
    totalGST > 0
      ? Math.round((totalEligible / totalGST) * 100)
      : 0;

  const stats = [
    {
      label: "Invoices analyzed",
      value: totalInvoices.toString(),
      sub:   "",
      icon:  FileText,
      color: "text-blue-400",
      bg:    "bg-blue-500/8",
    },
    {
      label: "Eligible ITC",
      value: inr(totalEligible),
      sub:   `${itcRecoveryRate}% of total GST`,
      icon:  CheckCircle,
      color: "text-emerald-400",
      bg:    "bg-emerald-500/8",
    },
    {
      label: "Blocked [S.17(5)]",
      value: inr(totalBlocked),
      sub:   totalBlocked > 0 ? "Cannot be claimed" : "None blocked",
      icon:  XCircle,
      color: "text-red-400",
      bg:    "bg-red-500/8",
    },
    {
      label: "RCM pending",
      value: inr(totalPending),
      sub:   totalPending > 0 ? "Pay tax first" : "None pending",
      icon:  Clock,
      color: "text-amber-400",
      bg:    "bg-amber-500/8",
    },
    {
      label: "Total GST paid",
      value: inr(totalGST),
      sub:   "Across all invoices",
      icon:  TrendingUp,
      color: "text-purple-400",
      bg:    "bg-purple-500/8",
    },
    {
      label: "Compliance errors",
      value: errorCount.toString(),
      sub:   errorCount > 0 ? "Need attention" : "All clear",
      icon:  AlertTriangle,
      color: errorCount > 0 ? "text-red-400" : "text-emerald-400",
      bg:    errorCount > 0 ? "bg-red-500/8" : "bg-emerald-500/8",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {stats.map(({ label, value, sub, icon: Icon, color, bg }) => (
        <div key={label} className="card p-5">
          <div className="flex items-start justify-between mb-3">
            <p className="label">{label}</p>
            <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center shrink-0`}>
              <Icon size={14} className={color} />
            </div>
          </div>
          <p className="text-xl font-black font-mono text-slate-100">{value}</p>
          {sub && <p className="text-[11px] text-slate-600 font-mono mt-1">{sub}</p>}
        </div>
      ))}
    </div>
  );
}

// components/AnalysisHistory.tsx
import { CheckCircle, XCircle, AlertTriangle, Info } from "lucide-react";
import { AnalysisRecord, ITCStatus } from "@/types";

interface Props {
  records: AnalysisRecord[];
}

function StatusDot({ status }: { status: ITCStatus }) {
  const map: Record<ITCStatus, React.ReactNode> = {
    ELIGIBLE:          <CheckCircle  size={12} className="text-emerald-400" />,
    BLOCKED:           <XCircle      size={12} className="text-red-400"     />,
    PARTIALLY_ELIGIBLE:<AlertTriangle size={12} className="text-amber-400"  />,
    RCM_PENDING:       <Info         size={12} className="text-amber-400"   />,
    TIME_BARRED:       <XCircle      size={12} className="text-red-400"     />,
    INVALID_GSTIN:     <XCircle      size={12} className="text-red-400"     />,
  };
  return <>{map[status] ?? map.BLOCKED}</>;
}

const STATUS_LABEL: Record<ITCStatus, string> = {
  ELIGIBLE:          "Eligible",
  BLOCKED:           "Blocked",
  PARTIALLY_ELIGIBLE:"Partial",
  RCM_PENDING:       "RCM",
  TIME_BARRED:       "Time-barred",
  INVALID_GSTIN:     "Bad GSTIN",
};

function inr(n: number) {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function AnalysisHistory({ records }: Props) {
  if (!records.length) return null;

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[540px]">
          <thead>
            <tr className="border-b" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
              {["Invoice", "Supplier", "Date", "Total", "Eligible ITC", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left label font-normal whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr
                key={r.id}
                className="border-b hover:bg-white/[0.015] transition-colors"
                style={{
                  borderColor: "rgba(255,255,255,0.035)",
                  borderBottom: i === records.length - 1 ? "none" : undefined,
                }}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {r.flag_errors > 0
                      ? <AlertTriangle size={11} className="text-red-400 shrink-0" />
                      : r.flag_warnings > 0
                      ? <AlertTriangle size={11} className="text-amber-400 shrink-0" />
                      : <CheckCircle   size={11} className="text-emerald-400/50 shrink-0" />}
                    <span className="font-mono text-slate-400 truncate max-w-[100px]">
                      {r.invoice_number || "—"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-400 truncate max-w-[130px]">
                  {r.supplier_name || "—"}
                </td>
                <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">
                  {new Date(r.invoice_date).toLocaleDateString("en-IN", {
                    day: "2-digit", month: "short", year: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                  {inr(r.grand_total)}
                </td>
                <td className="px-4 py-3 font-mono text-emerald-400 whitespace-nowrap">
                  {inr(r.eligible_itc)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <StatusDot status={r.itc_status} />
                    <span className="text-slate-500">{STATUS_LABEL[r.itc_status] ?? r.itc_status}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

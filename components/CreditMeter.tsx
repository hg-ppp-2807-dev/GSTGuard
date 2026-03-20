// components/CreditMeter.tsx
import Link from "next/link";
import { Zap, ArrowRight } from "lucide-react";

interface Props {
  used: number;
  limit: number;
  plan: string;
}

export function CreditMeter({ used, limit, plan }: Props) {
  const left   = limit - used;
  const pct    = Math.min((used / limit) * 100, 100);
  const isFull = left === 0;
  const isLow  = pct >= 80 && !isFull;

  const barColor = isFull ? "#ef4444" : isLow ? "#f59e0b" : "#10b981";

  return (
    <div
      className="card p-5 flex items-center gap-5"
      style={
        isFull
          ? { borderColor: "rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.03)" }
          : isLow
          ? { borderColor: "rgba(245,158,11,0.2)", background: "rgba(245,158,11,0.03)" }
          : {}
      }
    >
      {/* Icon */}
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `${barColor}18` }}
      >
        <Zap size={17} style={{ color: barColor }} />
      </div>

      {/* Meter */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-sm font-medium">
            <span className="font-mono font-bold" style={{ color: barColor }}>{left}</span>
            <span className="text-slate-500"> / {limit} analyses remaining</span>
          </p>
          <span className="text-[10px] font-mono text-slate-600">{plan}</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-1.5 rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, background: barColor }}
          />
        </div>
      </div>

      {/* Upgrade CTA when critical */}
      {(isFull || isLow) && (
        <Link
          href="/dashboard/billing"
          className="shrink-0 flex items-center gap-1 text-xs font-semibold bg-[#f59e0b] text-[#080c14] px-3 py-1.5 rounded-lg hover:bg-[#fbbf24] transition-colors whitespace-nowrap"
        >
          {isFull ? "Upgrade" : "Get more"}
          <ArrowRight size={11} />
        </Link>
      )}
    </div>
  );
}

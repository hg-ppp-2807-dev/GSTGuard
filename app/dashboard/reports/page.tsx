// app/dashboard/reports/page.tsx
import { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import AnalysisRecord from "@/lib/models/AnalysisRecord";
import { redirect } from "next/navigation";
import { AnalysisHistory } from "@/components/AnalysisHistory";
import { ReportsSummary } from "@/components/ReportsSummary";
import { ExportButton } from "@/components/ExportButton";
import { FileBarChart2 } from "lucide-react";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();
  if (!dbUser) redirect("/login");

  const rawRecords = await AnalysisRecord.find({ userId: sessionUser.id })
    .sort({ processed_at: -1 })
    .limit(100)
    .lean();

  const all = rawRecords.map(doc => ({
    ...doc,
    id: doc._id.toString(),
    user_id: doc.userId.toString()
  })) as any[];


  const totalEligible = all.reduce((s, r) => s + (r.eligible_itc ?? 0), 0);
  const totalBlocked  = all.reduce((s, r) => s + (r.blocked_itc  ?? 0), 0);
  const totalPending  = all.reduce((s, r) => s + (r.pending_itc  ?? 0), 0);
  const totalGST      = all.reduce((s, r) => s + (r.total_gst    ?? 0), 0);
  const errorCount    = all.filter((r) => r.flag_errors > 0).length;

  return (
    <div className="max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black mb-1">Reports</h1>
          <p className="text-slate-500 text-sm">
            {all.length > 0
              ? `${all.length} invoice${all.length !== 1 ? "s" : ""} analysed`
              : "No invoices analysed yet"}
          </p>
        </div>

        {all.length > 0 && (
          <ExportButton recordCount={all.length} />
        )}
      </div>

      {all.length === 0 ? (
        /* Empty state */
        <div className="card p-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-4">
            <FileBarChart2 size={24} className="text-slate-600" />
          </div>
          <p className="label mb-2">No analyses yet</p>
          <p className="text-sm text-slate-500 mb-6">
            Upload your first invoice to see your ITC history here.
          </p>
          <a
            href="/dashboard/upload"
            className="btn-gold inline-flex text-sm"
          >
            Analyze an invoice
          </a>
        </div>
      ) : (
        <>
          <ReportsSummary
            totalInvoices={all.length}
            totalEligible={totalEligible}
            totalBlocked={totalBlocked}
            totalPending={totalPending}
            totalGST={totalGST}
            errorCount={errorCount}
          />

          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="label">All analyses</p>
              <p className="text-[11px] font-mono text-slate-600">
                Showing {all.length} most recent
              </p>
            </div>
            <AnalysisHistory records={all} />
          </div>
        </>
      )}
    </div>
  );
}

// app/dashboard/page.tsx
import { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import AnalysisRecord from "@/lib/models/AnalysisRecord";
import { redirect } from "next/navigation";
import { UploadForm } from "@/components/UploadForm";
import { AnalysisHistory } from "@/components/AnalysisHistory";
import { CreditMeter } from "@/components/CreditMeter";
import { Zap } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  
  // Fetch user profile
  const dbUser = await User.findById(sessionUser.id).lean();
  if (!dbUser) redirect("/login");

  // Map to old Supabase schema for components
  const profile = {
    full_name: dbUser.fullName,
    credits_used: dbUser.creditsUsed,
    credits_limit: dbUser.creditsLimit,
    plan: dbUser.plan,
  };

  const user = { email: dbUser.email };

  // Fetch last 20 analysis records
  const rawRecords = await AnalysisRecord.find({ userId: sessionUser.id })
    .sort({ processed_at: -1 })
    .limit(20)
    .lean();
    
  // Map _id and nested OIDs to strings  
  const records = rawRecords.map(doc => ({
    ...doc,
    id: doc._id.toString(),
    user_id: doc.userId.toString()
  })) as any[];

  const creditsUsed = profile?.credits_used ?? 0;
  const creditsLimit = profile?.credits_limit ?? 10;
  const creditsLeft = creditsLimit - creditsUsed;
  const greeting = getGreeting();

  return (
    <div className="space-y-8 max-w-3xl">

      {/* ── Header ── */}
      <div className="anim-1">
        <h1 className="text-2xl font-black">
          {greeting},{" "}
          <span className="text-[#f59e0b]">
            {profile?.full_name?.split(" ")[0] ?? user.email?.split("@")[0] ?? "there"}
          </span>
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Upload an invoice to check ITC eligibility
        </p>
      </div>

      {/* ── Credit meter ── */}
      <div className="anim-2">
        <CreditMeter used={creditsUsed} limit={creditsLimit} plan={profile?.plan ?? "FREE"} />
      </div>

      {/* ── Upload area ── */}
      <div className="anim-3">
        <div className="flex items-center gap-2 mb-3">
          <p className="label">Analyze invoice</p>
          {creditsLeft > 0 && (
            <span className="flex items-center gap-1 text-[10px] font-mono text-amber-400 bg-amber-500/8 border border-amber-500/20 rounded-full px-2 py-0.5">
              <Zap size={9} />
              {creditsLeft} {creditsLeft === 1 ? "credit" : "credits"} left
            </span>
          )}
        </div>
        <UploadForm creditsLeft={creditsLeft} />
      </div>

      {/* ── Recent history ── */}
      {records && records.length > 0 && (
        <div className="anim-4">
          <p className="label mb-3">Recent analyses</p>
          <AnalysisHistory records={records} />
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

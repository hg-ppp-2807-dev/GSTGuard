// app/dashboard/upload/page.tsx
import { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { redirect } from "next/navigation";
import { UploadForm } from "@/components/UploadForm";
import { Lock } from "lucide-react";

export const metadata: Metadata = { title: "Analyze Invoice" };

export default async function UploadPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();
  if (!dbUser) redirect("/login");

  const creditsLeft =
    (dbUser.creditsLimit ?? 10) - (dbUser.creditsUsed ?? 0);

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black mb-1">Analyze Invoice</h1>
        <p className="text-slate-500 text-sm">
          Upload a GST invoice for instant ITC eligibility analysis
        </p>
      </div>

      {/* Privacy notice */}
      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600">
        <Lock size={10} className="text-emerald-500/60" />
        Memory-only processing · Zero file storage · Buffer deleted after analysis
      </div>

      <UploadForm creditsLeft={creditsLeft} />
    </div>
  );
}

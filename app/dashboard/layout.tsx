// app/dashboard/layout.tsx
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { DashboardShell } from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();
  
  if (!dbUser) redirect("/login");

  // Map to the shape expected by DashboardShell
  const profile = {
    id: dbUser._id.toString(),
    email: dbUser.email,
    full_name: dbUser.fullName,
    gstin: dbUser.gstin,
    business_name: dbUser.businessName,
    credits_used: dbUser.creditsUsed,
    credits_limit: dbUser.creditsLimit,
    plan: dbUser.plan,
    created_at: dbUser.createdAt,
  };

  const user = { id: dbUser._id.toString(), email: dbUser.email };

  return (
    <DashboardShell profile={profile as any} user={user as any}>
      {children}
    </DashboardShell>
  );
}

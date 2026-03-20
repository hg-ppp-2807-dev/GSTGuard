// app/dashboard/settings/page.tsx
import { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/SettingsForm";
import { DeleteAccountSection } from "@/components/DeleteAccountSection";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login");

  await dbConnect();
  const dbUser = await User.findById(sessionUser.id).lean();
  if (!dbUser) redirect("/login");

  const profile = {
    full_name:     dbUser.fullName,
    business_name: dbUser.businessName,
    gstin:         dbUser.gstin,
  };
  
  const user = { email: dbUser.email };

  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-2xl font-black mb-1">Settings</h1>
        <p className="text-slate-500 text-sm">Manage your profile and account</p>
      </div>

      <SettingsForm
        initialData={{
          full_name:     profile?.full_name     ?? "",
          business_name: profile?.business_name ?? "",
          gstin:         profile?.gstin         ?? "",
          email:         user.email             ?? "",
        }}
      />

      <DeleteAccountSection />
    </div>
  );
}

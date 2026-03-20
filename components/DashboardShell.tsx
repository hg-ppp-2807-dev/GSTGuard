// components/DashboardShell.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  Upload,
  BarChart2,
  CreditCard,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

type User = { id: string; email?: string | null };

// ── Nav items ─────────────────────────────────────────────────────────────────
const NAV = [
  { href: "/dashboard",          label: "Dashboard",  icon: LayoutDashboard, exact: true  },
  { href: "/dashboard/upload",   label: "Analyze",    icon: Upload,          exact: false },
  { href: "/dashboard/reports",  label: "Reports",    icon: BarChart2,       exact: false },
  { href: "/dashboard/billing",  label: "Billing",    icon: CreditCard,      exact: false },
  { href: "/dashboard/settings", label: "Settings",   icon: Settings,        exact: false },
] as const;

// ── Types ─────────────────────────────────────────────────────────────────────
interface Props {
  children: React.ReactNode;
  user:     User;
  profile: {
    full_name:     string | null;
    credits_used:  number;
    credits_limit: number;
    plan:          string;
  } | null;
}

// ── Shared nav link component ────────────────────────────────────────────────
function NavLink({
  href,
  label,
  icon: Icon,
  exact,
  onClick,
}: {
  href:    string;
  label:   string;
  icon:    React.ElementType;
  exact:   boolean;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active   = exact ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={[
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group",
        active
          ? "bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/18"
          : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.04]",
      ].join(" ")}
    >
      <Icon
        size={14}
        className={active ? "text-[#f59e0b]" : "text-slate-600 group-hover:text-slate-400"}
      />
      <span className="flex-1">{label}</span>
      {active && <ChevronRight size={11} className="text-[#f59e0b]/40 shrink-0" />}
    </Link>
  );
}

// ── Sidebar inner content ─────────────────────────────────────────────────────
function SidebarContent({
  user,
  profile,
  onNavClick,
  onSignOut,
}: {
  user:       User;
  profile:    Props["profile"];
  onNavClick?: () => void;
  onSignOut:  () => void;
}) {
  const initials = (profile?.full_name ?? user.email ?? "?")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const creditsUsed  = profile?.credits_used  ?? 0;
  const creditsLimit = profile?.credits_limit ?? 10;
  const pct          = Math.min((creditsUsed / creditsLimit) * 100, 100);
  const isPro        = profile?.plan === "PRO";

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 px-5 py-5 border-b shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.055)" }}
      >
        <div className="w-7 h-7 rounded-lg bg-[#f59e0b] flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.45)]">
          <ShieldCheck size={14} className="text-[#080c14]" />
        </div>
        <span className="font-bold text-sm tracking-tight">GSTGuard</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map((item) => (
          <NavLink key={item.href} {...item} onClick={onNavClick} />
        ))}
      </nav>

      {/* Credit pill */}
      <div
        className="mx-3 mb-3 rounded-xl p-3.5 border"
        style={{
          borderColor: "rgba(255,255,255,0.06)",
          background: "rgba(255,255,255,0.025)",
        }}
      >
        <div className="flex items-center justify-between text-[10px] font-mono mb-2">
          <span className="text-slate-600 uppercase tracking-wide">
            {isPro ? "Pro" : "Free"}
          </span>
          <span className="text-[#f59e0b]">
            {isPro ? "∞" : `${creditsLimit - creditsUsed} left`}
          </span>
        </div>
        <div className="h-1 rounded-full bg-white/[0.06]">
          <div
            className="h-1 rounded-full transition-all duration-700"
            style={{
              width:      `${isPro ? 8 : pct}%`,
              background: pct >= 80 ? "#ef4444" : "#f59e0b",
            }}
          />
        </div>
        {!isPro && pct >= 80 && (
          <Link
            href="/dashboard/billing"
            className="mt-2 block text-center text-[10px] font-semibold text-[#f59e0b] hover:text-[#fbbf24] transition-colors"
          >
            Upgrade to Pro →
          </Link>
        )}
      </div>

      {/* User row */}
      <div
        className="border-t p-3 shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.055)" }}
      >
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="w-8 h-8 rounded-lg bg-[#f59e0b]/15 flex items-center justify-center text-xs font-bold text-[#f59e0b] shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">
              {profile?.full_name ?? user.email?.split("@")[0] ?? "User"}
            </p>
            <p className="text-[10px] text-slate-600 truncate">{user.email}</p>
          </div>
          <button
            onClick={onSignOut}
            className="text-slate-700 hover:text-red-400 transition-colors shrink-0"
            title="Sign out"
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main layout shell ─────────────────────────────────────────────────────────
export function DashboardShell({ children, user, profile }: Props) {
  const router   = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const pathname = usePathname();
  const pageTitle = NAV.find((n) =>
    n.exact ? pathname === n.href : pathname.startsWith(n.href)
  )?.label ?? "Dashboard";

  return (
    <div className="flex min-h-screen bg-[#080c14]">

      {/* ── Desktop sidebar ── */}
      <aside
        className="hidden lg:flex fixed inset-y-0 left-0 z-20 w-56 flex-col bg-[#0d1117] border-r"
        style={{ borderColor: "rgba(255,255,255,0.055)" }}
      >
        <SidebarContent
          user={user}
          profile={profile}
          onSignOut={signOut}
        />
      </aside>

      {/* ── Mobile drawer overlay ── */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile drawer ── */}
      <aside
        className={[
          "lg:hidden fixed inset-y-0 left-0 z-40 w-64 flex flex-col bg-[#0d1117] border-r transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
        style={{ borderColor: "rgba(255,255,255,0.055)" }}
      >
        <SidebarContent
          user={user}
          profile={profile}
          onNavClick={() => setMobileOpen(false)}
          onSignOut={signOut}
        />
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col lg:ml-56">

        {/* Top bar */}
        <header
          className="sticky top-0 z-10 flex items-center justify-between h-14 px-4 md:px-6 border-b backdrop-blur-md shrink-0"
          style={{
            borderColor: "rgba(255,255,255,0.055)",
            background:  "rgba(8,12,20,0.88)",
          }}
        >
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-slate-500 hover:text-slate-300 transition-colors"
            >
              <Menu size={18} />
            </button>
            <h2 className="text-sm font-semibold text-slate-300">{pageTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-[11px] font-mono text-slate-700">
              {new Date().toLocaleDateString("en-IN", {
                day:   "numeric",
                month: "short",
                year:  "numeric",
              })}
            </span>
            <Link
              href="/dashboard/upload"
              className="flex items-center gap-1.5 text-xs font-semibold bg-[#f59e0b] text-[#080c14] px-3 py-1.5 rounded-lg hover:bg-[#fbbf24] transition-colors"
              style={{ boxShadow: "0 0 10px rgba(245,158,11,0.3)" }}
            >
              <Upload size={11} />
              <span className="hidden sm:inline">Analyze</span>
            </Link>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 px-4 md:px-6 py-6 md:py-8">
          {children}
        </main>

        {/* Footer */}
        <footer
          className="border-t px-6 py-4 shrink-0"
          style={{ borderColor: "rgba(255,255,255,0.04)" }}
        >
          <p className="text-[10px] text-slate-700 font-mono text-center">
            GSTGuard · Invoice files are never stored · Processed in memory only
          </p>
        </footer>
      </div>
    </div>
  );
}

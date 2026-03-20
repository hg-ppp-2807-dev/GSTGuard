// components/DeleteAccountSection.tsx
"use client";

import { useState } from "react";
import { Trash2, AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export function DeleteAccountSection() {
  const [confirming, setConfirming] = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [typedEmail, setTypedEmail] = useState("");
  const [error,      setError]      = useState("");
  const router = useRouter();

  async function handleDelete() {
    setLoading(true);
    setError("");

    try {
      // Sign out first — server will handle actual deletion via support
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/?deleted=1");
      router.refresh();
    } catch {
      setError("Failed to process request. Please email support@gstguard.in");
      setLoading(false);
    }
  }

  return (
    <div
      className="card p-6 space-y-4"
      style={{ borderColor: "rgba(239,68,68,0.15)", background: "rgba(239,68,68,0.02)" }}
    >
      <div className="flex items-center gap-2">
        <Trash2 size={14} className="text-red-400" />
        <p className="label text-red-500/80">Danger zone</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-200 mb-1">Delete account</p>
        <p className="text-xs text-slate-500 leading-relaxed">
          This will permanently delete your account and all analysis history.
          This action cannot be undone. Your invoice files are never stored, so
          there is nothing to recover.
        </p>
      </div>

      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          className="text-xs text-red-400 border border-red-500/20 hover:bg-red-500/8 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
        >
          <Trash2 size={12} />
          Delete my account
        </button>
      ) : (
        <div className="space-y-3 p-4 rounded-xl border border-red-500/20 bg-red-500/5">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
            <p className="text-xs text-red-300 leading-relaxed">
              To confirm deletion, please email{" "}
              <strong>support@gstguard.in</strong> from your registered address
              with subject <em>"Delete my account"</em>. We will process within
              7 working days.
            </p>
          </div>

          {error && (
            <p className="text-xs text-red-400 font-mono">{error}</p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => { setConfirming(false); setError(""); }}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

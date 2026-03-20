// components/ExportButton.tsx
"use client";

import { useState } from "react";
import { Download, Loader2, CheckCircle } from "lucide-react";

interface Props {
  recordCount: number;
}

export function ExportButton({ recordCount }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  async function handleExport() {
    setState("loading");

    try {
      const res = await fetch("/api/export");

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Export failed (${res.status})`);
      }

      // Stream the CSV blob into a download
      const blob        = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const nameMatch   = disposition.match(/filename="(.+?)"/);
      const filename    = nameMatch?.[1] ?? "gstguard_export.csv";

      const url = URL.createObjectURL(blob);
      const a   = document.createElement("a");
      a.href     = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setState("done");
      setTimeout(() => setState("idle"), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed");
      setState("idle");
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={state === "loading"}
      className="btn-outline text-xs flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {state === "loading" ? (
        <><Loader2 size={13} className="animate-spin" /> Exporting…</>
      ) : state === "done" ? (
        <><CheckCircle size={13} className="text-emerald-400" /> Downloaded</>
      ) : (
        <><Download size={13} /> Export CSV ({recordCount})</>
      )}
    </button>
  );
}

// components/UploadForm.tsx
"use client";

import { useState, useCallback, useId } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileImage,
  FileText,
  X,
  Loader2,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { ProcessInvoiceResult } from "@/types";
import { ResultCard } from "@/components/ResultCard";
import { useToast } from "@/hooks/use-toast";

interface Props {
  creditsLeft: number;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png":  [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

type Stage = "idle" | "extracting" | "analyzing" | "done" | "error";

export function UploadForm({ creditsLeft }: Props) {
  const { toast } = useToast();
  const consentId = useId();

  const [file, setFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<ProcessInvoiceResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const disabled = creditsLeft <= 0;

  /* ── Dropzone ─────────────────────────────────────────────────────────── */
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (disabled) return;
      if (accepted[0]) {
        setFile(accepted[0]);
        setResult(null);
        setErrorMsg("");
        setStage("idle");
      }
    },
    [disabled]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPT,
    maxSize: MAX_BYTES,
    multiple: false,
    disabled,
    onDropRejected: (rej) => {
      const msg = rej[0]?.errors[0]?.message ?? "Invalid file";
      toast({ title: "File rejected", description: msg, variant: "destructive" });
    },
  });

  /* ── Submit ───────────────────────────────────────────────────────────── */
  async function handleSubmit() {
    if (!file || !consent || disabled) return;

    setStage("extracting");
    setErrorMsg("");
    setResult(null);

    // Give extracting stage a moment to show, then flip to analyzing
    const flip = setTimeout(() => setStage("analyzing"), 3200);

    try {
      const form = new FormData();
      form.append("invoice", file);

      const res = await fetch("/api/process-invoice", {
        method: "POST",
        body: form,
      });
      clearTimeout(flip);

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }

      setResult(json.data as ProcessInvoiceResult);
      setStage("done");
    } catch (err) {
      clearTimeout(flip);
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setErrorMsg(msg);
      setStage("error");
    }
  }

  function reset() {
    setFile(null);
    setConsent(false);
    setStage("idle");
    setResult(null);
    setErrorMsg("");
  }

  const isLoading = stage === "extracting" || stage === "analyzing";
  const FileIcon = file?.type === "application/pdf" ? FileText : FileImage;

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-4">

      {/* ── Drop zone (hide when result shown) ── */}
      {stage !== "done" && (
        <div
          {...getRootProps()}
          className={[
            "relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200",
            disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
            isDragActive
              ? "border-[#f59e0b]/60 bg-[#f59e0b]/5"
              : "border-white/10 hover:border-white/20 hover:bg-white/[0.015]",
          ].join(" ")}
        >
          <input {...getInputProps()} />

          {/* Scan beam on drag */}
          {isDragActive && (
            <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#f59e0b] to-transparent scan-beam opacity-70 pointer-events-none" />
          )}

          <div className="p-10 flex flex-col items-center gap-4 text-center">
            {file ? (
              /* File selected state */
              <>
                <div className="w-12 h-12 rounded-xl bg-[#f59e0b]/10 flex items-center justify-center">
                  <FileIcon size={22} className="text-[#f59e0b]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">{file.name}</p>
                  <p className="text-xs text-slate-600 font-mono mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB · {file.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-red-400 transition-colors"
                >
                  <X size={11} /> Remove
                </button>
              </>
            ) : (
              /* Empty state */
              <>
                <div className={[
                  "w-12 h-12 rounded-xl flex items-center justify-center border transition-colors",
                  isDragActive ? "bg-[#f59e0b]/15 border-[#f59e0b]/30" : "bg-white/[0.04] border-white/10",
                ].join(" ")}>
                  <Upload size={20} className={isDragActive ? "text-[#f59e0b]" : "text-slate-500"} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-300">
                    {isDragActive ? "Release to upload" : "Drop invoice here or click to browse"}
                  </p>
                  <p className="text-xs text-slate-600 font-mono mt-1">
                    JPEG · PNG · WebP · PDF · Max 5 MB
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Consent checkbox ── */}
      {file && stage !== "done" && (
        <label
          htmlFor={consentId}
          className="flex items-start gap-3 cursor-pointer group"
        >
          <div className="mt-0.5 shrink-0">
            <input
              id={consentId}
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="sr-only"
            />
            <div className={[
              "w-4 h-4 rounded border flex items-center justify-center transition-all",
              consent
                ? "bg-[#f59e0b] border-[#f59e0b]"
                : "border-white/20 bg-white/[0.04] group-hover:border-white/40",
            ].join(" ")}>
              {consent && <CheckCircle size={10} className="text-[#080c14]" />}
            </div>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            I understand that this invoice will be processed in memory only and{" "}
            <span className="text-slate-300">no file content will be stored</span>.
            I consent to GSTGuard's{" "}
            <a href="/privacy" className="text-[#f59e0b] hover:underline" onClick={(e) => e.stopPropagation()}>
              Privacy Policy
            </a>
            .
          </p>
        </label>
      )}

      {/* ── Loading stages ── */}
      {isLoading && (
        <div className="card p-5">
          <div className="space-y-3">
            {([
              { key: "extracting", label: "Extracting fields with Gemini 1.5 Flash…" },
              { key: "analyzing",  label: "Running GST 2026 ITC rule engine…" },
            ] as const).map(({ key, label }) => {
              const isActive = stage === key;
              const isDone   = key === "extracting" && stage === "analyzing";
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className={[
                    "w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all",
                    isDone  ? "bg-emerald-500/15"   : "",
                    isActive ? "bg-[#f59e0b]/15"    : "",
                    !isDone && !isActive ? "bg-white/[0.04]" : "",
                  ].join(" ")}>
                    {isDone  && <CheckCircle size={11} className="text-emerald-400" />}
                    {isActive && <Loader2    size={11} className="text-[#f59e0b] animate-spin" />}
                    {!isDone && !isActive && <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />}
                  </div>
                  <span className={[
                    "text-xs font-mono transition-colors",
                    isDone   ? "text-emerald-400/50 line-through" : "",
                    isActive ? "text-[#f59e0b]"                   : "",
                    !isDone && !isActive ? "text-slate-700"        : "",
                  ].join(" ")}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Disabled message ── */}
      {disabled && (
        <div className="flex items-start gap-3 card p-4" style={{ borderColor: "rgba(239,68,68,0.2)" }}>
          <AlertTriangle size={15} className="text-red-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-red-400">Credits exhausted</p>
            <p className="text-xs text-slate-500 mt-0.5">
              You've used all your analyses this month.{" "}
              <a href="/dashboard/billing" className="text-[#f59e0b] hover:underline">
                Upgrade to Pro
              </a>{" "}
              for unlimited scans.
            </p>
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {stage === "error" && errorMsg && (
        <div className="flex items-start gap-3 card p-4" style={{ borderColor: "rgba(239,68,68,0.2)" }}>
          <AlertTriangle size={15} className="text-red-400 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-red-400">Analysis failed</p>
            <p className="text-xs text-slate-500 mt-0.5 font-mono break-all">{errorMsg}</p>
          </div>
          <button onClick={() => { setStage("idle"); setErrorMsg(""); }} className="text-slate-600 hover:text-slate-400 shrink-0">
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Analyze button ── */}
      {file && !isLoading && stage !== "done" && (
        <button
          onClick={handleSubmit}
          disabled={!consent || disabled}
          className="btn-gold w-full justify-center disabled:cursor-not-allowed"
        >
          <ShieldCheck size={15} />
          Analyze invoice — uses 1 credit
        </button>
      )}

      {/* ── Privacy note ── */}
      {file && stage === "idle" && (
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-700 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
          File processed in memory only · Never stored · Deleted after analysis
        </p>
      )}

      {/* ── Result ── */}
      {stage === "done" && result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="label">Analysis complete</p>
            <button
              onClick={reset}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#f59e0b] transition-colors"
            >
              <Upload size={11} />
              Analyze another
            </button>
          </div>
          <ResultCard result={result} />
        </div>
      )}
    </div>
  );
}

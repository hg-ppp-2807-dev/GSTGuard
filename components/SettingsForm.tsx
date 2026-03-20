// components/SettingsForm.tsx
"use client";

import { useState } from "react";
import { Loader2, CheckCircle, AlertCircle, User, Building2, Hash } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  initialData: {
    full_name:     string;
    business_name: string;
    gstin:         string;
    email:         string;
  };
}

interface FieldState {
  value: string;
  dirty: boolean;
}

function Field({
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
  hint,
  mono = false,
}: {
  label:       string;
  icon:        React.ElementType;
  value:       string;
  onChange:    (v: string) => void;
  placeholder: string;
  type?:       string;
  disabled?:   boolean;
  hint?:       string;
  mono?:       boolean;
}) {
  return (
    <div>
      <label className="label block mb-1.5">{label}</label>
      <div className="relative">
        <Icon
          size={13}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
        />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={[
            "input pl-9 disabled:opacity-40 disabled:cursor-not-allowed",
            mono ? "font-mono uppercase tracking-wider" : "",
          ].join(" ")}
        />
      </div>
      {hint && <p className="text-[11px] text-slate-600 mt-1.5 font-mono">{hint}</p>}
    </div>
  );
}

export function SettingsForm({ initialData }: Props) {
  const { toast } = useToast();

  const [fullName,     setFullName]     = useState(initialData.full_name);
  const [businessName, setBusinessName] = useState(initialData.business_name);
  const [gstin,        setGstin]        = useState(initialData.gstin);
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);

  // Live GSTIN format check (not full modulus-36, just format)
  const gstinValid =
    gstin.length === 0 ||
    /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
      gstin.toUpperCase()
    );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!gstinValid) {
      toast({ title: "Invalid GSTIN format", variant: "destructive" });
      return;
    }

    setSaving(true);
    setSaved(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name:     fullName.trim()     || undefined,
          business_name: businessName.trim() || undefined,
          gstin:         gstin.trim().toUpperCase() || "",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Save failed");
      }

      setSaved(true);
      toast({ title: "Profile saved", variant: "success" as any });
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="card p-6 space-y-5">
      <p className="label">Profile</p>

      {/* Email — read-only */}
      <Field
        label="Email"
        icon={User}
        value={initialData.email}
        onChange={() => {}}
        placeholder=""
        disabled
        hint="Email cannot be changed. Contact support if needed."
      />

      <Field
        label="Full name"
        icon={User}
        value={fullName}
        onChange={setFullName}
        placeholder="Ravi Kumar"
      />

      <Field
        label="Business / company name"
        icon={Building2}
        value={businessName}
        onChange={setBusinessName}
        placeholder="Acme Supplies Pvt Ltd"
      />

      {/* GSTIN with live validation indicator */}
      <div>
        <label className="label block mb-1.5">Your GSTIN</label>
        <div className="relative">
          <Hash
            size={13}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
          />
          <input
            type="text"
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase().slice(0, 15))}
            placeholder="29ABCDE1234F1Z5"
            maxLength={15}
            className={[
              "input pl-9 pr-9 font-mono uppercase tracking-wider",
              gstin.length > 0 && !gstinValid
                ? "border-red-500/50 focus:border-red-500/70"
                : "",
            ].join(" ")}
          />
          {gstin.length > 0 && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
              {gstinValid ? (
                <CheckCircle size={14} className="text-emerald-400" />
              ) : (
                <AlertCircle size={14} className="text-red-400" />
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-[11px] text-slate-600 font-mono">
            {gstin.length > 0 && !gstinValid
              ? "Invalid format — 15 chars, e.g. 29ABCDE1234F1Z5"
              : "Optional — pre-fills buyer GSTIN on exports"}
          </p>
          <p className={`text-[11px] font-mono ${gstin.length === 15 ? "text-emerald-500/60" : "text-slate-700"}`}>
            {gstin.length}/15
          </p>
        </div>
      </div>

      {/* Save button */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={saving || !gstinValid}
          className="btn-gold disabled:cursor-not-allowed"
        >
          {saving ? (
            <><Loader2 size={14} className="animate-spin" /> Saving…</>
          ) : saved ? (
            <><CheckCircle size={14} /> Saved</>
          ) : (
            "Save changes"
          )}
        </button>

        {saved && (
          <p className="text-xs text-emerald-400 font-mono animate-fade-in">
            ✓ Profile updated
          </p>
        )}
      </div>
    </form>
  );
}

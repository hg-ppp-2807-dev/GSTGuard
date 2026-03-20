// components/ui/badge.tsx
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium font-mono border transition-colors",
  {
    variants: {
      variant: {
        eligible:
          "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
        blocked:
          "bg-red-500/10 text-red-400 border-red-500/25",
        partial:
          "bg-amber-500/10 text-amber-400 border-amber-500/25",
        pending:
          "bg-blue-500/10 text-blue-400 border-blue-500/25",
        neutral:
          "bg-slate-500/10 text-slate-400 border-slate-500/25",
        error:
          "bg-red-500/10 text-red-400 border-red-500/25",
        warning:
          "bg-amber-500/10 text-amber-400 border-amber-500/25",
        info:
          "bg-sky-500/10 text-sky-400 border-sky-500/25",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

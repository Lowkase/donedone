import { CheckCheck } from "lucide-react";

import { cn } from "@/lib/utils";

/** Placeholder mark until a real app icon is designed (D33). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <CheckCheck className="size-[1.125rem]" strokeWidth={2.25} />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[1.0625rem] font-semibold tracking-tight">DoneDone</span>
    </span>
  );
}

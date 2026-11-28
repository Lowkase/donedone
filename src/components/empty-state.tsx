import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const tint = {
  neutral: "bg-muted text-foreground-secondary",
  blue: "bg-blue-tint text-blue",
  amber: "bg-amber-tint text-amber",
  peach: "bg-peach-tint text-peach",
} as const;

/** An invitation to start, not an apology. Title names the space; action is a verb. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  accent = "neutral",
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  accent?: keyof typeof tint;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center",
        className,
      )}
    >
      <span
        className={cn("mb-4 flex size-12 items-center justify-center rounded-xl", tint[accent])}
      >
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </span>
      <h2 className="text-lg leading-7">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-sm text-[0.9375rem] text-foreground-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

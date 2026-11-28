import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const eyebrowColour = {
  neutral: "text-muted-foreground",
  blue: "text-blue",
  amber: "text-amber",
  peach: "text-peach",
} as const;

export function PageHeader({
  title,
  eyebrow,
  accent = "neutral",
  description,
  actions,
  className,
}: {
  title: string;
  eyebrow?: string;
  accent?: keyof typeof eyebrowColour;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p
            className={cn(
              "mb-1 text-xs font-semibold tracking-[0.02em] uppercase",
              eyebrowColour[accent],
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl leading-8 tracking-[-0.025em] lg:text-3xl lg:leading-[2.375rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-prose text-[0.9375rem] text-foreground-secondary">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

"use client";

import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/** Five tappable stars. Tapping your current rating clears it. */
export function StarRating({
  value,
  onChange,
  label,
  disabled,
}: {
  value: number | null;
  onChange: (stars: number | null) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = value !== null && n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={n === 1 ? "1 star" : `${n} stars`}
            disabled={disabled}
            onClick={() => onChange(value === n ? null : n)}
            className="flex size-11 items-center justify-center rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
          >
            <Star
              aria-hidden="true"
              className={cn("size-6", on ? "fill-amber text-amber" : "text-muted-foreground")}
              strokeWidth={1.75}
            />
          </button>
        );
      })}
    </div>
  );
}

/** Read-only average, for cards. */
export function Stars({ average, count }: { average: number | null; count: number }) {
  if (average === null) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-foreground-secondary">
      <Star aria-hidden="true" className="size-4 fill-amber text-amber" strokeWidth={1.75} />
      <span>
        {average.toFixed(1)}
        <span className="sr-only"> out of 5 from</span>
        <span className="text-muted-foreground"> ({count})</span>
        <span className="sr-only">{count === 1 ? " rating" : " ratings"}</span>
      </span>
    </span>
  );
}

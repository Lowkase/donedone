"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Accessible radio buttons styled as large, touch-friendly cards. */
export function ChoiceGroup<T extends string>({
  name,
  legend,
  value,
  onChange,
  options,
}: {
  name: string;
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; description: string; icon: LucideIcon }[];
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(({ value: v, label, description, icon: Icon }) => (
          <label
            key={v}
            className={cn(
              "flex cursor-pointer flex-col gap-1 rounded-lg border bg-card p-3 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
              value === v ? "border-foreground ring-1 ring-foreground" : "hover:bg-accent",
            )}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              className="sr-only"
            />
            <span className="flex items-center gap-2 text-sm font-medium">
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {label}
            </span>
            <span className="text-xs text-muted-foreground">{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

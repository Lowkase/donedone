import { Heart, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

import type { RecipeStatus } from "../queries";

export function StatusBadge({ status, className }: { status: RecipeStatus; className?: string }) {
  if (!status) return null;
  const favourite = status === "favourite";
  const Icon = favourite ? Heart : Sparkles;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        favourite ? "bg-peach-tint text-peach" : "bg-amber-tint text-amber",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={2} />
      {favourite ? "Family favourite" : "To try"}
    </span>
  );
}

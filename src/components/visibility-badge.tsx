import { Lock, Users } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shows whether a list or recipe is private (owner only) or shared with the household. */
export function VisibilityBadge({
  visibility,
  className,
}: {
  visibility: "private" | "shared";
  className?: string;
}) {
  if (visibility === "private") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        <Lock aria-hidden="true" className="size-3.5" strokeWidth={2} />
        Private
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-blue-tint px-2 py-0.5 text-xs font-medium text-blue",
        className,
      )}
    >
      <Users aria-hidden="true" className="size-3.5" strokeWidth={2} />
      Shared
    </span>
  );
}

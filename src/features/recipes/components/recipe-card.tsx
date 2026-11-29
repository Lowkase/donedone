import { BookOpen, Clock } from "lucide-react";
import Link from "next/link";

import { VisibilityBadge } from "@/components/visibility-badge";

import type { RecipeSummary } from "../queries";
import { Stars } from "./star-rating";
import { StatusBadge } from "./status-badge";

export function minutesLabel(total: number) {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="relative block aspect-[4/3] bg-amber-tint">
        {recipe.photoUrl ? (
          // Signed, short-lived URLs from a private bucket: a plain img avoids caching them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={recipe.photoUrl} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <span className="flex size-full items-center justify-center text-amber/60">
            <BookOpen aria-hidden="true" className="size-10" strokeWidth={1.25} />
          </span>
        )}
        <StatusBadge status={recipe.status} className="absolute top-2 left-2 shadow-xs" />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-3.5">
        <span className="leading-snug font-semibold text-balance">{recipe.title}</span>
        <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars average={recipe.averageStars} count={recipe.ratingCount} />
          {recipe.totalMinutes ? (
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {minutesLabel(recipe.totalMinutes)}
            </span>
          ) : null}
          {recipe.visibility === "private" ? <VisibilityBadge visibility="private" /> : null}
        </span>
      </span>
    </Link>
  );
}

"use client";

import { BookOpen, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/empty-state";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { RecipeSummary } from "../queries";
import { RecipeCard } from "./recipe-card";

type Filter = "all" | "favourite" | "to-try" | `tag:${string}`;

/** Search and filters run in the browser: the collection is small (around 100 recipes). */
export function RecipeBrowser({ recipes }: { recipes: RecipeSummary[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of recipes) for (const t of r.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([t]) => t);
  }, [recipes]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = recipes.filter(
    (r) =>
      words.every((w) => r.searchText.includes(w)) &&
      (filter === "all" ||
        (filter.startsWith("tag:") ? r.tags.includes(filter.slice(4)) : r.status === filter)),
  );

  if (!recipes.length) {
    return (
      <EmptyState
        icon={BookOpen}
        accent="amber"
        title="Start your recipe collection"
        description="Add a recipe by hand, or paste a link from a recipe website and DoneDone fills it in."
      />
    );
  }

  const chips: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "favourite", label: "Family favourites" },
    { id: "to-try", label: "To try" },
    ...topTags.map((t) => ({ id: `tag:${t}` as Filter, label: t })),
  ];

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <label htmlFor="recipe-search" className="sr-only">
          Search recipes
        </label>
        <Input
          id="recipe-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, ingredient or tag"
          className="pl-10"
          autoComplete="off"
        />
      </div>
      <div
        role="group"
        aria-label="Filter recipes"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-pressed={filter === chip.id}
            onClick={() => setFilter(chip.id)}
            className={cn(
              "flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              filter === chip.id
                ? "border-foreground bg-foreground text-background"
                : "bg-card text-foreground-secondary hover:bg-accent",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((r) => (
            <li key={r.id}>
              <RecipeCard recipe={r} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-foreground-secondary">No recipes match that.</p>
      )}
      <p className="sr-only" aria-live="polite">
        {shown.length === 1 ? "1 recipe" : `${shown.length} recipes`}
      </p>
    </div>
  );
}

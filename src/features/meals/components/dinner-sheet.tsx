"use client";

import { BookOpen, Check, Search } from "lucide-react";
import { useState } from "react";

import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import type { Day, PlannableRecipe } from "../queries";
import { dayLabel } from "../week";

export type DinnerChoice = { recipeId: string | null; title: string | null; note: string | null };

const QUICK = ["Leftovers", "Takeout", "Eating out", "Pizza night"];

export function DinnerSheet({
  day,
  recipes,
  onClose,
  onSave,
  onClear,
}: {
  day: Day | null;
  recipes: PlannableRecipe[];
  onClose: () => void;
  onSave: (day: Day, choice: DinnerChoice) => void;
  onClear: (day: Day) => void;
}) {
  return (
    <ResponsiveSheet
      open={day !== null}
      onOpenChange={(open) => !open && onClose()}
      title={day ? `Dinner for ${dayLabel(day.date).long}` : "Dinner"}
    >
      {day ? (
        <DinnerForm
          key={day.date}
          day={day}
          recipes={recipes}
          onSave={(choice) => {
            onSave(day, choice);
            onClose();
          }}
          onClear={() => {
            onClear(day);
            onClose();
          }}
        />
      ) : null}
    </ResponsiveSheet>
  );
}

function DinnerForm({
  day,
  recipes,
  onSave,
  onClear,
}: {
  day: Day;
  recipes: PlannableRecipe[];
  onSave: (choice: DinnerChoice) => void;
  onClear: () => void;
}) {
  const current = day.dinner;
  const [recipeId, setRecipeId] = useState<string | null>(current?.recipe?.id ?? null);
  const [title, setTitle] = useState(current && !current.recipe ? current.title : "");
  const [note, setNote] = useState(current?.note ?? "");
  const [query, setQuery] = useState("");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = recipes
    .filter((r) => words.every((w) => `${r.title} ${r.tags.join(" ")}`.toLowerCase().includes(w)))
    .slice(0, 8);
  const canSave = Boolean(recipeId || title.trim());

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave)
          onSave({ recipeId, title: recipeId ? null : title.trim(), note: note.trim() || null });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="recipe-search-dinner">Pick a recipe</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="recipe-search-dinner"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipes"
            className="pl-10"
            autoComplete="off"
          />
        </div>
        {recipes.length ? (
          <ul
            role="listbox"
            aria-label="Recipes"
            className="max-h-60 overflow-y-auto rounded-lg border bg-card"
          >
            {matches.map((r) => {
              const selected = recipeId === r.id;
              return (
                <li key={r.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      setRecipeId(selected ? null : r.id);
                      setTitle("");
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-[0.9375rem] hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                      selected && "bg-peach-tint font-medium",
                    )}
                  >
                    <BookOpen
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="flex-1">{r.title}</span>
                    {selected ? <Check aria-hidden="true" className="size-4 text-peach" /> : null}
                  </button>
                </li>
              );
            })}
            {!matches.length ? (
              <li className="px-3 py-2.5 text-sm text-muted-foreground">No matching recipes.</li>
            ) : null}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Shared recipes show up here once you add some.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="dinner-title">Or something else</Label>
        <Input
          id="dinner-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (e.target.value) setRecipeId(null);
          }}
          placeholder="Leftovers"
          maxLength={150}
          autoComplete="off"
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setTitle(q);
                setRecipeId(null);
              }}
              className="h-9 rounded-full border bg-card px-3 text-sm text-foreground-secondary hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="dinner-note">Note</Label>
        <Input
          id="dinner-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Double batch for lunches"
          maxLength={300}
          autoComplete="off"
        />
      </div>

      <div className="flex gap-2 pt-1">
        {current ? (
          <Button type="button" variant="ghost" className="text-destructive" onClick={onClear}>
            Clear
          </Button>
        ) : null}
        <Button type="submit" className="ml-auto" disabled={!canSave}>
          Save
        </Button>
      </div>
    </form>
  );
}

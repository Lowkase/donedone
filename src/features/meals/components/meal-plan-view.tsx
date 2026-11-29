"use client";

import { ChevronLeft, ChevronRight, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { SectionReady } from "@/components/section-ready";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";
import { cn } from "@/lib/utils";

import { clearDinner, setDinner } from "../actions";
import type { Day, Dinner, PlannableRecipe } from "../queries";
import { dayLabel, weekRangeLabel } from "../week";
import { DinnerSheet, type DinnerChoice } from "./dinner-sheet";
import { IngredientsSheet } from "./ingredients-sheet";

type Op = { date: string; dinner: Dinner | null };

export function MealPlanView({
  start,
  today,
  thisWeek,
  previousWeek,
  nextWeek,
  days: initialDays,
  recipes,
}: {
  start: string;
  today: string;
  thisWeek: string;
  previousWeek: string;
  nextWeek: string;
  days: Day[];
  recipes: PlannableRecipe[];
}) {
  const [days, apply] = useOptimistic(initialDays, (current: Day[], op: Op) =>
    current.map((d) => (d.date === op.date ? { ...d, dinner: op.dinner } : d)),
  );
  const [editing, setEditing] = useState<Day | null>(null);
  const [shopping, setShopping] = useState<Dinner | null>(null);

  function run(op: Op, action: () => Promise<ActionResult>) {
    startTransition(async () => {
      apply(op);
      const result = await action();
      if (!result.ok) toast.error(result.message ?? "That didn’t save. Try again.");
    });
  }

  function save(day: Day, choice: DinnerChoice) {
    const recipe = choice.recipeId ? recipes.find((r) => r.id === choice.recipeId) : null;
    run(
      {
        date: day.date,
        dinner: {
          date: day.date,
          title: recipe?.title ?? choice.title ?? "",
          note: choice.note,
          recipe: recipe ? { id: recipe.id, servings: null, ingredients: [] } : null,
        },
      },
      () => safely(() => setDinner(day.date, choice)),
    );
  }

  return (
    <>
      <SectionReady />
      <PageHeader eyebrow="Dinners" accent="peach" title="Meals" />

      <nav aria-label="Weeks" className="mb-4 flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          render={<Link href={`/meals?week=${previousWeek}`} />}
          aria-label="Previous week"
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="flex-1 text-center text-base font-semibold" aria-live="polite">
          {weekRangeLabel(start)}
        </h2>
        <Button
          variant="outline"
          size="icon"
          render={<Link href={`/meals?week=${nextWeek}`} />}
          aria-label="Next week"
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </nav>
      {start !== thisWeek ? (
        <p className="-mt-2 mb-4 text-center">
          <Link
            href={`/meals?week=${thisWeek}`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-blue underline-offset-4 hover:underline"
          >
            Back to this week
          </Link>
        </p>
      ) : null}

      <ul className="space-y-2">
        {days.map((day) => {
          const label = dayLabel(day.date);
          const isToday = day.date === today;
          const isPast = day.date < today;
          return (
            <li
              key={day.date}
              className={cn(
                "flex items-stretch gap-3 rounded-xl border bg-card p-2 shadow-xs",
                isToday && "border-peach/40 ring-1 ring-peach/30",
                isPast && "opacity-75",
              )}
            >
              <div
                className={cn(
                  "flex w-14 shrink-0 flex-col items-center justify-center rounded-lg py-2",
                  isToday ? "bg-peach-tint text-peach" : "bg-muted text-foreground-secondary",
                )}
              >
                <span className="text-xs font-semibold uppercase">{label.weekday}</span>
                <span className="text-xl leading-6 font-semibold">{label.day}</span>
              </div>

              {day.dinner ? (
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(day)}
                    aria-label={`Change dinner for ${label.long}: ${day.dinner.title}`}
                    className="flex min-h-12 min-w-0 flex-1 flex-col justify-center rounded-md px-1 text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {isToday ? (
                      <span className="text-xs font-semibold text-peach">Tonight</span>
                    ) : null}
                    <span className="font-medium break-words">{day.dinner.title}</span>
                    {day.dinner.note ? (
                      <span className="text-sm text-muted-foreground">{day.dinner.note}</span>
                    ) : null}
                  </button>
                  {day.dinner.recipe?.ingredients.length ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Add ingredients for ${day.dinner.title} to the shopping list`}
                      onClick={() => setShopping(day.dinner)}
                      className="text-muted-foreground hover:text-blue"
                    >
                      <ShoppingCart aria-hidden="true" strokeWidth={1.75} />
                    </Button>
                  ) : null}
                  {day.dinner.recipe ? (
                    <Link
                      href={`/recipes/${day.dinner.recipe.id}`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      aria-label={`Open the ${day.dinner.title} recipe`}
                    >
                      <ChevronRight aria-hidden="true" className="size-5" />
                    </Link>
                  ) : null}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(day)}
                  aria-label={`Plan dinner for ${label.long}`}
                  className="flex min-h-12 flex-1 items-center gap-2 rounded-lg border border-dashed px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Plan dinner
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <DinnerSheet
        day={editing}
        recipes={recipes}
        onClose={() => setEditing(null)}
        onSave={(day, choice) => save(day, choice)}
        onClear={(day) =>
          run({ date: day.date, dinner: null }, () => safely(() => clearDinner(day.date)))
        }
      />
      <IngredientsSheet dinner={shopping} onClose={() => setShopping(null)} />
    </>
  );
}

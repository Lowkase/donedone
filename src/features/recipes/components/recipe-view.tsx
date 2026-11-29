"use client";

import { safely } from "@/lib/safe-action";

import { Clock, ExternalLink, Minus, Plus, Users } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import { SectionReady } from "@/components/section-ready";
import { Button } from "@/components/ui/button";
import { VisibilityBadge } from "@/components/visibility-badge";

import { rateRecipe } from "../actions";
import { displayIngredient } from "../ingredients";
import type { RecipeDetail } from "../queries";
import { PhotoButton } from "./photo-button";
import { minutesLabel } from "./recipe-card";
import { RecipeMenu } from "./recipe-menu";
import { StarRating } from "./star-rating";
import { StatusBadge } from "./status-badge";

export function RecipeView({ recipe }: { recipe: RecipeDetail }) {
  const [servings, setServings] = useState(recipe.servings ?? 0);
  const factor = recipe.servings ? servings / recipe.servings : 1;
  const [myStars, setMyStars] = useOptimistic(recipe.myStars);
  const [, startTransition] = useTransition();

  function rate(stars: number | null) {
    startTransition(async () => {
      setMyStars(stars);
      const result = await safely(() => rateRecipe(recipe.id, stars));
      if (!result.ok) toast.error(result.message ?? "That didn’t save. Try again.");
    });
  }

  return (
    <article>
      <SectionReady />
      {recipe.photoUrl ? (
        // Signed, short-lived URL from a private bucket.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={recipe.photoUrl}
          alt=""
          className="-mx-4 -mt-6 mb-5 aspect-[4/3] w-[calc(100%+2rem)] max-w-none object-cover sm:mx-0 sm:mt-0 sm:w-full sm:rounded-xl lg:aspect-[21/9]"
        />
      ) : null}

      <header className="mb-6">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={recipe.status} />
          {recipe.visibility === "private" ? <VisibilityBadge visibility="private" /> : null}
          {recipe.tags.map((t) => (
            <span key={t} className="text-xs font-semibold tracking-[0.02em] text-amber uppercase">
              {t}
            </span>
          ))}
        </div>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl leading-8 tracking-[-0.025em] lg:text-3xl lg:leading-[2.375rem]">
            {recipe.title}
          </h1>
          <RecipeMenu recipe={recipe} />
        </div>
        {recipe.description ? (
          <p className="mt-2 max-w-prose text-[0.9375rem] text-foreground-secondary">
            {recipe.description}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground-secondary">
          {recipe.prepMinutes ? <span>Prep {minutesLabel(recipe.prepMinutes)}</span> : null}
          {recipe.cookMinutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
              Cook {minutesLabel(recipe.cookMinutes)}
            </span>
          ) : null}
          {!recipe.isOwner ? <span>Added by {recipe.ownerName}</span> : null}
          {recipe.sourceUrl ? (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-blue underline-offset-4 hover:underline"
            >
              Original recipe
              <ExternalLink aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
        </div>
        <div className="mt-3">
          <PhotoButton
            recipeId={recipe.id}
            householdId={recipe.householdId}
            hasPhoto={Boolean(recipe.photoPath)}
          />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section aria-labelledby="ingredients-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="ingredients-heading" className="text-lg">
              Ingredients
            </h2>
            {recipe.servings ? (
              <div className="flex items-center gap-1" role="group" aria-label="Servings">
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Fewer servings"
                  disabled={servings <= 1}
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                >
                  <Minus aria-hidden="true" />
                </Button>
                <span
                  className="flex min-w-24 items-center justify-center gap-1 text-sm font-medium"
                  aria-live="polite"
                >
                  <Users aria-hidden="true" className="size-4 text-muted-foreground" />
                  {servings} {servings === 1 ? "serving" : "servings"}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="More servings"
                  disabled={servings >= 100}
                  onClick={() => setServings((s) => Math.min(100, s + 1))}
                >
                  <Plus aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
          {recipe.ingredients.length ? (
            <ul className="space-y-1.5">
              {recipe.ingredients.map((item, index) => {
                const previous = recipe.ingredients[index - 1]?.section ?? null;
                const heading = item.section && item.section !== previous ? item.section : null;
                return (
                  <li key={item.id}>
                    {heading ? (
                      <p className="mt-4 mb-1.5 text-sm font-semibold text-muted-foreground">
                        {heading}
                      </p>
                    ) : null}
                    <span className="flex gap-2.5 text-[0.9375rem]">
                      <span
                        aria-hidden="true"
                        className="mt-2.5 size-1.5 shrink-0 rounded-full bg-amber"
                      />
                      {displayIngredient(item, factor)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No ingredients listed.</p>
          )}
        </section>

        <section aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="mb-3 text-lg">
            Steps
          </h2>
          {recipe.steps.length ? (
            <ol className="space-y-4">
              {recipe.steps.map((step, index) => (
                <li key={index} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-tint text-sm font-semibold text-amber"
                  >
                    {index + 1}
                  </span>
                  <p className="pt-0.5 text-[0.9375rem] leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No steps written yet.</p>
          )}
        </section>
      </div>

      <section
        aria-labelledby="ratings-heading"
        className="mt-8 rounded-xl border bg-card p-4 shadow-xs sm:p-6"
      >
        <h2 id="ratings-heading" className="text-lg">
          Your rating
        </h2>
        <div className="mt-1">
          <StarRating value={myStars} onChange={rate} label="Your rating" />
        </div>
        {recipe.ratings.length ? (
          <ul
            aria-label="Everyone’s ratings"
            className="mt-3 space-y-1 text-sm text-foreground-secondary"
          >
            {recipe.ratings.map((r) => (
              <li key={r.userId}>
                {r.name}:{" "}
                <span aria-hidden="true" className="text-amber">
                  {"★".repeat(r.stars)}
                </span>
                <span className="sr-only">{r.stars} out of 5</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nobody has rated this yet.</p>
        )}
      </section>
    </article>
  );
}

import { Pin, ShoppingCart, UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { VisibilityBadge } from "@/components/visibility-badge";
import { KIND } from "@/features/lists/components/kind";
import { PinOrder } from "@/features/lists/components/pin-order";
import { getPinnedLists, type PinnedList } from "@/features/lists/queries";
import { getWeek } from "@/features/meals/queries";
import { RecipeCard } from "@/features/recipes/components/recipe-card";
import { getRecipes } from "@/features/recipes/queries";
import { dayLabel, weekStart } from "@/features/meals/week";
import { QuickAdd } from "@/features/shopping/components/quick-add";
import { getShoppingSummary } from "@/features/shopping/queries";
import { getCurrentMember } from "@/lib/auth";
import { today } from "@/lib/today";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const [now, member] = await Promise.all([today(), getCurrentMember()]);
  const [pinned, shopping, week, recipes] = await Promise.all([
    getPinnedLists(),
    getShoppingSummary(),
    getWeek(weekStart(now, member.weekStartsOn)),
    getRecipes(),
  ]);
  const toTry = recipes.filter((r) => r.status === "to-try").slice(0, 4);
  const upcoming = week.filter((d) => d.date >= now);
  const firstName = member.displayName.split(/\s+/)[0];

  return (
    <>
      <PageHeader eyebrow={member.householdName} title={`Hi, ${firstName}`} />
      <section
        aria-labelledby="dinners-heading"
        className="mb-4 rounded-xl border bg-card p-4 shadow-xs"
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 id="dinners-heading" className="flex items-center gap-2 font-semibold">
            <UtensilsCrossed aria-hidden="true" className="size-5 text-peach" strokeWidth={1.75} />
            This week’s dinners
          </h2>
          <Link
            href="/meals"
            className="inline-flex min-h-11 items-center text-sm font-medium text-blue underline-offset-4 hover:underline"
          >
            Plan
          </Link>
        </div>
        <ul className="space-y-1">
          {upcoming.map((d) => {
            const label = dayLabel(d.date);
            return (
              <li key={d.date} className="flex gap-3 text-[0.9375rem]">
                <span
                  className={
                    d.date === now
                      ? "w-16 shrink-0 font-semibold text-peach"
                      : "w-16 shrink-0 text-muted-foreground"
                  }
                >
                  {d.date === now ? "Tonight" : label.weekday}
                </span>
                <span className={d.dinner ? "min-w-0 truncate" : "text-muted-foreground"}>
                  {d.dinner?.title ?? "Not planned"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="mb-6 flex items-center gap-2 rounded-xl border bg-card p-2 pr-3 shadow-xs transition-colors has-[a:hover]:border-foreground/20">
        <Link
          href="/shopping"
          className="flex min-w-0 flex-1 items-center gap-4 rounded-lg p-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-blue-tint text-blue">
            <ShoppingCart aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Shopping list</span>
            <span className="block truncate text-sm text-muted-foreground">
              {shopping.open === 0
                ? "Nothing to buy"
                : `${shopping.open} to get · ${shopping.preview.join(", ")}`}
            </span>
          </span>
        </Link>
        <QuickAdd />
      </div>
      {pinned.length ? (
        <section aria-labelledby="pinned-heading" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 id="pinned-heading" className="text-sm font-semibold text-muted-foreground">
              Pinned lists
            </h2>
            {pinned.length > 1 ? (
              <PinOrder pins={pinned.map(({ id, name }) => ({ id, name }))} />
            ) : null}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {pinned.map((list) => (
              <li key={list.id}>
                <PinnedCard list={list} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          icon={Pin}
          title="Pin the lists you use most"
          description="Open a list, then choose Pin to Home from its menu."
        />
      )}
      {toTry.length ? (
        <section aria-labelledby="to-try-heading" className="mt-6 space-y-2">
          <div className="flex items-center justify-between">
            <h2 id="to-try-heading" className="text-sm font-semibold text-muted-foreground">
              Recipes to try
            </h2>
            <Link
              href="/recipes"
              className="inline-flex min-h-11 items-center text-sm font-medium text-blue underline-offset-4 hover:underline"
            >
              All recipes
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-6">
            {toTry.map((r) => (
              <li key={r.id}>
                <RecipeCard recipe={r} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function PinnedCard({ list }: { list: PinnedList }) {
  const { icon: Icon, label } = KIND[list.kind];
  return (
    <Link
      href={`/lists/${list.id}`}
      className="flex h-full flex-col rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-xs font-semibold tracking-[0.02em] text-muted-foreground uppercase">
          {label}
        </span>
        <VisibilityBadge visibility={list.visibility} className="ml-auto" />
      </span>
      <span className="text-lg leading-7 font-semibold">{list.name}</span>
      {list.preview.length ? (
        <ul className="mt-2 space-y-0.5 text-[0.9375rem] text-foreground-secondary">
          {list.preview.map((name, index) => (
            <li key={`${name}-${index}`} className="truncate">
              {name}
            </li>
          ))}
          {list.open > list.preview.length ? (
            <li className="text-sm text-muted-foreground">
              and {list.open - list.preview.length} more
            </li>
          ) : null}
        </ul>
      ) : (
        <span className="mt-2 text-sm text-muted-foreground">Nothing left on it</span>
      )}
    </Link>
  );
}

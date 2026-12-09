import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/page-skeleton";
import { MealPlanView } from "@/features/meals/components/meal-plan-view";
import { getPlannableRecipes, getWeek } from "@/features/meals/queries";
import { addDays, isIsoDate, weekStart } from "@/features/meals/week";
import { getCurrentMember } from "@/lib/auth";
import { today } from "@/lib/today";

export const metadata: Metadata = { title: "Meals" };

export default function MealsPage({ searchParams }: PageProps<"/meals">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Meals searchParams={searchParams} />
    </Suspense>
  );
}

async function Meals({ searchParams }: Pick<PageProps<"/meals">, "searchParams">) {
  const [{ week }, now, member] = await Promise.all([searchParams, today(), getCurrentMember()]);
  const thisWeek = weekStart(now, member.weekStartsOn);
  const start = isIsoDate(week) ? weekStart(week, member.weekStartsOn) : thisWeek;
  const [days, recipes] = await Promise.all([getWeek(start), getPlannableRecipes()]);
  return (
    <MealPlanView
      start={start}
      today={now}
      thisWeek={thisWeek}
      previousWeek={addDays(start, -7)}
      nextWeek={addDays(start, 7)}
      days={days}
      recipes={recipes}
    />
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { PageSkeleton } from "@/components/page-skeleton";
import { RecipeView } from "@/features/recipes/components/recipe-view";
import { getRecipe } from "@/features/recipes/queries";

export const metadata: Metadata = { title: "Recipe" };

export default function RecipePage({ params }: PageProps<"/recipes/[recipeId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Recipe params={params} />
    </Suspense>
  );
}

async function Recipe({ params }: Pick<PageProps<"/recipes/[recipeId]">, "params">) {
  const { recipeId } = await params;
  if (!z.uuid().safeParse(recipeId).success) notFound();
  return <RecipeView recipe={await getRecipe(recipeId)} />;
}

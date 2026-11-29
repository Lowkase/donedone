import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { RecipeForm } from "@/features/recipes/components/recipe-form";
import { ingredientsToLines } from "@/features/recipes/ingredients";
import { getRecipe } from "@/features/recipes/queries";

export const metadata: Metadata = { title: "Edit recipe" };

export default function EditRecipePage({ params }: PageProps<"/recipes/[recipeId]/edit">) {
  return (
    <div className="max-w-2xl">
      <Suspense fallback={<PageSkeleton />}>
        <EditRecipe params={params} />
      </Suspense>
    </div>
  );
}

async function EditRecipe({ params }: Pick<PageProps<"/recipes/[recipeId]/edit">, "params">) {
  const { recipeId } = await params;
  if (!z.uuid().safeParse(recipeId).success) notFound();
  const r = await getRecipe(recipeId);
  return (
    <>
      <PageHeader eyebrow="Edit recipe" accent="amber" title={r.title} />
      <RecipeForm
        isNew={false}
        initial={{
          id: r.id,
          title: r.title,
          description: r.description ?? "",
          servings: r.servings?.toString() ?? "",
          prepMinutes: r.prepMinutes?.toString() ?? "",
          cookMinutes: r.cookMinutes?.toString() ?? "",
          ingredients: ingredientsToLines(r.ingredients),
          steps: r.steps.join("\n\n"),
          tags: r.tags.join(", "),
          sourceUrl: r.sourceUrl ?? "",
        }}
      />
    </>
  );
}

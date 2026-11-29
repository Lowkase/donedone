import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { EMPTY_RECIPE, RecipeForm } from "@/features/recipes/components/recipe-form";

export const metadata: Metadata = { title: "New recipe" };

export default function NewRecipePage() {
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Recipes" accent="amber" title="New recipe" />
      <RecipeForm initial={EMPTY_RECIPE} isNew />
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { RecipeTrash } from "@/features/recipes/components/recipe-trash";
import { getTrashedRecipes } from "@/features/recipes/queries";

export const metadata: Metadata = { title: "Recipe trash" };

export default function RecipeTrashPage() {
  return (
    <>
      <PageHeader
        eyebrow="Recipes"
        accent="amber"
        title="Trash"
        description="Deleted recipes stay here for 30 days, then they’re gone for good."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Trash />
      </Suspense>
    </>
  );
}

async function Trash() {
  return <RecipeTrash recipes={await getTrashedRecipes()} />;
}

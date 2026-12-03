import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { RecipeBrowser } from "@/features/recipes/components/recipe-browser";
import { getRecipes } from "@/features/recipes/queries";

export const metadata: Metadata = { title: "Recipes" };

export default function RecipesPage() {
  return (
    <>
      <PageHeader
        title="Recipes"
        actions={
          <Button render={<Link href="/recipes/new" />}>
            <Plus aria-hidden="true" data-icon="inline-start" />
            New recipe
          </Button>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <Recipes />
      </Suspense>
    </>
  );
}

async function Recipes() {
  return <RecipeBrowser recipes={await getRecipes()} />;
}

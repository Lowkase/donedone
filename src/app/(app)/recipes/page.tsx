import { Plus, Trash2 } from "lucide-react";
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
      <Link
        href="/recipes/trash"
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Trash2 aria-hidden="true" className="size-4" />
        Trash
      </Link>
    </>
  );
}

async function Recipes() {
  return <RecipeBrowser recipes={await getRecipes()} />;
}

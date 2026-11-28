import { BookOpen } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Recipes" };

export default function RecipesPage() {
  return (
    <>
      <PageHeader title="Recipes" />
      <EmptyState
        icon={BookOpen}
        accent="amber"
        title="Your recipe collection"
        description="Family favourites, recipes to try, and everything from the binder."
      />
    </>
  );
}

import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { TrashList } from "@/features/lists/components/trash-list";
import { getTrashedLists } from "@/features/lists/queries";
import { RecipeTrash } from "@/features/recipes/components/recipe-trash";
import { getTrashedRecipes } from "@/features/recipes/queries";

export const metadata: Metadata = { title: "Trash" };

export default function TrashPage() {
  return (
    <>
      <PageHeader
        title="Trash"
        description="Deleted lists and recipes stay here for 30 days, then they’re gone for good."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Trash />
      </Suspense>
    </>
  );
}

async function Trash() {
  const [lists, recipes] = await Promise.all([getTrashedLists(), getTrashedRecipes()]);

  if (!lists.length && !recipes.length) {
    return (
      <EmptyState
        icon={Trash2}
        title="Trash is empty"
        description="Deleted lists and recipes show up here."
      />
    );
  }

  return (
    <div className="space-y-6">
      {lists.length ? (
        <Section title="Lists">
          <TrashList lists={lists} />
        </Section>
      ) : null}
      {recipes.length ? (
        <Section title="Recipes">
          <RecipeTrash recipes={recipes} />
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

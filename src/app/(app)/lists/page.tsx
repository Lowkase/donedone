import { ListChecks, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { ListCard } from "@/features/lists/components/list-card";
import { NewListButton } from "@/features/lists/components/new-list-button";
import { getLists, type ListSummary } from "@/features/lists/queries";

export const metadata: Metadata = { title: "Lists" };

export default function ListsPage() {
  return (
    <>
      <PageHeader title="Lists" actions={<NewListButton />} />
      <Suspense fallback={<PageSkeleton />}>
        <Lists />
      </Suspense>
    </>
  );
}

function Section({ title, lists }: { title: string; lists: ListSummary[] }) {
  if (!lists.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground">{title}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {lists.map((list) => (
          <li key={list.id}>
            <ListCard list={list} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Lists() {
  const lists = await getLists();
  const shared = lists.filter((l) => l.visibility === "shared");
  const mine = lists.filter((l) => l.visibility === "private");

  return (
    <div className="space-y-6">
      {lists.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Start your first list"
          description="Make a checklist for anything you need to remember, or an inventory for the freezer and fridge."
          action={<NewListButton />}
        />
      ) : (
        <>
          <Section title="Household" lists={shared} />
          <Section title="Only you" lists={mine} />
        </>
      )}
      <Link
        href="/lists/trash"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Trash2 aria-hidden="true" className="size-4" />
        Trash
      </Link>
    </div>
  );
}

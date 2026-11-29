import { Pin, ShoppingCart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { VisibilityBadge } from "@/components/visibility-badge";
import { KIND } from "@/features/lists/components/kind";
import { getPinnedLists, type PinnedList } from "@/features/lists/queries";
import { getShoppingSummary } from "@/features/shopping/queries";
import { getCurrentMember } from "@/lib/auth";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const [member, pinned, shopping] = await Promise.all([
    getCurrentMember(),
    getPinnedLists(),
    getShoppingSummary(),
  ]);
  const firstName = member.displayName.split(/\s+/)[0];

  return (
    <>
      <PageHeader eyebrow={member.householdName} title={`Hi, ${firstName}`} />
      <Link
        href="/shopping"
        className="mb-6 flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-blue-tint text-blue">
          <ShoppingCart aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Shopping list</span>
          <span className="block truncate text-sm text-muted-foreground">
            {shopping.open === 0
              ? "Nothing to buy"
              : `${shopping.open} to get · ${shopping.preview.join(", ")}`}
          </span>
        </span>
      </Link>
      {pinned.length ? (
        <section aria-labelledby="pinned-heading" className="space-y-2">
          <h2 id="pinned-heading" className="text-sm font-semibold text-muted-foreground">
            Pinned lists
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {pinned.map((list) => (
              <li key={list.id}>
                <PinnedCard list={list} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          icon={Pin}
          title="Pin the lists you use most"
          description="Open a list, then choose Pin to Home from its menu. This week’s dinners will show up here too."
        />
      )}
    </>
  );
}

function PinnedCard({ list }: { list: PinnedList }) {
  const { icon: Icon, label } = KIND[list.kind];
  return (
    <Link
      href={`/lists/${list.id}`}
      className="flex h-full flex-col rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-xs font-semibold tracking-[0.02em] text-muted-foreground uppercase">
          {label}
        </span>
        <VisibilityBadge visibility={list.visibility} className="ml-auto" />
      </span>
      <span className="text-lg leading-7 font-semibold">{list.name}</span>
      {list.preview.length ? (
        <ul className="mt-2 space-y-0.5 text-[0.9375rem] text-foreground-secondary">
          {list.preview.map((name, index) => (
            <li key={`${name}-${index}`} className="truncate">
              {name}
            </li>
          ))}
          {list.open > list.preview.length ? (
            <li className="text-sm text-muted-foreground">
              and {list.open - list.preview.length} more
            </li>
          ) : null}
        </ul>
      ) : (
        <span className="mt-2 text-sm text-muted-foreground">Nothing left on it</span>
      )}
    </Link>
  );
}

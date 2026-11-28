import { House } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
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
  const member = await getCurrentMember();
  const firstName = member.displayName.split(/\s+/)[0];

  return (
    <>
      <PageHeader eyebrow={member.householdName} title={`Hi, ${firstName}`} />
      <EmptyState
        icon={House}
        title="Your week at a glance"
        description="This week's dinners, the shopping list and your pinned lists will show up here."
      />
    </>
  );
}

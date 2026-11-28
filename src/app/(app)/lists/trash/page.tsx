import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { TrashList } from "@/features/lists/components/trash-list";
import { getTrashedLists } from "@/features/lists/queries";

export const metadata: Metadata = { title: "Trash" };

export default function TrashPage() {
  return (
    <>
      <PageHeader
        eyebrow="Lists"
        title="Trash"
        description="Deleted lists stay here for 30 days, then they’re gone for good."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Trash />
      </Suspense>
    </>
  );
}

async function Trash() {
  const lists = await getTrashedLists();
  return <TrashList lists={lists} />;
}

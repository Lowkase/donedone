import { ListChecks } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Lists" };

export default function ListsPage() {
  return (
    <>
      <PageHeader title="Lists" />
      <EmptyState
        icon={ListChecks}
        accent="neutral"
        title="Your lists"
        description="Checklists, the freezer and the fridge, private or shared."
      />
    </>
  );
}

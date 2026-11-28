import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Meals" };

export default function MealsPage() {
  return (
    <>
      <PageHeader title="Meals" />
      <EmptyState
        icon={CalendarDays}
        accent="peach"
        title="This week's dinners"
        description="Plan Sunday to Saturday and send ingredients to the shopping list."
      />
    </>
  );
}

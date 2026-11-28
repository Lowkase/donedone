import { ShoppingCart } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Shopping" };

export default function ShoppingPage() {
  return (
    <>
      <PageHeader title="Shopping" />
      <EmptyState
        icon={ShoppingCart}
        accent="blue"
        title="Your shopping list"
        description="One list for every store, shared with the household."
      />
    </>
  );
}

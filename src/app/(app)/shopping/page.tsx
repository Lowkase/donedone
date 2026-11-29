import type { Metadata } from "next";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/page-skeleton";
import { ShoppingView } from "@/features/shopping/components/shopping-view";
import { getShopping } from "@/features/shopping/queries";

export const metadata: Metadata = { title: "Shopping" };

export default function ShoppingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ShoppingList />
    </Suspense>
  );
}

async function ShoppingList() {
  const shopping = await getShopping();
  return <ShoppingView shopping={shopping} />;
}

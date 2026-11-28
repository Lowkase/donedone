import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import { notFound } from "next/navigation";

import { PageSkeleton } from "@/components/page-skeleton";
import { ListView } from "@/features/lists/components/list-view";
import { getList } from "@/features/lists/queries";

export const metadata: Metadata = { title: "List" };

export default function ListPage({ params }: PageProps<"/lists/[listId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <List params={params} />
    </Suspense>
  );
}

async function List({ params }: Pick<PageProps<"/lists/[listId]">, "params">) {
  const { listId } = await params;
  if (!z.uuid().safeParse(listId).success) notFound();
  const list = await getList(listId);
  return <ListView list={list} />;
}

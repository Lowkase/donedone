import { Pin } from "lucide-react";
import Link from "next/link";

import { VisibilityBadge } from "@/components/visibility-badge";

import type { ListSummary } from "../queries";
import { listColorStyle } from "../colors";
import { KIND } from "./kind";

function countLabel(list: ListSummary) {
  if (list.kind === "inventory") return list.total === 1 ? "1 item" : `${list.total} items`;
  if (list.total === 0) return "Empty";
  return `${list.open} of ${list.total} left`;
}

export function ListCard({ list }: { list: ListSummary }) {
  const { icon: Icon } = KIND[list.kind];
  return (
    <Link
      href={`/lists/${list.id}`}
      style={listColorStyle(list.color)}
      className="group flex items-center gap-3 rounded-xl border bg-list-surface p-4 shadow-xs transition-colors hover:border-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground-secondary">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{list.name}</span>
          {list.pinned ? (
            <Pin aria-label="Pinned" className="size-3.5 shrink-0 text-muted-foreground" />
          ) : null}
        </span>
        <span className="block text-sm text-muted-foreground">{countLabel(list)}</span>
      </span>
      <VisibilityBadge visibility={list.visibility} />
    </Link>
  );
}

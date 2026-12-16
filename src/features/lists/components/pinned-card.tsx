"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { VisibilityBadge } from "@/components/visibility-badge";

import { setPinExpanded } from "../actions";
import type { PinnedList } from "../queries";
import { listColorStyle } from "../colors";
import { KIND } from "./kind";

/** Items a collapsed card shows. */
const PREVIEW = 4;

/**
 * A pinned list on Home. Shows the first few open items, or all of them once
 * expanded; the choice is remembered per person (D78).
 */
export function PinnedCard({ list }: { list: PinnedList }) {
  const { icon: Icon, label } = KIND[list.kind];
  const [expanded, setExpanded] = useState(list.expanded);
  const [, startTransition] = useTransition();
  const canExpand = list.items.length > PREVIEW;
  const shown = expanded || !canExpand ? list.items : list.items.slice(0, PREVIEW);
  const itemsId = `pinned-items-${list.id}`;

  function toggle() {
    const next = !expanded;
    setExpanded(next);
    startTransition(async () => {
      const result = await setPinExpanded(list.id, next);
      if (!result.ok) setExpanded(!next);
    });
  }

  return (
    <div
      style={listColorStyle(list.color)}
      className="relative flex h-full flex-col rounded-xl border bg-list-surface p-4 shadow-xs transition-colors has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 has-[a:hover]:border-foreground/20"
    >
      <span className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-xs font-semibold tracking-[0.02em] text-muted-foreground uppercase">
          {label}
        </span>
        <VisibilityBadge visibility={list.visibility} className="ml-auto" />
      </span>
      {/* The whole card opens the list; the toggle sits above that link. */}
      <Link
        href={`/lists/${list.id}`}
        className="text-lg leading-7 font-semibold outline-none after:absolute after:inset-0 after:rounded-xl"
      >
        {list.name}
      </Link>
      {shown.length ? (
        <ul id={itemsId} className="mt-2 space-y-0.5 text-[0.9375rem] text-foreground-secondary">
          {shown.map((name, index) => (
            <li key={`${name}-${index}`} className={expanded ? "break-words" : "truncate"}>
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <span className="mt-2 text-sm text-muted-foreground">Nothing left on it</span>
      )}
      {canExpand ? (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={itemsId}
          className="relative z-10 -mb-2 -ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-lg px-2 text-sm font-medium text-blue hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {expanded ? (
            <>
              <ChevronUp aria-hidden="true" className="size-4" />
              Show less
            </>
          ) : (
            <>
              <ChevronDown aria-hidden="true" className="size-4" />
              Show all {list.items.length}
              <span className="sr-only"> items in {list.name}</span>
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}

"use client";

import { Plus } from "lucide-react";
import { startTransition, useEffect, useOptimistic, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import type { ListItem } from "../queries";

// Shared building blocks for list-like screens (lists and the shopping list).

export type Op =
  | { type: "add"; item: ListItem }
  | { type: "done"; id: string; done: boolean }
  | { type: "remove"; id: string }
  | {
      type: "update";
      id: string;
      fields: Partial<Pick<ListItem, "name" | "amount" | "note" | "storeId">>;
    }
  | { type: "reorder"; ids: string[] }
  | { type: "clearDone" };

function reduce(items: ListItem[], op: Op): ListItem[] {
  switch (op.type) {
    case "add":
      return [...items, op.item];
    case "done":
      return items.map((i) => (i.id === op.id ? { ...i, done: op.done } : i));
    case "remove":
      return items.filter((i) => i.id !== op.id);
    case "update":
      return items.map((i) => (i.id === op.id ? { ...i, ...op.fields } : i));
    case "reorder": {
      const order = new Map(op.ids.map((id, index) => [id, index]));
      return items.map((i) => (order.has(i.id) ? { ...i, position: order.get(i.id)! + 1 } : i));
    }
    case "clearDone":
      return items.filter((i) => !i.done);
  }
}

export const isTemp = (id: string) => id.startsWith("temp-");

/** Runs a change optimistically; the server's refresh replaces it with the truth. */
export function useListMutations(initial: ListItem[]) {
  const [items, apply] = useOptimistic(initial, reduce);

  function run(op: Op, action: () => Promise<ActionResult>, onDone?: (r: ActionResult) => void) {
    startTransition(async () => {
      apply(op);
      const result = await action();
      if (!result.ok) toast.error(result.message ?? "That didn’t save. Try again.");
      onDone?.(result);
    });
  }
  return { items, run };
}

export function AddItemBar({
  placeholder,
  onAdd,
}: {
  placeholder: string;
  onAdd: (text: string) => void;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  // Marked once this form is interactive; end-to-end tests wait for it.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (formRef.current) formRef.current.dataset.ready = "true";
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = value.trim();
    if (!text) return;
    onAdd(text);
    setValue("");
    inputRef.current?.focus();
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex gap-2">
      <label htmlFor="add-item" className="sr-only">
        {placeholder}
      </label>
      <Input
        ref={inputRef}
        id="add-item"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="done"
        maxLength={200}
      />
      <Button type="submit" size="icon" aria-label="Add item" disabled={!value.trim()}>
        <Plus aria-hidden="true" />
      </Button>
    </form>
  );
}

export function ItemText({
  item,
  onEdit,
  storeName,
}: {
  item: ListItem;
  onEdit: () => void;
  /** Shopping items: the store tag, shown as a small pill. */
  storeName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="flex min-h-12 min-w-0 flex-1 flex-col justify-center py-2 text-left focus-visible:rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className={cn("break-words", item.done && "text-muted-foreground line-through")}>
        {item.name}
        {item.amount ? " " : null}
        {item.amount ? (
          <span className="ml-1 text-sm text-muted-foreground no-underline">{item.amount}</span>
        ) : null}
      </span>
      {item.note || storeName ? (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          {storeName ? (
            <span className="rounded-full bg-blue-tint px-2 py-0.5 text-xs font-medium text-blue">
              {storeName}
            </span>
          ) : null}
          {item.note ? <span>{item.note}</span> : null}
        </span>
      ) : null}
    </button>
  );
}

export function TickBox({
  item,
  onChange,
}: {
  item: ListItem;
  onChange: (checked: boolean) => void;
}) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center">
      <Checkbox
        checked={item.done}
        disabled={isTemp(item.id)}
        onCheckedChange={(checked) => onChange(checked === true)}
        aria-label={item.done ? `Untick ${item.name}` : `Tick ${item.name}`}
      />
    </span>
  );
}

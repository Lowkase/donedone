"use client";

import { ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";

import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  addItem,
  clearDoneItems,
  deleteItem,
  setItemDone,
  updateItem,
} from "@/features/lists/actions";
import { ItemEditor } from "@/features/lists/components/item-editor";
import {
  AddItemBar,
  isTemp,
  ItemText,
  TickBox,
  useListMutations,
} from "@/features/lists/components/item-parts";
import { itemKey, parsePastedList } from "@/features/lists/paste-import";
import type { ListItem } from "@/features/lists/queries";
import { createClient } from "@/lib/supabase/client";
import { safely } from "@/lib/safe-action";
import { cn } from "@/lib/utils";

import { setShoppingCategory } from "../actions";
import { CATEGORIES, categoryFor, type Category, type RememberedCategories } from "../categories";
import type { Shopping } from "../queries";

/** "all", a store id, or "none" for items without a store. */
type Filter = string;

export function ShoppingView({ shopping }: { shopping: Shopping }) {
  const { listId, stores } = shopping;
  const { items, run } = useListMutations(shopping.items);
  const [editing, setEditing] = useState<ListItem | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [remembered, remember] = useOptimistic(
    shopping.categories,
    (state: RememberedCategories, change: { key: string; category: Category }) => ({
      ...state,
      [change.key]: change.category,
    }),
  );
  useLiveUpdates(listId, items);

  const storeName = new Map(stores.map((s) => [s.id, s.name]));
  const activeStore = stores.find((s) => s.id === filter);
  const matches = (i: ListItem) =>
    filter === "all" || (filter === "none" ? !i.storeId : i.storeId === filter);

  const sorted = [...items].sort((a, b) => a.position - b.position);
  const open = sorted.filter((i) => !i.done && matches(i));
  const done = sorted.filter((i) => i.done && matches(i));
  // Open items grouped in store-walk order (D72); empty groups are skipped.
  const groups = CATEGORIES.map((c) => ({
    ...c,
    items: open.filter((i) => categoryFor(i.name, remembered) === c.id),
  })).filter((g) => g.items.length);
  const openCount = (f: Filter) =>
    items.filter((i) => !i.done && (f === "all" || (f === "none" ? !i.storeId : i.storeId === f)))
      .length;

  function add(text: string) {
    const parsed = parsePastedList(text)[0];
    const fields = {
      name: parsed?.name ?? text,
      amount: parsed?.amount ?? null,
      note: null,
      // Adding while a store is selected tags the item with that store.
      storeId: activeStore?.id ?? null,
    };
    const position = Math.max(0, ...items.map((i) => i.position)) + 1;
    run(
      {
        type: "add",
        item: { id: `temp-${crypto.randomUUID()}`, done: false, position, ...fields },
      },
      () => safely(() => addItem(listId, fields)),
    );
  }

  const toggle = (item: ListItem, checked: boolean) =>
    run({ type: "done", id: item.id, done: checked }, () =>
      safely(() => setItemDone(item.id, checked)),
    );

  return (
    <>
      <PageHeader eyebrow="Household" accent="blue" title="Shopping" />

      {stores.length ? (
        <div
          role="group"
          aria-label="Show items for"
          className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {[
            { id: "all", name: "All" },
            ...stores,
            ...(items.some((i) => !i.storeId) ? [{ id: "none", name: "Any store" }] : []),
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={filter === s.id}
              onClick={() => setFilter(s.id)}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                filter === s.id
                  ? "border-foreground bg-foreground text-background"
                  : "bg-card text-foreground-secondary hover:bg-accent",
              )}
            >
              {s.name}
              <span
                className={cn(
                  "text-xs",
                  filter === s.id ? "text-background/70" : "text-muted-foreground",
                )}
              >
                {openCount(s.id)}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <AddItemBar
        placeholder={activeStore ? `Add to ${activeStore.name}` : "Add an item"}
        onAdd={add}
      />

      {open.length === 0 && done.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          accent="blue"
          title={activeStore ? `Nothing for ${activeStore.name}` : "Nothing to buy yet"}
          description="Add things as you run out. Everyone in the household sees the same list, live."
          className="mt-4"
        />
      ) : null}

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`category-${group.id}`} className="mt-5">
          <h2
            id={`category-${group.id}`}
            className="mb-2 text-sm font-semibold text-muted-foreground"
          >
            {group.label}
          </h2>
          <ul className="divide-y divide-border-faint rounded-xl border bg-card shadow-xs">
            {group.items.map((item) => (
              <li key={item.id} className="flex items-center gap-1 pr-3 pl-1">
                <TickBox item={item} onChange={(checked) => toggle(item, checked)} />
                <ItemText
                  item={item}
                  storeName={
                    filter === "all" && item.storeId ? storeName.get(item.storeId) : undefined
                  }
                  onEdit={() => !isTemp(item.id) && setEditing(item)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {done.length ? (
        <section aria-labelledby="cart-heading" className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="cart-heading" className="text-sm font-semibold text-muted-foreground">
              In the cart ({done.length})
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => run({ type: "clearDone" }, () => safely(() => clearDoneItems(listId)))}
            >
              Clear ticked
            </Button>
          </div>
          <ul className="divide-y divide-border-faint rounded-xl border bg-card/70">
            {done.map((item) => (
              <li key={item.id} className="flex items-center gap-1 pr-3 pl-1">
                <TickBox item={item} onChange={(checked) => toggle(item, checked)} />
                <ItemText item={item} onEdit={() => setEditing(item)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ItemEditor
        item={editing}
        showAmount
        stores={stores}
        category={editing ? categoryFor(editing.name, remembered) : undefined}
        onClose={() => setEditing(null)}
        onSave={(item, { category, ...fields }) => {
          run({ type: "update", id: item.id, fields }, () =>
            safely(() => updateItem(item.id, fields)),
          );
          // A category the person picked is remembered for this item name (D72).
          if (category && category !== categoryFor(item.name, remembered)) {
            startTransition(async () => {
              remember({ key: itemKey(fields.name), category });
              const result = await safely(() => setShoppingCategory(fields.name, category));
              if (!result.ok) toast.error(result.message ?? "That didn’t save. Try again.");
            });
          }
        }}
        onDelete={(item) =>
          run({ type: "remove", id: item.id }, () => safely(() => deleteItem(item.id)))
        }
      />
    </>
  );
}

/**
 * Keeps the list in sync with changes from other people (D25). Any change to
 * this list's items re-fetches the page; RLS decides what each person receives.
 * Also refreshes when the app comes back to the foreground, since phones pause
 * connections in the background.
 */
function useLiveUpdates(listId: string, items: ListItem[]) {
  const router = useRouter();
  const ids = useRef(new Set<string>());
  useEffect(() => {
    ids.current = new Set(items.map((i) => i.id));
  }, [items]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 250);
    };

    const supabase = createClient();
    const channel = supabase
      .channel(`shopping:${listId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "list_items", filter: `list_id=eq.${listId}` },
        refresh,
      )
      // Deletes can't be filtered by list; only react to items shown here.
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "list_items" },
        (payload) => {
          const id = (payload.old as { id?: string }).id;
          if (id && ids.current.has(id)) refresh();
        },
      );

    // Realtime checks RLS with the member's token, so load the session first;
    // subscribing without it would connect as a signed-out visitor and get nothing.
    let cancelled = false;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel.subscribe((status) => {
        // Exposed for end-to-end tests, which wait for the live connection.
        if (status === "SUBSCRIBED") document.documentElement.dataset.live = "true";
      });
    });
    const { data: auth } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) void supabase.realtime.setAuth(session.access_token);
    });

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      delete document.documentElement.dataset.live;
      auth.subscription.unsubscribe();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [listId, router]);
}

"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CircleMinus, GripVertical, ShoppingCart } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { VisibilityBadge } from "@/components/visibility-badge";
import { cn } from "@/lib/utils";
import { safely } from "@/lib/safe-action";

import { listColorStyle } from "../colors";
import {
  addItem,
  clearDoneItems,
  deleteItem,
  reorderItems,
  setItemDone,
  updateItem,
} from "../actions";
import { addToShoppingList } from "@/features/shopping/actions";

import { parsePastedList } from "../paste-import";
import type { ListDetail, ListItem } from "../queries";
import { ItemEditor } from "./item-editor";
import { AddItemBar, isTemp, ItemText, TickBox, useListMutations } from "./item-parts";
import { KIND } from "./kind";
import { ListMenu } from "./list-menu";
import { PasteImportButton } from "./paste-import";

export function ListView({ list }: { list: ListDetail }) {
  const { items, run } = useListMutations(list.items);
  const [editing, setEditing] = useState<ListItem | null>(null);
  const [addingToShopping, startAddingToShopping] = useTransition();

  function addToShopping(item: ListItem) {
    startAddingToShopping(async () => {
      const result = await safely(() => addToShoppingList({ name: item.name }));
      if (result.ok) toast.success(result.message);
      else toast.error(result.message ?? "That didn’t save. Try again.");
    });
  }
  const kind = KIND[list.kind];
  const isInventory = list.kind === "inventory";

  const sorted = isInventory
    ? [...items].sort((a, b) => a.name.localeCompare(b.name, "en-CA", { sensitivity: "base" }))
    : [...items].sort((a, b) => a.position - b.position);
  const open = isInventory ? sorted : sorted.filter((i) => !i.done);
  const done = isInventory ? [] : sorted.filter((i) => i.done);

  function add(text: string) {
    const parsed = isInventory ? parsePastedList(text)[0] : undefined;
    const fields = {
      name: parsed?.name ?? text,
      amount: parsed?.amount ?? null,
      note: null,
      storeId: null,
    };
    const position = Math.max(0, ...items.map((i) => i.position)) + 1;
    run(
      {
        type: "add",
        item: { id: `temp-${crypto.randomUUID()}`, done: false, position, ...fields },
      },
      () => safely(() => addItem(list.id, fields)),
    );
  }

  function usedUp(item: ListItem) {
    run(
      { type: "remove", id: item.id },
      () => safely(() => deleteItem(item.id)),
      (result) => {
        if (!result.ok) return;
        toast(`Removed ${item.name}`, {
          action: {
            label: "Undo",
            onClick: () =>
              run({ type: "add", item: { ...item, id: `temp-${crypto.randomUUID()}` } }, () =>
                addItem(list.id, { name: item.name, amount: item.amount, note: item.note }),
              ),
          },
        });
      },
    );
  }

  return (
    // The list's colour tints its item cards (D79).
    <div style={listColorStyle(list.color)}>
      <PageHeader
        eyebrow={kind.label}
        title={list.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <VisibilityBadge visibility={list.visibility} />
            {!list.isOwner ? <span className="text-sm">Made by {list.ownerName}</span> : null}
          </span>
        }
        actions={
          <>
            {isInventory ? (
              <PasteImportButton listId={list.id} listName={list.name} items={items} />
            ) : null}
            <ListMenu list={list} />
          </>
        }
      />

      <AddItemBar placeholder={kind.addPlaceholder} onAdd={add} />

      {items.length === 0 ? (
        <EmptyState
          icon={kind.icon}
          title={isInventory ? `Nothing in ${list.name} yet` : "Nothing on this list yet"}
          description={
            isInventory
              ? "Add items one at a time, or paste a whole list from ChatGPT."
              : "Add your first item above."
          }
          className="mt-4"
        />
      ) : null}

      {open.length > 0 ? (
        isInventory ? (
          <ul className="mt-4 divide-y divide-border-faint rounded-xl border bg-list-surface shadow-xs">
            {open.map((item) => (
              <li key={item.id} className="flex items-center gap-2 pr-1.5 pl-4">
                <ItemText item={item} onEdit={() => !isTemp(item.id) && setEditing(item)} />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Add ${item.name} to the shopping list`}
                  disabled={addingToShopping}
                  onClick={() => addToShopping(item)}
                  className="text-muted-foreground hover:text-blue"
                >
                  <ShoppingCart aria-hidden="true" strokeWidth={1.75} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Used up ${item.name}`}
                  disabled={isTemp(item.id)}
                  onClick={() => usedUp(item)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <CircleMinus aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <SortableItems
            items={open}
            onReorder={(ids) =>
              run({ type: "reorder", ids }, () => safely(() => reorderItems(list.id, ids)))
            }
            onToggle={(item) =>
              run({ type: "done", id: item.id, done: true }, () =>
                safely(() => setItemDone(item.id, true)),
              )
            }
            onEdit={setEditing}
          />
        )
      ) : null}

      {done.length > 0 ? (
        <section aria-labelledby="ticked-heading" className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="ticked-heading" className="text-sm font-semibold text-muted-foreground">
              Ticked ({done.length})
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                run({ type: "clearDone" }, () => safely(() => clearDoneItems(list.id)))
              }
            >
              Clear ticked
            </Button>
          </div>
          <ul className="divide-y divide-border-faint rounded-xl border bg-list-surface/70">
            {done.map((item) => (
              <li key={item.id} className="flex items-center gap-1 pr-2 pl-1">
                <TickBox
                  item={item}
                  onChange={(checked) =>
                    run({ type: "done", id: item.id, done: checked }, () =>
                      setItemDone(item.id, checked),
                    )
                  }
                />
                <ItemText item={item} onEdit={() => setEditing(item)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ItemEditor
        item={editing}
        showAmount={isInventory}
        onClose={() => setEditing(null)}
        onSave={(item, fields) =>
          run({ type: "update", id: item.id, fields }, () =>
            safely(() => updateItem(item.id, fields)),
          )
        }
        onDelete={(item) =>
          run({ type: "remove", id: item.id }, () => safely(() => deleteItem(item.id)))
        }
      />
    </div>
  );
}

function SortableItems({
  items,
  onReorder,
  onToggle,
  onEdit,
}: {
  items: ListItem[];
  onReorder: (ids: string[]) => void;
  onToggle: (item: ListItem) => void;
  onEdit: (item: ListItem) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const ids = items.map((i) => i.id);
    const moved = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    if (moved.some(isTemp)) return;
    onReorder(moved);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="mt-4 divide-y divide-border-faint rounded-xl border bg-list-surface shadow-xs">
          {items.map((item) => (
            <SortableRow key={item.id} item={item} onToggle={onToggle} onEdit={onEdit} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  item,
  onToggle,
  onEdit,
}: {
  item: ListItem;
  onToggle: (item: ListItem) => void;
  onEdit: (item: ListItem) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: isTemp(item.id) });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative flex items-center bg-list-surface pr-3 pl-0.5 first:rounded-t-xl last:rounded-b-xl",
        isDragging && "z-10 shadow-overlay",
      )}
    >
      {/* Handle on the left, so a thumb scrolling down the right side never grabs it. */}
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${item.name}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
      <TickBox item={item} onChange={() => onToggle(item)} />
      <ItemText item={item} onEdit={() => !isTemp(item.id) && onEdit(item)} />
    </li>
  );
}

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
import { ArrowUpDown, ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { reorderPins } from "../actions";

type Pin = { id: string; name: string };

/** "Reorder" next to Pinned lists on Home: drag the lists into the order you want. */
export function PinOrder({ pins }: { pins: Pin[] }) {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState(pins);
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    setOrder((current) => {
      const ids = current.map((p) => p.id);
      return arrayMove(current, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    });
  }

  // Buttons as well as dragging: easier on a phone, and needed for WCAG 2.5.7.
  function move(index: number, by: -1 | 1) {
    setOrder((current) => arrayMove(current, index, index + by));
  }

  function save() {
    startTransition(async () => {
      const result = await reorderPins(order.map((p) => p.id));
      if (!result.ok) {
        toast.error(result.message ?? "That didn’t save. Try again.");
        return;
      }
      setOpen(false);
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="min-h-11 text-blue"
        onClick={() => {
          setOrder(pins);
          setOpen(true);
        }}
      >
        <ArrowUpDown aria-hidden="true" data-icon="inline-start" />
        Reorder
      </Button>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title="Reorder pinned lists"
        description="Drag a list by its handle or use the arrows. Your order is just for you."
      >
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={order.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <ul className="divide-y divide-border-faint rounded-xl border bg-card">
              {order.map((pin, index) => (
                <PinRow
                  key={pin.id}
                  pin={pin}
                  onUp={index > 0 ? () => move(index, -1) : undefined}
                  onDown={index < order.length - 1 ? () => move(index, 1) : undefined}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <Button type="button" onClick={save} disabled={pending} className="w-full">
          Save order
        </Button>
      </ResponsiveSheet>
    </>
  );
}

const arrowClass =
  "flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-30";

function PinRow({ pin, onUp, onDown }: { pin: Pin; onUp?: () => void; onDown?: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: pin.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative flex min-h-12 items-center gap-1 bg-card pr-0.5 pl-0.5 first:rounded-t-xl last:rounded-b-xl",
        isDragging && "z-10 shadow-overlay",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${pin.name}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
      <span className="min-w-0 flex-1 truncate text-base">{pin.name}</span>
      <button
        type="button"
        onClick={onUp}
        disabled={!onUp}
        aria-label={`Move ${pin.name} up`}
        className={arrowClass}
      >
        <ChevronUp aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        onClick={onDown}
        disabled={!onDown}
        aria-label={`Move ${pin.name} down`}
        className={arrowClass}
      >
        <ChevronDown aria-hidden="true" className="size-5" />
      </button>
    </li>
  );
}

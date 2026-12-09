"use client";

import { safely } from "@/lib/safe-action";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createStore } from "../actions";
import type { Store } from "../queries";

const NEW = "__new";

/** Pick a store tag, or create one on the spot. */
export function StorePicker({
  id,
  stores,
  value,
  onChange,
}: {
  id: string;
  stores: Store[];
  value: string | null;
  onChange: (storeId: string | null, stores: Store[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  function add() {
    startTransition(async () => {
      const result = await safely(() => createStore(name));
      if (!result.ok) return void toast.error(result.message);
      const next = stores.some((s) => s.id === result.store.id)
        ? stores
        : [...stores, result.store];
      onChange(result.store.id, next);
      setAdding(false);
      setName("");
    });
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={adding ? `${id}-new` : id}>Store</Label>
      {adding ? (
        <div className="flex gap-2">
          <Input
            id={`${id}-new`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (name.trim()) add();
              }
            }}
            placeholder="Store name"
            maxLength={40}
            autoComplete="off"
            autoFocus
          />
          <Button type="button" variant="outline" disabled={!name.trim() || pending} onClick={add}>
            Add
          </Button>
          <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <select
          id={id}
          value={value ?? ""}
          onChange={(e) => {
            if (e.target.value === NEW) setAdding(true);
            else onChange(e.target.value || null, stores);
          }}
          className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <option value="">Any store</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value={NEW}>Add a store…</option>
        </select>
      )}
    </div>
  );
}

"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { FormField } from "@/components/form-field";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import { CATEGORIES, type Category } from "@/features/shopping/categories";
import { StorePicker } from "@/features/shopping/components/store-picker";
import type { Store } from "@/features/shopping/queries";

import type { ListItem } from "../queries";

type Fields = Pick<ListItem, "name" | "amount" | "note"> & {
  storeId?: string | null;
  category?: Category;
};

export function ItemEditor({
  item,
  showAmount,
  stores,
  category,
  onClose,
  onSave,
  onDelete,
}: {
  item: ListItem | null;
  showAmount: boolean;
  /** Shopping items: show the store picker. */
  stores?: Store[];
  /** Shopping items: the item's current category, shown as a picker. */
  category?: Category;
  onClose: () => void;
  onSave: (item: ListItem, fields: Fields) => void;
  onDelete: (item: ListItem) => void;
}) {
  return (
    <ResponsiveSheet
      open={item !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Edit item"
    >
      {item ? (
        <EditorForm
          key={item.id}
          item={item}
          showAmount={showAmount}
          stores={stores}
          category={category}
          onSave={(fields) => {
            onSave(item, fields);
            onClose();
          }}
          onDelete={() => {
            onDelete(item);
            onClose();
          }}
        />
      ) : null}
    </ResponsiveSheet>
  );
}

function EditorForm({
  item,
  showAmount,
  stores,
  category: initialCategory,
  onSave,
  onDelete,
}: {
  item: ListItem;
  showAmount: boolean;
  stores?: Store[];
  category?: Category;
  onSave: (fields: Fields) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [amount, setAmount] = useState(item.amount ?? "");
  const [note, setNote] = useState(item.note ?? "");
  const [storeId, setStoreId] = useState(item.storeId);
  const [storeOptions, setStoreOptions] = useState(stores ?? []);
  const [category, setCategory] = useState(initialCategory);

  const [error, setError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError("Enter an item");
    onSave({
      name: name.trim(),
      amount: amount.trim() || null,
      note: note.trim() || null,
      ...(stores ? { storeId } : {}),
      ...(category ? { category } : {}),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormField id="itemName" label="Item" error={error}>
        {(props) => (
          <Input
            {...props}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(undefined);
            }}
            maxLength={200}
            autoComplete="off"
          />
        )}
      </FormField>
      {showAmount ? (
        <FormField id="itemAmount" label="Amount" hint="Optional, like 2 bags">
          {(props) => (
            <Input
              {...props}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              maxLength={40}
              autoComplete="off"
            />
          )}
        </FormField>
      ) : null}
      {category ? (
        <FormField id="itemCategory" label="Category">
          {(props) => (
            <NativeSelect
              {...props}
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
      ) : null}
      {stores ? (
        <StorePicker
          id="itemStore"
          stores={storeOptions}
          value={storeId}
          onChange={(next, options) => {
            setStoreId(next);
            setStoreOptions(options);
          }}
        />
      ) : null}
      <FormField id="itemNote" label="Note">
        {(props) => (
          <Textarea
            {...props}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
          />
        )}
      </FormField>
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onDelete} className="text-destructive">
          <Trash2 aria-hidden="true" data-icon="inline-start" />
          Delete
        </Button>
        <Button type="submit" className="ml-auto">
          Save
        </Button>
      </div>
    </form>
  );
}

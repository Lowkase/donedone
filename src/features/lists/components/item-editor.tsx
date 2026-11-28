"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { FormField } from "@/components/form-field";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import type { ListItem } from "../queries";

type Fields = Pick<ListItem, "name" | "amount" | "note">;

export function ItemEditor({
  item,
  showAmount,
  onClose,
  onSave,
  onDelete,
}: {
  item: ListItem | null;
  showAmount: boolean;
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
  onSave,
  onDelete,
}: {
  item: ListItem;
  showAmount: boolean;
  onSave: (fields: Fields) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [amount, setAmount] = useState(item.amount ?? "");
  const [note, setNote] = useState(item.note ?? "");
  const [error, setError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setError("Enter an item");
    onSave({ name: name.trim(), amount: amount.trim() || null, note: note.trim() || null });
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

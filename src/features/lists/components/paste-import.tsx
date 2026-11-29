"use client";

import { safely } from "@/lib/safe-action";

import { ArrowLeft, ClipboardPaste, Copy, Minus, Plus, RefreshCw } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { applyImport } from "../actions";
import { CHATGPT_PROMPT, diffImport, parsePastedList, type ImportDiff } from "../paste-import";
import type { ListItem } from "../queries";

export function PasteImportButton({
  listId,
  listName,
  items,
}: {
  listId: string;
  listName: string;
  items: ListItem[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ClipboardPaste aria-hidden="true" data-icon="inline-start" />
        Paste list
      </Button>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title={`Update ${listName}`}
        description="Paste the whole list. It replaces what's here, and you'll see the changes before anything is saved."
      >
        {open ? (
          <PasteImport
            listId={listId}
            listName={listName}
            items={items}
            onDone={() => setOpen(false)}
          />
        ) : null}
      </ResponsiveSheet>
    </>
  );
}

function PasteImport({
  listId,
  listName,
  items,
  onDone,
}: {
  listId: string;
  listName: string;
  items: ListItem[];
  onDone: () => void;
}) {
  const [text, setText] = useState("");
  const [diff, setDiff] = useState<ImportDiff | null>(null);
  const [pending, startTransition] = useTransition();
  const current = useMemo(
    () =>
      items
        .filter((i) => !i.id.startsWith("temp-"))
        .map(({ id, name, amount }) => ({ id, name, amount })),
    [items],
  );

  async function pasteFromClipboard() {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      toast.error("Couldn’t read the clipboard. Paste into the box instead.");
    }
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(CHATGPT_PROMPT);
      toast.success("Prompt copied. Paste it into ChatGPT before you start talking.");
    } catch {
      toast.error("Couldn’t copy. Select the prompt text and copy it instead.");
    }
  }

  function preview() {
    const parsed = parsePastedList(text);
    if (!parsed.length) return toast.error("There aren’t any items in that text.");
    setDiff(diffImport(current, parsed));
  }

  function save() {
    if (!diff) return;
    startTransition(async () => {
      const result = await safely(() =>
        applyImport({
          listId,
          removeIds: diff.removed.map((i) => i.id),
          updates: diff.updated.map((u) => ({ id: u.item.id, amount: u.amount })),
          additions: diff.added,
        }),
      );
      if (!result.ok) return void toast.error(result.message);
      toast.success(`${listName} updated`);
      onDone();
    });
  }

  if (diff) {
    const changes = diff.added.length + diff.removed.length + diff.updated.length;
    return (
      <div className="space-y-4">
        {changes === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-2.5 text-sm">
            No changes: the pasted list matches what’s already here.
          </p>
        ) : null}
        <DiffSection
          title="Adding"
          icon={<Plus aria-hidden="true" className="size-4 text-success" />}
          rows={diff.added.map((i) => ({ key: i.name, name: i.name, detail: i.amount }))}
        />
        <DiffSection
          title="Removing"
          icon={<Minus aria-hidden="true" className="size-4 text-destructive" />}
          rows={diff.removed.map((i) => ({ key: i.id, name: i.name, detail: i.amount }))}
        />
        <DiffSection
          title="Amount changing"
          icon={<RefreshCw aria-hidden="true" className="size-4 text-blue" />}
          rows={diff.updated.map((u) => ({
            key: u.item.id,
            name: u.item.name,
            detail: `${u.item.amount ?? "no amount"} → ${u.amount ?? "no amount"}`,
          }))}
        />
        {diff.unchanged.length ? (
          <p className="text-sm text-muted-foreground">
            {diff.unchanged.length} {diff.unchanged.length === 1 ? "item stays" : "items stay"} the
            same.
          </p>
        ) : null}
        <div className="flex gap-2 pt-1">
          <Button variant="ghost" onClick={() => setDiff(null)}>
            <ArrowLeft aria-hidden="true" data-icon="inline-start" />
            Back
          </Button>
          <Button className="ml-auto" onClick={save} disabled={pending || changes === 0}>
            Update {listName}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-end justify-between gap-2">
          <Label htmlFor="paste-text">Pasted list</Label>
          <Button variant="ghost" size="sm" onClick={pasteFromClipboard}>
            Paste from clipboard
          </Button>
        </div>
        <Textarea
          id="paste-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={"2 bags peas\nchili\npork tenderloin"}
          className="min-h-40"
        />
      </div>
      <details className="rounded-lg border bg-muted/50 px-3 py-2.5 text-sm">
        <summary className="cursor-pointer font-medium">Using ChatGPT voice mode?</summary>
        <p className="mt-2 text-foreground-secondary">
          Start the chat with this prompt, then say what’s in the freezer. Copy its reply and paste
          it here.
        </p>
        <p className="mt-2 rounded-md bg-card p-2.5 text-[0.8125rem] select-all">
          {CHATGPT_PROMPT}
        </p>
        <Button variant="outline" size="sm" className="mt-2" onClick={copyPrompt}>
          <Copy aria-hidden="true" data-icon="inline-start" />
          Copy prompt
        </Button>
      </details>
      <Button className="w-full" onClick={preview} disabled={!text.trim()}>
        Preview changes
      </Button>
    </div>
  );
}

function DiffSection({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: { key: string; name: string; detail: string | null }[];
}) {
  if (!rows.length) return null;
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
        {icon}
        {title} ({rows.length})
      </h3>
      <ul className="divide-y divide-border-faint rounded-lg border bg-card">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex items-baseline justify-between gap-3 px-3 py-2 text-[0.9375rem]"
          >
            <span className="min-w-0 break-words">{row.name}</span>
            {row.detail ? (
              <span className="shrink-0 text-sm text-muted-foreground">{row.detail}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

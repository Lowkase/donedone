"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { markUpdatesSeen } from "../actions";
import type { Update } from "../updates";

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
});
const dateOf = (id: string) => dateFormat.format(new Date(`${id.slice(0, 10)}T00:00:00Z`));

/** Shown once per person after an update ships (D75). */
export function WhatsNew({ updates }: { updates: Update[] }) {
  const [open, setOpen] = useState(true);
  const latest = updates[0];
  if (!latest) return null;

  function close() {
    setOpen(false);
    void markUpdatesSeen(latest!.id);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <span className="flex size-10 items-center justify-center rounded-full bg-peach-tint text-peach">
            <Sparkles aria-hidden="true" className="size-5" />
          </span>
          <DialogTitle className="text-lg">What’s new in DoneDone</DialogTitle>
          <DialogDescription>Here’s what changed since you last looked.</DialogDescription>
        </DialogHeader>
        {updates.map((update) => (
          <section key={update.id} aria-labelledby={`update-${update.id}`} className="space-y-2">
            <div>
              <h3 id={`update-${update.id}`} className="text-base font-semibold">
                {update.title}
              </h3>
              <p className="text-sm text-foreground-secondary">{dateOf(update.id)}</p>
            </div>
            <ul className="list-disc space-y-1.5 pl-5 text-base">
              {update.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <DialogFooter>
          <Button type="button" className="min-h-11" onClick={close}>
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

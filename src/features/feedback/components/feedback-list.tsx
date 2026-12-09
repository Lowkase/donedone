"use client";

import { Trash2 } from "lucide-react";
import { startTransition } from "react";
import { toast } from "sonner";

import { SectionReady } from "@/components/section-ready";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";

import { deleteFeedback, setFeedbackStatus } from "../actions";
import { FEEDBACK_STATUSES, kindLabel, statusLabel } from "../labels";
import type { Feedback } from "../queries";

const dateFormat = new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" });

function act(action: () => Promise<{ ok: boolean; message?: string }>) {
  startTransition(async () => {
    const result = await action();
    if (!result.ok) toast.error(result.message ?? "That didn’t save. Try again.");
    else if (result.message) toast.success(result.message);
  });
}

export function FeedbackList({ items, isAdmin }: { items: Feedback[]; isAdmin: boolean }) {
  const groups = FEEDBACK_STATUSES.map((s) => ({
    ...s,
    items: items.filter((i) => i.status === s.id),
  })).filter((g) => g.items.length);

  return (
    <div className="space-y-6">
      <SectionReady />
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`feedback-${group.id}`}>
          <h2
            id={`feedback-${group.id}`}
            className="mb-2 text-sm font-semibold text-muted-foreground"
          >
            {group.label} ({group.items.length})
          </h2>
          <ul className="divide-y divide-border-faint rounded-xl border bg-card shadow-xs">
            {group.items.map((item) => (
              <li key={item.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{kindLabel(item.kind)}</Badge>
                  <span className="text-sm text-foreground-secondary">
                    {item.authorName ?? "Former member"} ·{" "}
                    {dateFormat.format(new Date(item.createdAt)).replace(".", "")}
                  </span>
                </div>
                <p className="text-base whitespace-pre-wrap">{item.body}</p>
                {isAdmin || item.canDelete ? (
                  <div className="flex items-center gap-2 pt-1">
                    {isAdmin ? (
                      <div className="w-40">
                        <label htmlFor={`status-${item.id}`} className="sr-only">
                          Status for “{item.body.slice(0, 40)}”
                        </label>
                        <NativeSelect
                          id={`status-${item.id}`}
                          value={item.status}
                          onChange={(e) => act(() => setFeedbackStatus(item.id, e.target.value))}
                        >
                          {FEEDBACK_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </NativeSelect>
                      </div>
                    ) : (
                      <span className="sr-only">Status: {statusLabel(item.status)}</span>
                    )}
                    {item.canDelete ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete “${item.body.slice(0, 40)}”`}
                        className="ml-auto size-11"
                        onClick={() => {
                          if (window.confirm("Delete this feedback?"))
                            act(() => deleteFeedback(item.id));
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

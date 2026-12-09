/** Feedback kinds and statuses (D74), in display order. Matches the database enums. */
export const FEEDBACK_KINDS = [
  { id: "request", label: "Idea or request" },
  { id: "fix", label: "Something’s not working" },
  { id: "feedback", label: "Other feedback" },
] as const;

export const FEEDBACK_STATUSES = [
  { id: "new", label: "New" },
  { id: "planned", label: "Planned" },
  { id: "done", label: "Done" },
  { id: "declined", label: "Won’t do" },
] as const;

export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]["id"];
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]["id"];

export const kindLabel = (id: FeedbackKind) => FEEDBACK_KINDS.find((k) => k.id === id)?.label ?? id;
export const statusLabel = (id: FeedbackStatus) =>
  FEEDBACK_STATUSES.find((s) => s.id === id)?.label ?? id;

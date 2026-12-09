/**
 * "What's new" notes (D75), newest first. Claude drafts one at the end of a
 * coding session; the owner approves the wording before it ships. Each id is
 * the release date ("2026-12-09", or "2026-12-09b" for a second that day), so
 * ids sort in release order.
 */
export type Update = { id: string; title: string; items: string[] };

export const UPDATES: Update[] = [
  {
    id: "2026-12-09",
    title: "Shopping categories, your week and feedback",
    items: [
      "The shopping list is grouped by category, in the order you walk the store. Tap an item to move it to another category, and DoneDone remembers it for next time.",
      "Admins can choose which day the meal plan week starts on, in Settings.",
      "There’s a new Feedback page for ideas, fixes and requests (under More on iPhone).",
    ],
  },
];

/**
 * Notes this person hasn't seen yet, newest first. People who joined after a
 * note was written don't get it: it describes a change they never noticed.
 */
export function unseenUpdates(
  updates: Update[],
  lastSeen: string | null,
  joinedOn: string,
): Update[] {
  return updates.filter(
    (u) => (lastSeen === null || u.id > lastSeen) && u.id.slice(0, 10) >= joinedOn,
  );
}

# Future modules and ideas

Not approved for implementation. Kept so v1 decisions don't block them. Full descriptions are in the original project brief.

| Idea                                              | How it would build on v1                                                                                          |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Inventory dictation (Claude API)                  | Dictate → parse into items → same review screen as paste import. Pennies per use; needs a paid API account (D13). |
| Recipe from photo                                 | Same review form as URL import, with a vision model parsing the photo.                                            |
| Household maintenance                             | New checklist-like module with recurrence and history; would add due dates and recurrence to tasks.               |
| Assets and equipment                              | Records with attachments (manuals, receipts); links to maintenance.                                               |
| Home projects                                     | Project with its own lists (reuses lists), materials and expenses.                                                |
| Documents                                         | Needs a separate storage and privacy review before any sensitive files are stored.                                |
| Reminders and notifications                       | Web push for installed PWAs; would serve maintenance, expiring warranties, garbage day.                           |
| Family calendar                                   | Stay on Google Calendar; possibly show upcoming events on Home through the Google Calendar API.                   |
| Finances, vehicles, pets, travel, notes, contacts | Independent modules; each enabled per household when wanted.                                                      |
| Sharing with specific members                     | Would replace the private/shared flag with a sharing table; RLS helpers are written to make this change local.    |
| Dark mode                                         | Tokens are semantic, so this is a second set of values.                                                           |
| Per-household module switches                     | Needed once there are more modules than tabs.                                                                     |

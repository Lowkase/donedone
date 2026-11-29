/**
 * Calendar dates as ISO strings ("2026-11-29"), with weeks running Sunday to
 * Saturday (D29). Arithmetic is done in UTC so it never shifts across time zones.
 */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  return toIso(new Date(toDate(iso).getTime() + days * DAY_MS));
}

/** The Sunday on or before the date. */
export function weekStart(iso: string) {
  return addDays(iso, -toDate(iso).getUTCDay());
}

export function weekDays(start: string) {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Today's date where the household is. */
export function todayIn(timeZone: string, now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(now);
  }
}

const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", ...options }).format(toDate(iso));

export function dayLabel(iso: string) {
  return {
    weekday: fmt(iso, { weekday: "short" }).replace(".", ""),
    long: fmt(iso, { weekday: "long", month: "long", day: "numeric" }),
    day: toDate(iso).getUTCDate(),
  };
}

/** "Nov 29 – Dec 5", or "Dec 27, 2026 – Jan 2, 2027" across a year. */
export function weekRangeLabel(start: string) {
  const end = addDays(start, 6);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const short = { month: "short", day: "numeric" } as const;
  const withYear = { ...short, year: "numeric" } as const;
  return `${fmt(start, sameYear ? short : withYear)} – ${fmt(end, sameYear ? short : withYear)}`.replace(
    /\./g,
    "",
  );
}

import { describe, expect, it } from "vitest";

import { addDays, dayLabel, isIsoDate, todayIn, weekDays, weekRangeLabel, weekStart } from "./week";

describe("weeks", () => {
  it("start on Sunday", () => {
    expect(weekStart("2026-11-29")).toBe("2026-11-29"); // Sunday
    expect(weekStart("2026-12-05")).toBe("2026-11-29"); // Saturday
    expect(weekStart("2026-12-06")).toBe("2026-12-06");
    expect(weekStart("2027-01-01")).toBe("2026-12-27");
  });

  it("starts on the household's chosen day", () => {
    // 2026-12-09 is a Wednesday.
    expect(weekStart("2026-12-09", 1)).toBe("2026-12-07"); // Monday
    expect(weekStart("2026-12-09", 3)).toBe("2026-12-09"); // Wednesday itself
    expect(weekStart("2026-12-09", 4)).toBe("2026-12-03"); // Thursday before
    expect(weekStart("2026-12-09", 6)).toBe("2026-12-05"); // Saturday
    expect(weekStart("2027-01-01", 1)).toBe("2026-12-28"); // across a year
  });

  it("list seven days and cross months and years", () => {
    expect(weekDays("2026-12-27")).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08"); // daylight saving doesn't matter
  });

  it("validate dates", () => {
    expect(isIsoDate("2026-11-29")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("29/11/2026")).toBe(false);
  });

  it("know today in the household's time zone", () => {
    const lateEvening = new Date("2026-11-30T03:30:00Z"); // 22:30 in Toronto, Sunday
    expect(todayIn("America/Toronto", lateEvening)).toBe("2026-11-29");
    expect(todayIn("UTC", lateEvening)).toBe("2026-11-30");
    expect(todayIn("Not/AZone", lateEvening)).toBe("2026-11-29");
  });

  it("label days and weeks", () => {
    expect(dayLabel("2026-11-29")).toMatchObject({ weekday: "Sun", day: 29 });
    expect(weekRangeLabel("2026-11-29")).toBe("Nov 29 – Dec 5");
    expect(weekRangeLabel("2026-12-27")).toBe("Dec 27, 2026 – Jan 2, 2027");
  });
});

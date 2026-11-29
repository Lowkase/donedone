"use client";

import { useEffect } from "react";

/**
 * Remembers this device's time zone in a cookie so the server knows what
 * "today" and "this week" mean for the household (the server runs in UTC).
 */
export function TimeZoneCookie() {
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && !document.cookie.includes(`tz=${encodeURIComponent(tz)}`)) {
      document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
    }
  }, []);
  return null;
}

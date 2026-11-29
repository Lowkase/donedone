"use client";

import { useEffect } from "react";

/**
 * Marks <html data-hydrated> once the page is interactive. End-to-end tests
 * wait for it before typing, so slow machines don't race the JavaScript.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);
  return null;
}

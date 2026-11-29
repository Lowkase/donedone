"use client";

import { useEffect, useRef } from "react";

/**
 * Renders an empty marker that gets data-ready once this streamed section is
 * interactive. The page shell hydrates first; end-to-end tests wait for this
 * before interacting with the section.
 */
export function SectionReady() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ref.current?.setAttribute("data-ready", "true");
  }, []);
  return <span ref={ref} data-section-ready="" hidden />;
}

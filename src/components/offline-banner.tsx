"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Tells people when the device is offline, since changes can't save then (no offline mode, D28). */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-foreground px-4 py-2 pt-[max(0.5rem,var(--safe-top))] text-sm font-medium text-background md:pt-2"
    >
      <WifiOff aria-hidden="true" className="size-4" />
      You’re offline. Changes won’t save until you reconnect.
    </div>
  );
}

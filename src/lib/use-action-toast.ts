"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import type { ActionResult } from "./action-result";

/** Shows a toast whenever a Server Action returns a new result with a message. */
export function useActionToast(state: ActionResult) {
  const last = useRef(state);
  useEffect(() => {
    if (state === last.current) return;
    last.current = state;
    if (!state.message) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);
}

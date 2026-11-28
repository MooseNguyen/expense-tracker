"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import type { ActionState } from "@/lib/action-state";

/** Shows a toast for each new action result and runs `onSuccess` once per success. */
export function useActionFeedback(state: ActionState, onSuccess?: () => void) {
  const lastHandled = useRef<ActionState | null>(null);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  });

  useEffect(() => {
    if (state === lastHandled.current || state.status === "idle") return;
    lastHandled.current = state;

    if (state.status === "success") {
      toast.success(state.message);
      onSuccessRef.current?.();
    } else if (!state.fieldErrors) {
      // Field errors are shown inline next to the inputs instead.
      toast.error(state.message);
    }
  }, [state]);
}

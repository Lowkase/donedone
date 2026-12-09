"use client";

import { Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { sendFeedback } from "../actions";
import { FEEDBACK_KINDS } from "../labels";

export function FeedbackForm() {
  const [state, action, pending] = useActionState(sendFeedback, idle);
  useActionToast(state);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      <FormField id="feedbackKind" label="What kind?" error={state.fieldErrors?.kind?.[0]}>
        {(props) => (
          <NativeSelect {...props} name="kind" defaultValue="request">
            {FEEDBACK_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <FormField id="feedbackBody" label="Details" error={state.fieldErrors?.body?.[0]}>
        {(props) => (
          <Textarea
            {...props}
            name="body"
            rows={4}
            maxLength={2000}
            placeholder="Tell us about it"
            required
          />
        )}
      </FormField>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        <Send aria-hidden="true" data-icon="inline-start" />
        Send
      </Button>
    </form>
  );
}

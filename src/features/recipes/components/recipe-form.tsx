"use client";

import { Link2, Lock, Users } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceGroup } from "@/features/lists/components/choice-group";
import { idle } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";
import { useActionToast } from "@/lib/use-action-toast";

import { importRecipeFromUrl, saveRecipe } from "../actions";

export type RecipeFormValues = {
  id?: string;
  title: string;
  description: string;
  servings: string;
  prepMinutes: string;
  cookMinutes: string;
  ingredients: string;
  steps: string;
  tags: string;
  sourceUrl: string;
};

export const EMPTY_RECIPE: RecipeFormValues = {
  title: "",
  description: "",
  servings: "",
  prepMinutes: "",
  cookMinutes: "",
  ingredients: "",
  steps: "",
  tags: "",
  sourceUrl: "",
};

export function RecipeForm({ initial, isNew }: { initial: RecipeFormValues; isNew: boolean }) {
  // Importing replaces the form's starting values; the key remounts the fields.
  const [values, setValues] = useState(initial);
  const [version, setVersion] = useState(0);

  return (
    <div className="space-y-6">
      {isNew ? (
        <ImportPanel
          onImported={(v) => {
            setValues(v);
            setVersion((n) => n + 1);
          }}
        />
      ) : null}
      <RecipeFields key={version} values={values} isNew={isNew} />
    </div>
  );
}

function ImportPanel({ onImported }: { onImported: (values: RecipeFormValues) => void }) {
  const [url, setUrl] = useState("");
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      const result = await safely(() => importRecipeFromUrl(url));
      if (!result.ok) return void toast.error(result.message);
      const r = result.recipe;
      onImported({
        title: r.title,
        description: r.description ?? "",
        servings: r.servings?.toString() ?? "",
        prepMinutes: r.prepMinutes?.toString() ?? "",
        cookMinutes: r.cookMinutes?.toString() ?? "",
        ingredients: r.ingredients.join("\n"),
        steps: r.steps.join("\n\n"),
        tags: r.tags.join(", "),
        sourceUrl: r.sourceUrl,
      });
      toast.success("Recipe filled in. Check it over, then save.");
    });
  }

  return (
    <section className="rounded-xl border bg-amber-tint/40 p-4">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Link2 aria-hidden="true" className="size-5 text-amber" strokeWidth={1.75} />
        Import from a recipe website
      </h2>
      <p className="mt-0.5 mb-3 text-sm text-foreground-secondary">
        Paste a link and the form below fills in. Nothing is saved until you press Save.
      </p>
      <div className="flex gap-2">
        <label htmlFor="import-url" className="sr-only">
          Recipe web address
        </label>
        <Input
          id="import-url"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (url.trim()) run();
            }
          }}
          placeholder="https://"
          autoComplete="off"
        />
        <Button type="button" variant="outline" onClick={run} disabled={!url.trim() || pending}>
          {pending ? "Reading…" : "Import"}
        </Button>
      </div>
    </section>
  );
}

function RecipeFields({ values, isNew }: { values: RecipeFormValues; isNew: boolean }) {
  const [state, action, pending] = useActionState(saveRecipe, idle);
  const [visibility, setVisibility] = useState<"private" | "shared">("shared");
  useActionToast(state);
  const err = (name: string) => state.fieldErrors?.[name]?.[0];

  return (
    <form action={action} className="space-y-5">
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <FormField id="title" label="Title" error={err("title")}>
        {(p) => <Input {...p} name="title" defaultValue={values.title} required maxLength={150} />}
      </FormField>

      <FormField id="description" label="Description" error={err("description")}>
        {(p) => (
          <Textarea
            {...p}
            name="description"
            defaultValue={values.description}
            rows={2}
            maxLength={2000}
          />
        )}
      </FormField>

      <div className="grid grid-cols-3 gap-3">
        <FormField id="servings" label="Servings" error={err("servings")}>
          {(p) => (
            <Input
              {...p}
              name="servings"
              defaultValue={values.servings}
              inputMode="numeric"
              pattern="[0-9]*"
            />
          )}
        </FormField>
        <FormField id="prepMinutes" label="Prep (min)" error={err("prepMinutes")}>
          {(p) => (
            <Input
              {...p}
              name="prepMinutes"
              defaultValue={values.prepMinutes}
              inputMode="numeric"
              pattern="[0-9]*"
            />
          )}
        </FormField>
        <FormField id="cookMinutes" label="Cook (min)" error={err("cookMinutes")}>
          {(p) => (
            <Input
              {...p}
              name="cookMinutes"
              defaultValue={values.cookMinutes}
              inputMode="numeric"
              pattern="[0-9]*"
            />
          )}
        </FormField>
      </div>

      <FormField
        id="ingredients"
        label="Ingredients"
        hint="One per line, like “2 cups flour, sifted”. A line ending in a colon starts a section."
        error={err("ingredients")}
      >
        {(p) => (
          <Textarea
            {...p}
            name="ingredients"
            defaultValue={values.ingredients}
            rows={8}
            placeholder={"2 cups flour\n1 tsp salt\n\nFor the glaze:\n1 cup icing sugar"}
          />
        )}
      </FormField>

      <FormField
        id="steps"
        label="Steps"
        hint="One step per line, or separate steps with a blank line."
        error={err("steps")}
      >
        {(p) => <Textarea {...p} name="steps" defaultValue={values.steps} rows={8} />}
      </FormField>

      <FormField
        id="tags"
        label="Tags"
        hint="Separated by commas, like “dinner, chicken”."
        error={err("tags")}
      >
        {(p) => <Input {...p} name="tags" defaultValue={values.tags} autoComplete="off" />}
      </FormField>

      <FormField id="sourceUrl" label="Source link" error={err("sourceUrl")}>
        {(p) => (
          <Input
            {...p}
            name="sourceUrl"
            type="url"
            inputMode="url"
            defaultValue={values.sourceUrl}
            placeholder="https://"
          />
        )}
      </FormField>

      {isNew ? (
        <ChoiceGroup
          name="visibility"
          legend="Who can see it"
          value={visibility}
          onChange={setVisibility}
          options={[
            {
              value: "shared",
              label: "Household",
              description: "Everyone can see, cook and rate it.",
              icon: Users,
            },
            {
              value: "private",
              label: "Only me",
              description: "Nobody else can see it.",
              icon: Lock,
            },
          ]}
        />
      ) : null}

      <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
        {isNew ? "Save recipe" : "Save changes"}
      </Button>
    </form>
  );
}

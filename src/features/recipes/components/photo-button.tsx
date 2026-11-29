"use client";

import { Camera, ImageOff } from "lucide-react";
import { useRef, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { safely } from "@/lib/safe-action";

import { setRecipePhoto } from "../actions";

const MAX_EDGE = 1600;

/** Shrinks a photo in the browser before upload (D: photos are compressed client-side). */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode"))),
      "image/jpeg",
      0.82,
    ),
  );
}

export function PhotoButton({
  recipeId,
  householdId,
  hasPhoto,
}: {
  recipeId: string;
  householdId: string;
  hasPhoto: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    startTransition(async () => {
      try {
        const blob = await compress(file);
        const path = `${householdId}/${recipeId}/${crypto.randomUUID()}.jpg`;
        const supabase = createClient();
        const { error } = await supabase.storage
          .from("recipe-photos")
          .upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        const result = await safely(() => setRecipePhoto(recipeId, path));
        if (result.ok) toast.success(result.message);
        else toast.error(result.message);
      } catch {
        toast.error("That photo didn’t upload. Try a different one.");
      }
    });
  }

  return (
    <div className="flex gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
      >
        <Camera aria-hidden="true" data-icon="inline-start" />
        {pending ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
      </Button>
      {hasPhoto ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await safely(() => setRecipePhoto(recipeId, null));
              if (!result.ok) toast.error(result.message);
            })
          }
        >
          <ImageOff aria-hidden="true" data-icon="inline-start" />
          Remove
        </Button>
      ) : null}
    </div>
  );
}

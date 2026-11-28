import { SearchX } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg items-center px-4">
      <EmptyState
        icon={SearchX}
        title="That page isn’t here"
        description="It may have been deleted, moved to the trash, or made private."
        action={<Button render={<Link href="/" />}>Go home</Button>}
        className="w-full"
      />
    </main>
  );
}

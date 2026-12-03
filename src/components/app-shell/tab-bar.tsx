"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { isActive, MORE_ITEMS, NAV_ITEMS } from "./nav-items";

const accentText = { blue: "text-blue", amber: "text-amber", peach: "text-peach" } as const;

const tabClass =
  "flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset";

/**
 * Phone navigation: fixed bottom tab bar, clear of the iOS home indicator.
 * The last tab, "More", opens a sheet with the less-used places (D68).
 */
export function TabBar() {
  return <TabBarLinks pathname={usePathname()} />;
}

/** Without a pathname (while it streams in) no item is marked current. */
export function TabBarLinks({ pathname }: { pathname: string | null }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = pathname !== null && MORE_ITEMS.some(({ href }) => isActive(pathname, href));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-(--safe-bottom) backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid h-(--tab-bar-height) max-w-lg grid-cols-6">
        {NAV_ITEMS.map(({ href, label, icon: Icon, accent }) => {
          const active = pathname !== null && isActive(pathname, href);
          return (
            <li key={href} className="flex">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(tabClass, active && "text-foreground")}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={active ? 2 : 1.75}
                  className={cn("size-6", active && accent && accentText[accent])}
                />
                {label}
              </Link>
            </li>
          );
        })}
        <li className="flex">
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(tabClass, moreActive && "text-foreground")}
          >
            <MoreHorizontal
              aria-hidden="true"
              strokeWidth={moreActive ? 2 : 1.75}
              className="size-6"
            />
            More
          </button>
        </li>
      </ul>
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="gap-3 rounded-t-2xl px-4 pt-5 pb-[calc(var(--safe-bottom)+1.25rem)]"
        >
          <SheetHeader className="p-0 pr-10">
            <SheetTitle className="text-lg">More</SheetTitle>
          </SheetHeader>
          <nav aria-label="More">
            <ul className="divide-y divide-border-faint rounded-xl border bg-card">
              {MORE_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname !== null && isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className="flex min-h-12 items-center gap-3 px-4 text-base font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="size-5 text-muted-foreground"
                      />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </nav>
  );
}

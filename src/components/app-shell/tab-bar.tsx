"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isActive, NAV_ITEMS } from "./nav-items";

const accentText = { blue: "text-blue", amber: "text-amber", peach: "text-peach" } as const;

/** Phone navigation: fixed bottom tab bar, clear of the iOS home indicator. */
export function TabBar() {
  return <TabBarLinks pathname={usePathname()} />;
}

/** Without a pathname (while it streams in) no item is marked current. */
export function TabBarLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-(--safe-bottom) backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid h-(--tab-bar-height) max-w-lg grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon, accent }) => {
          const active = pathname !== null && isActive(pathname, href);
          return (
            <li key={href} className="flex">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset",
                  active && "text-foreground",
                )}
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
      </ul>
    </nav>
  );
}

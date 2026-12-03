"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isActive, NAV_ITEMS, SIDEBAR_MORE_ITEMS, type NavItem } from "./nav-items";

const accentText = { blue: "text-blue", amber: "text-amber", peach: "text-peach" } as const;

/** Tablet and desktop navigation: icon rail at md, full labels at lg. */
export function SidebarNav() {
  return <SidebarNavLinks pathname={usePathname()} />;
}

/** Without a pathname (while it streams in) no item is marked current. */
export function SidebarNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <SidebarLink key={item.href} item={item} pathname={pathname} />
      ))}
      <div role="separator" className="mx-3 my-2 border-t border-border-faint" />
      {SIDEBAR_MORE_ITEMS.map((item) => (
        <SidebarLink key={item.href} item={item} pathname={pathname} />
      ))}
    </nav>
  );
}

function SidebarLink({
  item: { href, label, icon: Icon, accent },
  pathname,
}: {
  item: NavItem;
  pathname: string | null;
}) {
  const active = pathname !== null && isActive(pathname, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium text-foreground-secondary transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:justify-center lg:justify-start",
        active && "bg-card text-foreground shadow-xs ring-1 ring-border",
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn("size-5 shrink-0", active && accent && accentText[accent])}
      />
      <span className="md:sr-only lg:not-sr-only">{label}</span>
    </Link>
  );
}

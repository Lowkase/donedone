import {
  BookOpen,
  CalendarDays,
  House,
  ListChecks,
  MessageSquarePlus,
  Settings,
  ShoppingCart,
  Trash2,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Module accent colour (D32). */
  accent?: "blue" | "amber" | "peach";
};

// Order matches the mobile tab bar (D22).
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/shopping", label: "Shopping", icon: ShoppingCart, accent: "blue" },
  { href: "/meals", label: "Meals", icon: CalendarDays, accent: "peach" },
  { href: "/recipes", label: "Recipes", icon: BookOpen, accent: "amber" },
  { href: "/lists", label: "Lists", icon: ListChecks },
];

/**
 * Less-used places. Phones reach them through the "More" tab, so new modules
 * can join here without the tab bar growing; the sidebar lists the ones that
 * aren't already in the account menu.
 */
export const MORE_ITEMS: NavItem[] = [
  { href: "/feedback", label: "Feedback", icon: MessageSquarePlus },
  { href: "/trash", label: "Trash", icon: Trash2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const SIDEBAR_MORE_ITEMS = MORE_ITEMS.filter((item) => item.href !== "/settings");

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

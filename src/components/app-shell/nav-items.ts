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
 * Less-used places, below a separator in the sidebar. Phones reach them through
 * the "More" tab, so new modules can join here without the tab bar growing (D80).
 */
export const MORE_ITEMS: NavItem[] = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/feedback", label: "Feedback", icon: MessageSquarePlus },
  { href: "/trash", label: "Trash", icon: Trash2 },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

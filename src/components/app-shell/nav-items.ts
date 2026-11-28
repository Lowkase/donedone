import {
  BookOpen,
  CalendarDays,
  House,
  ListChecks,
  ShoppingCart,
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

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

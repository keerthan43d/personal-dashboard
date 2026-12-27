import {
  LayoutDashboard, Users, BookOpen, Film, Tv, Settings, BookMarked, PenLine, Newspaper,
  Flower2, Wallet, Crown, Bot, Telescope, Megaphone, type LucideIcon,
} from "lucide-react";
import { HUES, type Hue } from "@/components/kinetic/hues";

export type NavItem = { href: string; label: string; icon: LucideIcon; hue: Hue };

/** Every tab, in sidebar order. The search box lists the same ones. */
export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, hue: HUES.marigold },
  { href: "/journal", label: "Journal", icon: BookMarked, hue: HUES.green },
  { href: "/vision-board", label: "Vision Board 2027", icon: Telescope, hue: HUES.coral },
  { href: "/marketing-journal", label: "Marketing Journal", icon: Megaphone, hue: HUES.violet },
  { href: "/stupa", label: "The Stupa", icon: Flower2, hue: HUES.pink },
  { href: "/expenses", label: "Expenses", icon: Wallet, hue: HUES.sky },
  { href: "/clients", label: "Clients", icon: Users, hue: HUES.marigold },
  { href: "/books", label: "Library", icon: BookOpen, hue: HUES.green },
  { href: "/movies", label: "Visions", icon: Film, hue: HUES.coral },
  { href: "/tv-shows", label: "TV Shows", icon: Tv, hue: HUES.violet },
  { href: "/news", label: "News", icon: Newspaper, hue: HUES.pink },
  { href: "/linkedin-workflow", label: "Content", icon: PenLine, hue: HUES.sky },
  { href: "/gods", label: "Gods of Marketing", icon: Crown, hue: HUES.marigold },
  { href: "/llm-arena", label: "LLM Arena", icon: Bot, hue: HUES.green },
];

export const SETTINGS: NavItem = { href: "/settings", label: "Settings", icon: Settings, hue: HUES.stone };

/** Pages inside a tab, reachable from the search box. */
export const INNER: NavItem[] = [
  { href: "/journal/insights", label: "Journal insights", icon: BookMarked, hue: HUES.green },
  { href: "/journal/problems", label: "Problem log", icon: BookMarked, hue: HUES.green },
  { href: "/journal/ships", label: "Ship log", icon: BookMarked, hue: HUES.green },
  { href: "/journal/ideas", label: "Ideas", icon: BookMarked, hue: HUES.green },
  { href: "/marketing-journal/lessons", label: "Marketing lessons", icon: Megaphone, hue: HUES.violet },
];

export const isActive = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

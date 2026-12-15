import Link from "next/link";
import {
  BriefcaseBusiness,
  Compass,
  Globe,
  Home,
  LayoutDashboard,
  MapPinned,
  Plane,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

export const explore = [
  { label: "Home", href: "/", icon: Home },
  { label: "Explore", href: "/destinations", icon: Compass },
  { label: "AI Planner", href: "/ai-planner", icon: Sparkles },
];
export const traveler = [
  { label: "Dashboard", href: "/user/dashboard", icon: LayoutDashboard },
  { label: "My Bookings", href: "/user/bookings", icon: BriefcaseBusiness },
];
export const admin = [
  { label: "Overview", href: "/admin/analytics", icon: LayoutDashboard },
  { label: "Destinations", href: "/admin/items", icon: MapPinned },
  { label: "Bookings", href: "/admin/bookings", icon: BriefcaseBusiness },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
];
export const guest = [
  { label: "Login", href: "/login" },
  { label: "Join Free", href: "/register" },
];
export function activeLink(path: string, href: string) {
  return path === href || (href !== "/" && path.startsWith(href + "/"));
}
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="GlobeTrek AI home"
      className="inline-flex shrink-0 items-center gap-2.5 rounded-xl text-xl font-extrabold tracking-tighter"
    >
      <span
        aria-hidden
        className="relative grid size-10 place-items-center rounded-2xl bg-linear-to-br from-sky-400 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/15"
      >
        <Globe size={24} strokeWidth={1.65} className="-rotate-12" />
        <Plane
          className="absolute -top-0.5 -right-0.5 rounded-full bg-blue-600 p-0.5"
          size={17}
          fill="white"
        />
      </span>
      <span className={light ? "text-white" : "text-slate-950"}>
        GlobeTrek
        <span className={light ? "text-sky-300" : "text-blue-600"}> AI</span>
      </span>
    </Link>
  );
}

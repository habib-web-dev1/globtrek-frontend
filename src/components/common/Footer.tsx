"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, Sparkles } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { admin, Brand, explore, guest, traveler } from "./navigation";

const categories = ["Adventure", "Cultural", "Luxury", "Budget"].map(
  (label) => ({ label, href: "/destinations?category=" + label.toLowerCase() }),
);
export default function Footer() {
  const { token, user } = useAuthStore();
  const pathname = usePathname();
  const isAdmin = token && user?.role === "ADMIN";
  const groups = [
    { title: "Explore", links: explore },
    { title: "Trip styles", links: categories },
    {
      title: isAdmin ? "Admin panel" : "Account",
      links: isAdmin ? admin : token ? traveler : guest,
    },
  ];
  function top() {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }
  return (
    <footer className="relative isolate overflow-hidden bg-slate-950 text-slate-300">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,#103063,transparent_55%)]"
      />
      <svg
        aria-hidden
        viewBox="0 0 440 280"
        className="pointer-events-none absolute -right-24 -bottom-14 -z-10 w-[32rem] text-sky-300/10"
        fill="none"
        stroke="currentColor"
      >
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse
            key={i}
            cx="275"
            cy="200"
            rx={70 + i * 14}
            ry={34 + i * 8}
            transform="rotate(-32 275 200)"
          />
        ))}
      </svg>
      <div className="mx-auto w-[90%] max-w-7xl pt-12 pb-7 sm:w-[88%] lg:pt-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr] lg:gap-16">
          <div>
            <Brand light />
            <p className="mt-5 max-w-xs text-sm leading-6 text-slate-300">
              Explore destinations, plan a trip with AI and keep your bookings
              in one place.
            </p>
            <Link
              href={
                pathname === "/ai-planner" ? "/destinations" : "/ai-planner"
              }
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-sky-200/25 bg-sky-200/10 px-5 text-sm font-bold text-sky-100 transition hover:bg-sky-200/20"
            >
              {pathname === "/ai-planner" ? (
                "Explore destinations"
              ) : (
                <>
                  <Sparkles size={16} />
                  Plan a trip
                </>
              )}
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3"
          >
            {groups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="mb-3 text-xs font-extrabold tracking-[0.14em] text-sky-200 uppercase">
                  {title}
                </h2>
                <ul>
                  {links.map(({ label, href }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={pathname === href ? "page" : undefined}
                        className="inline-flex min-h-10 items-center text-sm transition hover:text-sky-200 hover:underline hover:underline-offset-4 aria-[current=page]:font-bold aria-[current=page]:text-white"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-slate-400 sm:text-sm">
          <p>© {new Date().getFullYear()} GlobeTrek AI</p>
          <button
            onClick={top}
            className="group flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-slate-200 hover:text-white"
          >
            Back to top
            <span className="grid size-9 place-items-center rounded-full border border-white/20 transition group-hover:bg-white/10">
              <ArrowUp size={16} />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}

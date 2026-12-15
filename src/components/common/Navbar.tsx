"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  ShieldCheck,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import {
  activeLink,
  admin,
  Brand,
  explore,
  guest,
  traveler,
} from "./navigation";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, isDemoAdmin, logout } = useAuthStore();
  const signed = !!token;
  const isAdmin = signed && user?.role === "ADMIN";
  const demo = isAdmin && isDemoAdmin;
  const links = isAdmin ? admin : signed ? [...explore, ...traveler] : explore;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const light = pathname === "/" && !scrolled;
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    const panel = menu.current;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => panel?.close();
    close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [pathname, signed, isAdmin]);
  function exit() {
    menu.current?.close();
    logout();
    router.push("/login");
  }
  const identity = (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-sky-400 to-blue-700 text-sm font-bold text-white"
      >
        {user?.name?.trim().charAt(0).toUpperCase() || "G"}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold">{user?.name}</p>
        <p className="text-xs opacity-80">
          {isAdmin ? "Administrator" : "Traveler"}
        </p>
      </div>
    </div>
  );
  function authLinks(mobile = false) {
    return guest.map(({ href, label }, index) => (
      <Link
        key={href}
        href={href}
        onClick={() => menu.current?.close()}
        aria-current={pathname === href ? "page" : undefined}
        className={
          "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold whitespace-nowrap transition " +
          (index
            ? "bg-blue-600 text-white shadow-md shadow-blue-600/15 hover:bg-blue-700"
            : !mobile && light
              ? "text-white hover:bg-white/15 aria-[current=page]:bg-white/15"
              : "text-slate-800 hover:bg-slate-100 aria-[current=page]:bg-blue-50")
        }
      >
        {label}
        {index === 1 && <ArrowUpRight size={16} />}
      </Link>
    ));
  }
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[100]">
        {demo && (
          <div className="flex h-7 items-center justify-center gap-2 bg-amber-400 text-xs font-bold text-slate-950">
            <ShieldCheck size={14} />
            Demo admin · Read only
            <span className="hidden sm:inline">
              Editing and deletion are disabled.
            </span>
          </div>
        )}
        <nav
          aria-label="Main"
          className={
            "transition-colors duration-300 " +
            (light
              ? "bg-linear-to-b from-slate-950/30 to-transparent text-white"
              : "border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl")
          }
        >
          <div className="mx-auto flex h-16 w-[90%] max-w-7xl items-center justify-between gap-3 sm:w-[88%] lg:h-[68px]">
            <Brand light={light} />
            <div className="hidden items-center gap-1 lg:flex">
              {links.map(({ href, label, icon: Icon }) => {
                const active = activeLink(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={
                      "flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition xl:px-4 " +
                      (light
                        ? active
                          ? "bg-white/20 text-white ring-1 ring-inset ring-white/20"
                          : "text-white hover:bg-white/10"
                        : active
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950")
                    }
                  >
                    <Icon
                      className={signed ? "hidden xl:block" : ""}
                      size={16}
                    />
                    {label}
                  </Link>
                );
              })}
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              {signed ? (
                <>
                  <div className="max-w-32 xl:max-w-48">{identity}</div>
                  <button
                    aria-label="Logout"
                    title="Logout"
                    onClick={exit}
                    className={
                      "grid size-11 cursor-pointer place-items-center rounded-full transition hover:bg-rose-50 hover:text-rose-700 " +
                      (light ? "bg-white/10" : "text-slate-600")
                    }
                  >
                    <LogOut size={18} />
                  </button>
                </>
              ) : (
                authLinks()
              )}
            </div>
            <button
              className={
                "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full lg:hidden " +
                (light ? "bg-white/15 ring-1 ring-white/25" : "bg-slate-100")
              }
              aria-label="Open navigation"
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => {
                menu.current?.showModal();
                setOpen(true);
              }}
            >
              <Menu size={22} />
            </button>
          </div>
        </nav>
      </header>
      <dialog
        id="site-menu"
        ref={menu}
        aria-label="Site navigation"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="fixed inset-0 m-0 ml-auto h-dvh max-h-none w-[min(100%,390px)] max-w-none overscroll-contain bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
      >
        <div className="flex min-h-full flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <span className="text-xl font-extrabold tracking-tight">
              {isAdmin ? "Admin menu" : "Menu"}
            </span>
            <button
              className="grid size-11 cursor-pointer place-items-center rounded-full bg-slate-100"
              aria-label="Close navigation"
              onClick={() => menu.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
          {signed && (
            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              {identity}
              {demo && (
                <p className="mt-3 text-xs font-bold text-amber-800">
                  Demo admin · Read only
                </p>
              )}
            </div>
          )}
          <nav aria-label="Mobile" className="my-5 grid gap-1">
            {(isAdmin ? [...admin, ...explore] : links).map(
              ({ href, label, icon: Icon }, i) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => menu.current?.close()}
                  aria-current={activeLink(pathname, href) ? "page" : undefined}
                  className={
                    "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700 " +
                    (isAdmin && i === admin.length ? "mt-4" : "")
                  }
                >
                  <Icon size={19} />
                  {label}
                  <ChevronRight className="ml-auto opacity-50" size={16} />
                </Link>
              ),
            )}
          </nav>
          <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-200 pt-5">
            {signed ? (
              <button
                onClick={exit}
                className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-rose-50 text-sm font-bold text-rose-700"
              >
                <LogOut size={17} />
                Logout
              </button>
            ) : (
              authLinks(true)
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

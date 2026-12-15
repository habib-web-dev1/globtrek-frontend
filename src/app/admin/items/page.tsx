"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  RefreshCw,
  Search,
  LayoutGrid,
  List,
  MapPin,
  Star,
  ExternalLink,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Compass,
} from "lucide-react";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import api from "@/services/api";
import Editor, { Photo } from "./Editor";
import {
  categories,
  availability,
  label,
  money,
  sorts,
  type Listing,
  type Action,
} from "./catalog";
import "./catalog.css";

const defaults = {
  search: "",
  category: "",
  status: "",
  sort: String(sorts[0][0]),
  page: 1,
};
const limit = 12;
export default function Page() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <Catalog />
    </ProtectedRoute>
  );
}

function Catalog() {
  const demo = useAuthStore((s) => s.isDemoAdmin);
  const [query, setQuery] = useState(defaults);
  const [grid, setGrid] = useState(true);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    items: Listing[];
    total: number;
    failed?: boolean;
  }>();
  const [action, setAction] = useState<Action>();
  const [notice, setNotice] = useState("");
  const { search, category, status, sort, page } = query;
  const key = JSON.stringify([query, revision]);
  const data = result?.key === key ? result : null;
  const pages = Math.ceil((data?.total ?? 0) / limit);
  const refresh = () => setRevision((v) => v + 1);
  function change(values: Partial<typeof defaults>) {
    setQuery({ ...query, page: 1, ...values });
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(
      async () => {
        try {
          const { data } = await api.get("/items", {
            signal,
            params: {
              page,
              limit,
              sort,
              searchTerm: search.trim() || undefined,
              category: category || undefined,
              status: status || undefined,
            },
          });
          if (signal.aborted) return;
          const total = data.meta.total;
          if (page > 1 && page > Math.ceil(total / limit)) {
            setQuery((q) => ({
              ...q,
              page: Math.max(1, Math.ceil(total / limit)),
            }));
            return;
          }
          setResult({ key, items: data.data, total });
        } catch {
          if (!signal.aborted)
            setResult({ key, failed: true, items: [], total: 0 });
        }
      },
      search ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, search, page, category, status, sort]);

  function saved() {
    setNotice(
      action?.kind === "create"
        ? "Destination added."
        : action?.kind === "delete"
          ? "Destination deleted."
          : "Changes saved.",
    );
    if (action?.kind === "create") setQuery(defaults);
    setAction(undefined);
    refresh();
  }
  function go(page: number) {
    change({ page });
    document.getElementById("catalog-tools")?.scrollIntoView();
  }

  return (
    <main
      className={
        "min-h-screen bg-slate-50 pb-20 text-slate-900 " +
        (demo ? "pt-32" : "pt-24 sm:pt-28")
      }
    >
      <div className="mx-auto w-[92%] max-w-7xl sm:w-[88%]">
        <header className="relative isolate flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-3xl bg-slate-900 p-6 text-white sm:p-10">
          <Image
            src="/kyoto.jpg"
            fill
            priority
            alt=""
            className="-z-20 object-cover object-[60%_47%]"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/95 via-slate-950/70 to-slate-950/30" />
          <div>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-200 hover:underline"
            >
              <ArrowLeft size={15} /> Admin dashboard
            </Link>
            <h1 className="mt-5 text-[clamp(2rem,4.6vw,4rem)] font-bold leading-tight tracking-tight">
              Destination{" "}
              <em className="font-serif font-normal text-sky-200">catalog</em>
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              {demo
                ? "Read-only preview · Browse listings and check availability."
                : "Manage listings, prices and availability."}
            </p>
          </div>
          <button
            className="catalog-btn primary"
            disabled={demo}
            onClick={() => setAction({ kind: "create" })}
          >
            <Plus size={18} /> Add destination
          </button>
        </header>
        {notice && (
          <div
            role="status"
            className="mt-4 flex justify-between rounded-xl bg-emerald-100 p-4 text-sm text-emerald-900"
          >
            {notice}
            <button onClick={() => setNotice("")}>Dismiss</button>
          </div>
        )}
        <section
          id="catalog-tools"
          aria-label="Catalog controls"
          className="mt-6 grid scroll-mt-32 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]"
        >
          <label className="relative">
            <Search
              size={18}
              className="absolute left-3 top-3.5 text-slate-400"
            />
            <input
              type="search"
              aria-label="Search destinations"
              className="pl-10"
              placeholder="Search destinations, locations, tags"
              value={search}
              onChange={(e) => change({ search: e.target.value })}
            />
          </label>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => change({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {label(c)}
              </option>
            ))}
          </select>
          <select
            aria-label="Availability"
            value={status}
            onChange={(e) => change({ status: e.target.value })}
          >
            <option value="">All statuses</option>
            {availability.map((c) => (
              <option key={c} value={c}>
                {label(c)}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => change({ sort: e.target.value })}
          >
            {sorts.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </section>
        <div className="my-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 aria-live="polite" className="font-bold">
              {!data
                ? "Loading…"
                : data.failed
                  ? "Catalog unavailable"
                  : data.total + " destination" + (data.total === 1 ? "" : "s")}
            </h2>
            {(search || status || category || sort !== defaults.sort) && (
              <button
                className="text-sm font-semibold text-sky-700 hover:underline"
                onClick={() => setQuery(defaults)}
              >
                Reset filters
              </button>
            )}
          </div>
          <div className="flex gap-1">
            <button
              className="catalog-icon"
              aria-label="Refresh catalog"
              disabled={!data}
              onClick={refresh}
            >
              <RefreshCw size={16} />
            </button>
            <button
              className="catalog-icon"
              aria-label="Grid view"
              aria-pressed={grid}
              onClick={() => setGrid(true)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              className="catalog-icon"
              aria-label="List view"
              aria-pressed={!grid}
              onClick={() => setGrid(false)}
            >
              <List size={19} />
            </button>
          </div>
        </div>
        {data && !data.items.length ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-5 py-16 text-center">
            <Compass className="mx-auto text-sky-600" size={36} />
            <p className="my-5 font-semibold">
              {data.failed
                ? "We couldn’t load the catalog."
                : search || category || status
                  ? "No destinations match these filters."
                  : "No destinations yet."}
            </p>
            {data.failed ? (
              <button className="catalog-btn" onClick={refresh}>
                Try again
              </button>
            ) : search || category || status ? (
              <button
                className="catalog-btn"
                onClick={() => setQuery(defaults)}
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div
            className={
              grid ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3"
            }
          >
            {!data
              ? Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className={
                      "rounded-2xl bg-slate-200 motion-safe:animate-pulse " +
                      (grid ? "h-80" : "h-36")
                    }
                  />
                ))
              : data.items.map((item) => (
                  <article
                    key={item._id}
                    className={
                      "group flex min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md " +
                      (grid ? "flex-col" : "flex-col sm:flex-row")
                    }
                  >
                    <div
                      className={
                        "relative overflow-hidden bg-slate-100 " +
                        (grid
                          ? "aspect-[2/1]"
                          : "h-32 sm:h-auto sm:w-48 sm:shrink-0")
                      }
                    >
                      <Photo src={item.images?.[0]} />
                      <span
                        className={
                          "absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm " +
                          (item.status === "sold-out"
                            ? "bg-amber-50 text-amber-900"
                            : item.status === "archived"
                              ? "bg-slate-100 text-slate-700"
                              : "bg-emerald-50 text-emerald-800")
                        }
                      >
                        {label(item.status ?? "available")}
                      </span>
                    </div>
                    <div
                      className={
                        "flex min-w-0 flex-1 flex-col justify-between gap-4 p-5 " +
                        (grid ? "" : "lg:flex-row lg:items-center")
                      }
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-3 text-xs font-bold">
                          <span className="uppercase tracking-wider text-sky-700">
                            {label(item.category)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Star
                              size={14}
                              className="fill-amber-400 text-amber-400"
                            />
                            {item.rating ?? "—"}
                          </span>
                        </div>
                        <h3 className="mt-2 text-xl font-bold tracking-tight">
                          <button
                            className="text-left wrap-anywhere hover:text-sky-700"
                            onClick={() => setAction({ kind: "details", item })}
                          >
                            {item.title}
                          </button>
                        </h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500 wrap-anywhere">
                          <MapPin size={15} className="shrink-0" />
                          {item.location}
                        </p>
                      </div>
                      <div
                        className={
                          "flex flex-wrap items-center justify-between gap-2 " +
                          (grid ? "border-t border-slate-100 pt-3" : "lg:gap-8")
                        }
                      >
                        <strong className="text-lg">{money(item.price)}</strong>
                        <div className="flex gap-1">
                          <Link
                            className="catalog-icon"
                            title="View public page"
                            aria-label={"View " + item.title}
                            href={"/destinations/" + item._id}
                          >
                            <ExternalLink size={16} />
                          </Link>
                          <button
                            className="catalog-icon"
                            title="Edit"
                            aria-label={"Edit " + item.title}
                            disabled={demo}
                            onClick={() => setAction({ kind: "edit", item })}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            className="catalog-icon remove"
                            title="Delete"
                            aria-label={"Delete " + item.title}
                            disabled={demo}
                            onClick={() => setAction({ kind: "delete", item })}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
          </div>
        )}
        {pages > 1 && (
          <nav
            aria-label="Catalog pages"
            className="mt-8 flex flex-wrap justify-center gap-1"
          >
            <button
              className="catalog-icon"
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => go(page - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
              n === 1 || n === pages || Math.abs(page - n) <= 1 ? (
                <button
                  key={n}
                  className="catalog-icon"
                  aria-current={page === n ? "page" : undefined}
                  onClick={() => go(n)}
                >
                  {n}
                </button>
              ) : Math.abs(page - n) === 2 ? (
                <span key={n} className="self-center">
                  …
                </span>
              ) : null,
            )}
            <button
              className="catalog-icon"
              aria-label="Next page"
              disabled={page === pages}
              onClick={() => go(page + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </nav>
        )}
        {action && (
          <Editor
            action={action}
            readOnly={demo}
            close={() => setAction(undefined)}
            saved={saved}
          />
        )}
      </div>
    </main>
  );
}

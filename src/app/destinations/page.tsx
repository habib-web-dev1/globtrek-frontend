"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Crown,
  Globe2,
  Landmark,
  Mountain,
  Search,
  SearchX,
  Wallet,
  X,
} from "lucide-react";
import DestinationCard, {
  type Destination,
} from "@/components/ui/DestinationCard";
import TripFiltersDialog, {
  emptyFilters,
} from "@/components/ui/TripFiltersDialog";
import api from "@/services/api";
import "./destinations.css";

const styles = [
  ["", "All trips", Globe2],
  ["adventure", "Adventure", Mountain],
  ["luxury", "Luxury", Crown],
  ["budget", "Budget", Wallet],
  ["cultural", "Cultural", Landmark],
] as const;
const orders = [
  ["", "Newest"],
  ["-rating", "Top rated"],
  ["price", "Price: low to high"],
  ["-price", "Price: high to low"],
];
const pageSize = 9;

function price(value: string | null) {
  return value &&
    /^\d+(\.\d{1,2})?$/.test(value) &&
    Number.isFinite(Number(value))
    ? value
    : "";
}

export default function DestinationsPage() {
  return (
    <Suspense
      fallback={<div className="pt-32 text-center">Loading trips…</div>}
    >
      <Explorer />
    </Suspense>
  );
}

function Explorer() {
  const query = useSearchParams();
  const searchTerm = query.get("searchTerm")?.trim() || "";
  const category =
    styles.find(([id]) => id === query.get("category"))?.[0] || "";
  const sort = orders.find(([id]) => id === query.get("sort"))?.[0] || "";
  const filters = {
    minPrice: price(query.get("minPrice")),
    maxPrice: price(query.get("maxPrice")),
    status: query.get("status") === "available" ? "available" : "",
  };
  const requested = Number(query.get("page"));
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const results = useRef<HTMLDivElement>(null);
  const [retry, setRetry] = useState(0);
  const params = { searchTerm, category, sort, ...filters };
  const active = Object.values({ ...params, sort: "" }).some(Boolean);

  useEffect(() => {
    const restore = () => {
      clearTimeout(timer.current);
      if (input.current)
        input.current.value =
          new URLSearchParams(location.search).get("searchTerm") || "";
    };
    window.addEventListener("popstate", restore);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  function update(
    changes: Partial<typeof params>,
    nextPage = 1,
    replace = false,
  ) {
    clearTimeout(timer.current);
    const next = {
      ...params,
      searchTerm: input.current?.value.trim() ?? searchTerm,
      ...changes,
    };
    if (input.current && changes.searchTerm !== undefined)
      input.current.value = changes.searchTerm;
    const url = new URLSearchParams();
    for (const [key, value] of Object.entries(next))
      if (value) url.set(key, value);
    if (nextPage > 1) url.set("page", String(nextPage));
    const target = "/destinations" + (url.size ? "?" + url : "");
    if (target === location.pathname + location.search) return;
    if (replace) window.history.replaceState(null, "", target);
    else window.history.pushState(null, "", target);
  }

  function reset() {
    update({ ...emptyFilters, searchTerm: "", category: "" });
  }

  const request = new URLSearchParams({
    page: String(page),
    limit: String(pageSize),
    sort: (sort || "-createdAt") + ",-_id",
  });
  for (const [key, value] of Object.entries(params))
    if (value && key !== "sort") request.set(key, value);
  const { minPrice, maxPrice, status } = filters;

  return (
    <div className="explorer min-h-screen bg-slate-50/80 pb-20 pt-24 sm:pt-28">
      <div className="mx-auto w-[92%] sm:w-[88%] max-w-7xl">
        <header className="relative isolate overflow-hidden rounded-3xl bg-slate-900 px-5 py-10 sm:p-12 lg:p-14 text-white">
          <Image
            src="/alps.jpg"
            alt=""
            fill
            priority
            sizes="(min-width:1455px) 1280px, 92vw"
            className="object-cover object-center -z-20"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/85 via-slate-950/45 to-slate-950/10" />
          <p className="text-xs uppercase font-bold tracking-[.2em] text-sky-200">
            Trip collection
          </p>
          <h1 className="mt-3 text-[clamp(2.3rem,5vw,4.6rem)] font-bold leading-[1.06] tracking-[-.045em]">
            Explore <em className="font-normal text-sky-200">destinations</em>
          </h1>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              update({});
            }}
            className="mt-7 bg-white rounded-full flex gap-2 sm:gap-3 pl-4 sm:pl-6 p-1.5 items-center max-w-xl text-slate-900"
          >
            <Search size={20} className="text-blue-600 shrink-0" />
            <input
              type="search"
              ref={input}
              defaultValue={searchTerm}
              aria-label="Search destinations"
              placeholder="Place or keyword"
              className="min-w-0 flex-1 py-2 placeholder:text-slate-500"
              onChange={() => {
                clearTimeout(timer.current);
                timer.current = setTimeout(() => update({}, 1, true), 350);
              }}
            />
            <button
              aria-label="Search"
              className="bg-blue-600 text-white font-bold rounded-full p-3 sm:px-7 sm:py-3.5 hover:bg-blue-700"
            >
              <span className="hidden sm:inline">Search</span>
              <ChevronRight className="sm:hidden" size={20} />
            </button>
          </form>
        </header>

        <div className="trip-tools mt-6 sm:mt-8 flex flex-wrap justify-between gap-3 items-center border-b border-slate-200 pb-6">
          <div
            role="group"
            aria-label="Travel style"
            className="flex flex-wrap gap-2"
          >
            {styles.map(([id, label, Icon]) => (
              <button
                key={id}
                className="trip-pill"
                aria-pressed={id === category}
                onClick={() => update({ category: id === category ? "" : id })}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
          <TripFiltersDialog filters={filters} apply={update} />
        </div>
        <div ref={results} className="scroll-mt-24">
          {active && (
            <div className="flex flex-wrap gap-2 items-center pt-5">
              {searchTerm && (
                <button
                  className="chip"
                  onClick={() => update({ searchTerm: "" })}
                >
                  <span className="truncate max-w-[45vw]">{searchTerm}</span>
                  <X size={15} />
                </button>
              )}
              {(minPrice || maxPrice) && (
                <button
                  className="chip"
                  onClick={() => update({ minPrice: "", maxPrice: "" })}
                >
                  {minPrice ? "$" + minPrice : "$0"}
                  {maxPrice ? " – $" + maxPrice : "+"}
                  <X size={15} />
                </button>
              )}
              {status && (
                <button className="chip" onClick={() => update({ status: "" })}>
                  Available only
                  <X size={15} />
                </button>
              )}
              <button
                className="text-sm font-semibold text-blue-700 underline underline-offset-4 p-2"
                onClick={reset}
              >
                Clear all
              </button>
            </div>
          )}
          <Trips
            key={request.toString() + ":" + retry}
            request={request.toString()}
            page={page}
            retry={() => setRetry((n) => n + 1)}
            reset={reset}
            go={(n) => {
              update({}, n);
              results.current?.scrollIntoView({ block: "start" });
            }}
          >
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ArrowDownUp size={16} className="text-blue-600" />
              <select
                aria-label="Sort destinations"
                className="cursor-pointer py-2 max-w-full"
                value={sort}
                onChange={(event) => update({ sort: event.target.value })}
              >
                {orders.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </Trips>
        </div>
      </div>
    </div>
  );
}

function Trips({
  request,
  page,
  go,
  retry,
  reset,
  children,
}: {
  request: string;
  page: number;
  go: (n: number) => void;
  retry: () => void;
  reset: () => void;
  children: React.ReactNode;
}) {
  const [result, setResult] = useState<
    { items: Destination[]; total: number } | "error" | null
  >(null);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/items?" + request, { signal: controller.signal, timeout: 18000 })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw new Error("Invalid catalog");
        setResult({
          items: data.data,
          total: data.meta?.total ?? data.data.length,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult("error");
      });
    return () => controller.abort();
  }, [request]);
  const total = result && result !== "error" ? result.total : 0;
  const pages = Math.ceil(total / pageSize);
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter(
    (n) => n >= 1 && n <= pages,
  );
  return (
    <>
      <div className="flex flex-wrap justify-between gap-2 items-center py-6">
        <h2
          aria-live="polite"
          className="font-bold text-xl sm:text-2xl tracking-tight"
        >
          {!result
            ? "Finding trips…"
            : result === "error"
              ? "Destinations"
              : total + " " + (total === 1 ? "destination" : "destinations")}
        </h2>
        {children}
      </div>
      {result === "error" ? (
        <div className="trip-message" role="alert">
          We couldn’t load trips right now.
          <button className="trip-pill" onClick={retry}>
            Try again
          </button>
        </div>
      ) : result && !result.items.length ? (
        <div className="trip-message">
          <SearchX size={42} className="text-blue-600" />
          <h3 className="font-bold text-xl">
            {pages ? "This page is no longer available" : "No matching trips"}
          </h3>
          {pages ? (
            <button className="trip-pill" onClick={() => go(1)}>
              First page
            </button>
          ) : (
            <>
              <p>Try a different place or widen your budget.</p>
              <button className="trip-pill" onClick={reset}>
                Show all trips
              </button>
            </>
          )}
        </div>
      ) : (
        <div
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 xl:gap-7"
          aria-busy={!result}
        >
          {result
            ? result.items.map((item) => (
                <DestinationCard key={item._id} item={item} />
              ))
            : Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-slate-200 motion-safe:animate-pulse h-80"
                />
              ))}
        </div>
      )}
      {pages > 1 && page <= pages && (
        <nav aria-label="Destination pages" className="trip-pages">
          <button
            disabled={page === 1}
            aria-label="Previous page"
            onClick={() => go(page - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {numbers.map((n, i) => (
            <span key={n} className="flex items-center gap-1">
              {n - numbers[i - 1] > 1 && "…"}
              <button
                aria-current={page === n ? "page" : undefined}
                onClick={() => go(n)}
              >
                {n}
              </button>
            </span>
          ))}
          <button
            disabled={page === pages}
            aria-label="Next page"
            onClick={() => go(page + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </nav>
      )}
    </>
  );
}

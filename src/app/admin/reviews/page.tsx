"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  Loader2,
  Search,
  Star,
  MessageSquareText,
  Trash2,
  X,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import api from "@/services/api";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import { Photo } from "../items/Editor";
import "../items/catalog.css";
import {
  loadReviews,
  selectReviews,
  initial,
  removeReview,
  type Review,
} from "./reviews";

const size = 12;
const field =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:outline-sky-600";
const author = (r: Review) => r.userId?.name || "Anonymous";
const title = (r: Review) => r.itemId?.title || "Destination unavailable";
const date = (r: Review) =>
  new Date(r.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-bold">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={15}
          aria-hidden
          className={
            i <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-slate-200 text-slate-200"
          }
        />
      ))}
      <span className="ml-1">{rating}/5</span>
    </span>
  );
}
export default function Page() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <Reviews />
    </ProtectedRoute>
  );
}
function Reviews() {
  const demo = useAuthStore((s) => s.isDemoAdmin);
  const [rows, setRows] = useState<Review[]>([]);
  const [missing, setMissing] = useState(0);
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [selected, select] = useState<Review>();
  useEffect(() => {
    const ctrl = new AbortController();
    loadReviews(api, ctrl.signal, (n, total) => {
      if (!ctrl.signal.aborted)
        setProgress(n + " of " + total + " destinations");
    })
      .then((result) => {
        if (ctrl.signal.aborted) return;
        setRows(result.rows);
        setMissing(result.missing);
        setFilters((f) =>
          f.destination &&
          !result.rows.some((r) => r.itemId?._id === f.destination)
            ? { ...f, destination: "" }
            : f,
        );
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [revision]);
  function refresh() {
    setProgress("");
    setBusy(true);
    setNotice("");
    setFailed(false);
    setRevision((v) => v + 1);
  }
  function change(values: Partial<typeof initial>) {
    setFilters({ ...filters, ...values });
    setPage(1);
  }
  const { search, sort, score, destination } = filters;
  const results = selectReviews(rows, filters);
  const destinations = new Map<string, string>();
  for (const r of rows)
    if (r.itemId?._id) destinations.set(r.itemId._id, title(r));
  const average = rows.length
    ? (rows.reduce((sum, r) => sum + r.rating, 0) / rows.length).toFixed(1)
    : "—";
  const pages = Math.max(1, Math.ceil(results.length / size));
  const current = Math.min(page, pages);
  const offset = (current - 1) * size;
  function move(n: number) {
    setPage(n);
    document.getElementById("reviews")?.scrollIntoView();
  }
  function removed() {
    const rest = rows.filter((r) => r._id !== selected?._id);
    setRows(rest);
    if (destination && !rest.some((r) => r.itemId?._id === destination))
      change({ destination: "" });
    setNotice("Review deleted.");
    select(undefined);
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
            src="/bali.jpg"
            fill
            priority
            alt=""
            className="-z-20 object-cover object-center"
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
              Traveler{" "}
              <em className="font-serif font-normal text-sky-200">reviews</em>
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              {demo
                ? "Read-only preview · Explore ratings and feedback."
                : "Monitor ratings and moderate destination reviews."}
            </p>
          </div>
          <button className="catalog-btn" disabled={busy} onClick={refresh}>
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>
        {busy ? (
          <div
            role="status"
            className="flex flex-wrap justify-center gap-3 py-20"
          >
            <Loader2 className="animate-spin text-sky-600" />
            Loading reviews… {progress}
          </div>
        ) : failed ? (
          <div
            role="alert"
            className="my-8 rounded-2xl bg-white p-10 text-center"
          >
            <p className="mb-4">Couldn’t load reviews.</p>
            <button className="catalog-btn" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : (
          <>
            {missing > 0 && (
              <div
                role="alert"
                className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-100 p-4 text-sm text-amber-900"
              >
                Partial results. Reviews unavailable for {missing} destination
                {missing === 1 ? "" : "s"}.
                <button className="catalog-btn" onClick={refresh}>
                  Retry
                </button>
              </div>
            )}
            <section
              aria-label="Rating overview"
              className="my-6 grid items-center gap-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-[1fr_1.5fr] md:px-10"
            >
              <div className="text-center md:text-left">
                <h2 className="text-xs font-bold uppercase tracking-widest text-sky-700">
                  Average rating
                </h2>
                <div className="my-3 flex items-center justify-center gap-3 md:justify-start">
                  <strong className="text-5xl tracking-tight">{average}</strong>
                  <Star className="fill-amber-400 text-amber-400" size={32} />
                </div>
                <p className="text-sm text-slate-500">
                  {rows.length} review{rows.length === 1 ? "" : "s"} ·{" "}
                  {destinations.size} destination
                  {destinations.size === 1 ? "" : "s"}
                </p>
              </div>
              <div>
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = rows.filter(
                    (r) => Math.round(r.rating) === n,
                  ).length;
                  return (
                    <button
                      key={n}
                      aria-label={n + " star reviews (" + count + ")"}
                      aria-pressed={score === n}
                      onClick={() => change({ score: score === n ? 0 : n })}
                      className={
                        "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold hover:bg-sky-50 " +
                        (score === n
                          ? "bg-sky-50 text-sky-800 ring-1 ring-sky-300"
                          : "")
                      }
                    >
                      {n}
                      <Star
                        size={14}
                        className="fill-amber-400 text-amber-400"
                      />
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <span
                          className="block h-full rounded-full bg-sky-600"
                          style={{
                            width: (100 * count) / (rows.length || 1) + "%",
                          }}
                        />
                      </span>
                      <span className="min-w-6 text-right">{count}</span>
                    </button>
                  );
                })}
              </div>
            </section>
            {notice && (
              <div
                role="status"
                className="mb-4 flex justify-between gap-2 rounded-xl bg-emerald-100 p-4 text-sm text-emerald-900"
              >
                {notice}
                <button onClick={() => setNotice("")}>Dismiss</button>
              </div>
            )}
            <section id="reviews" className="scroll-mt-32">
              <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-[2fr_1.3fr_1fr]">
                <label className="relative min-w-0 sm:col-span-2 lg:col-span-1">
                  <Search
                    className="absolute top-3 left-3 text-slate-400"
                    size={18}
                  />
                  <input
                    aria-label="Search reviews"
                    type="search"
                    placeholder="Search feedback or traveler"
                    value={search}
                    onChange={(e) => change({ search: e.target.value })}
                    className={field + " pl-10!"}
                  />
                </label>
                <select
                  aria-label="Destination"
                  className={field}
                  value={destination}
                  onChange={(e) => change({ destination: e.target.value })}
                >
                  <option value="">All destinations</option>
                  {Array.from(destinations)
                    .sort((a, b) => a[1].localeCompare(b[1]))
                    .map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                </select>
                <select
                  className={field}
                  aria-label="Sort reviews"
                  value={sort}
                  onChange={(e) => change({ sort: e.target.value })}
                >
                  <option value="new">Newest first</option>
                  <option value="old">Oldest first</option>
                  <option value="low">Lowest rating</option>
                  <option value="high">Highest rating</option>
                </select>
              </div>
              <div className="my-5 flex flex-wrap items-center justify-between gap-2">
                <h2 aria-live="polite" className="font-bold">
                  {results.length} {score ? score + "-star " : ""}review
                  {results.length === 1 ? "" : "s"}
                </h2>
                {(search || score || destination || sort !== "new") && (
                  <button
                    className="text-sm font-semibold text-sky-700 hover:underline"
                    onClick={() => change(initial)}
                  >
                    Reset filters
                  </button>
                )}
              </div>
              {!results.length && (
                <div className="rounded-3xl border border-slate-200 bg-white px-4 py-14 text-center text-slate-500">
                  <MessageSquareText
                    className="mx-auto mb-3 text-sky-700"
                    size={32}
                  />
                  {rows.length
                    ? "No reviews match these filters."
                    : missing
                      ? "No reviews in the available results."
                      : "No reviews yet."}
                </div>
              )}
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {results.slice(offset, offset + size).map((r) => (
                  <button
                    key={r._id}
                    onClick={() => select(r)}
                    className="flex min-w-0 cursor-pointer flex-col items-start gap-4 rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-sky-300 hover:shadow-md"
                  >
                    <span className="flex w-full items-center gap-3">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                        <Photo src={r.itemId?.images?.[0]} />
                      </span>
                      <span className="min-w-0">
                        <strong className="block wrap-anywhere">
                          {title(r)}
                        </strong>
                        <span className="text-xs text-slate-500">
                          {date(r)}
                        </span>
                      </span>
                    </span>
                    <Stars rating={r.rating} />
                    <span className="line-clamp-4 text-sm leading-relaxed text-slate-700 wrap-anywhere">
                      {r.comment}
                    </span>
                    <span className="mt-auto flex w-full items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm font-semibold">
                      <span className="truncate">{author(r)}</span>
                      <span className="flex shrink-0 items-center text-sky-700">
                        Details
                        <ChevronRight size={16} />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              {pages > 1 && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
                  <button
                    className="catalog-btn"
                    disabled={current === 1}
                    onClick={() => move(current - 1)}
                  >
                    Previous
                  </button>
                  Page {current} of {pages}
                  <button
                    className="catalog-btn"
                    disabled={current === pages}
                    onClick={() => move(current + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          </>
        )}
        {selected && (
          <Details
            r={selected}
            demo={demo}
            close={() => select(undefined)}
            removed={removed}
          />
        )}
      </div>
    </main>
  );
}
function Details({
  r,
  demo,
  close,
  removed,
}: {
  r: Review;
  demo: boolean;
  close: () => void;
  removed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  function dismiss() {
    if (busy) return;
    setError(false);
    if (confirm) setConfirm(false);
    else close();
  }
  async function remove() {
    if (!confirm || busy || demo) return;
    setBusy(true);
    setError(false);
    try {
      await removeReview(api, r, demo);
      removed();
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="review-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      className="catalog-editor m-auto max-h-[92dvh] w-[min(94%,560px)] rounded-3xl text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h2 id="review-title" className="text-xl font-bold wrap-anywhere">
            {title(r)}
          </h2>
          <button
            className="catalog-icon shrink-0"
            disabled={busy}
            aria-label="Close review"
            onClick={dismiss}
          >
            <X size={17} />
          </button>
        </div>
        <div>
          <Stars rating={r.rating} />
          <p className="mt-2 text-sm text-slate-500 wrap-anywhere">
            {author(r)} · {date(r)}
          </p>
        </div>
        <blockquote className="rounded-2xl bg-slate-50 p-4 leading-relaxed whitespace-pre-wrap wrap-anywhere">
          {r.comment}
        </blockquote>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            Couldn’t verify deletion. Refresh reviews to check the latest
            status.
          </p>
        )}
        {confirm ? (
          <>
            <p role="alert" className="text-sm font-semibold text-rose-800">
              Permanently delete this review? This cannot be undone.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button className="catalog-btn" disabled={busy} onClick={dismiss}>
                Go back
              </button>
              <button
                className="catalog-btn danger"
                disabled={busy}
                onClick={remove}
              >
                {busy ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {r.itemId?._id && !r.itemId.isDeleted && (
              <Link
                className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700"
                href={"/destinations/" + r.itemId._id}
              >
                View destination
                <ExternalLink size={16} />
              </Link>
            )}
            {demo ? (
              <p className="text-sm text-slate-500">Demo admin · Read only</p>
            ) : (
              <button className="catalog-btn" onClick={() => setConfirm(true)}>
                <Trash2 size={16} className="text-rose-600" />
                Delete review
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}

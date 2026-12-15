"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  Clock,
  CreditCard,
  CheckCircle2,
  XCircle,
  Search,
  ChevronRight,
  Trash2,
  X,
  Users,
  MapPin,
  Loader2,
} from "lucide-react";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import api from "@/services/api";
import { Photo } from "../items/Editor";
import { money, label } from "../items/catalog";
import "../items/catalog.css";
import {
  statuses,
  selectBookings,
  total,
  applyChange,
  type Booking,
  type Operation,
} from "./management";

const styles = {
  pending: ["bg-amber-50 text-amber-800", Clock, "Awaiting payment"],
  paid: ["bg-sky-50 text-sky-800", CreditCard, "Ready to confirm"],
  confirmed: [
    "bg-emerald-50 text-emerald-800",
    CheckCircle2,
    "Payment received",
  ],
  cancelled: ["bg-rose-50 text-rose-800", XCircle, "Refund status unknown"],
} as const;
const date = (b: Booking) =>
  new Date(b.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const size = 10;
export default function Page() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <Suspense
        fallback={<p className="py-40 text-center">Loading bookings…</p>}
      >
        <Bookings />
      </Suspense>
    </ProtectedRoute>
  );
}

function Bookings() {
  const demo = useAuthStore((s) => s.isDemoAdmin);
  const status = useSearchParams().get("status");
  const filter = statuses.find((s) => s === status) ?? "all";
  const [rows, setRows] = useState<Booking[]>([]);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [selected, select] = useState<Booking>();
  useEffect(() => {
    const ctrl = new AbortController();
    api
      .get("/bookings", { signal: ctrl.signal })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw Error();
        if (!ctrl.signal.aborted) setRows(data.data);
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
    setFailed(false);
    setBusy(true);
    setRevision((v) => v + 1);
    setNotice("");
  }
  function choose(value: string) {
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("status");
    else url.searchParams.set("status", value);
    window.history.replaceState(null, "", url.pathname + url.search);
    setPage(1);
  }
  const matches = selectBookings(rows, filter, search, sort);
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = Math.min(page, pages);
  const offset = (current - 1) * size;
  function move(n: number) {
    setPage(n);
    document.getElementById("booking-list")?.scrollIntoView();
  }
  function saved(b: Booking, op: Operation) {
    setRows((old) =>
      op === "delete"
        ? old.filter((r) => r._id !== b._id)
        : old.map((r) => (r._id === b._id ? { ...r, status: op } : r)),
    );
    setNotice(
      "Booking #" +
        b._id.slice(-8) +
        " " +
        (op === "delete" ? "deleted" : op) +
        ".",
    );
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
            src="/alps.jpg"
            fill
            priority
            alt=""
            className="-z-20 object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/95 via-slate-950/70 to-slate-950/35" />
          <div>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-200 hover:underline"
            >
              <ArrowLeft size={15} /> Admin dashboard
            </Link>
            <h1 className="mt-5 text-[clamp(2rem,4.6vw,4rem)] font-bold leading-tight tracking-tight">
              Bookings{" "}
              <em className="font-serif font-normal text-sky-200">
                & payments
              </em>
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              {demo
                ? "Read-only preview · Review bookings and payment status."
                : "Review payments, confirm trips and manage reservations."}
            </p>
          </div>
          <button className="catalog-btn" disabled={busy} onClick={refresh}>
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>
        {busy ? (
          <div role="status" className="flex justify-center gap-3 py-20">
            <Loader2 className="animate-spin text-sky-600" />
            Loading bookings…
          </div>
        ) : failed ? (
          <div
            role="alert"
            className="my-8 rounded-2xl bg-white p-10 text-center"
          >
            <p className="mb-4">Bookings couldn’t be loaded.</p>
            <button className="catalog-btn" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <section
              aria-label="Filter by booking status"
              className="my-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5"
            >
              {statuses.map((s) => {
                const [color, Icon, hint] = styles[s];
                const group = rows.filter((b) => b.status === s);
                return (
                  <button
                    key={s}
                    aria-pressed={filter === s}
                    onClick={() => choose(filter === s ? "all" : s)}
                    className={
                      "cursor-pointer rounded-2xl border bg-white p-3 text-left shadow-xs transition hover:border-sky-400 sm:p-5 " +
                      (filter === s
                        ? "border-sky-600 ring-2 ring-sky-100"
                        : "border-slate-200")
                    }
                  >
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span className={"rounded-xl p-2 " + color}>
                        <Icon size={17} />
                      </span>
                      {label(s)}
                    </span>
                    <span className="my-3 flex flex-wrap items-baseline justify-between gap-1">
                      <strong className="text-3xl tracking-tight">
                        {group.length}
                      </strong>
                      <span className="text-sm font-semibold text-slate-600 wrap-anywhere">
                        {money(total(group))}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">{hint}</span>
                  </button>
                );
              })}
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
            <section
              id="booking-list"
              className="scroll-mt-32 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">
                    {label(filter)} bookings
                  </h2>
                  <p aria-live="polite" className="mt-1 text-sm text-slate-500">
                    {matches.length}{" "}
                    {matches.length === 1 ? "result" : "results"} ·{" "}
                    {money(total(matches))} booking value
                  </p>
                </div>
                <div className="flex w-full flex-wrap gap-2 lg:w-auto">
                  <label className="relative min-w-0 flex-[1_1_17rem]">
                    <Search
                      className="absolute left-3 top-3 text-slate-400"
                      size={18}
                    />
                    <input
                      type="search"
                      aria-label="Search bookings"
                      placeholder="Traveler, trip or ID"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-2 pl-10 text-sm"
                    />
                  </label>
                  <select
                    aria-label="Sort bookings"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm"
                  >
                    <option value="new">Newest first</option>
                    <option value="old">Oldest first</option>
                    <option value="high">Highest amount</option>
                    <option value="low">Lowest amount</option>
                  </select>
                  {(filter !== "all" || search) && (
                    <button
                      className="catalog-btn"
                      onClick={() => {
                        choose("all");
                        setSearch("");
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
              {!matches.length && (
                <p className="border-t border-slate-100 px-4 py-14 text-center text-slate-500">
                  {rows.length
                    ? "No bookings match these filters."
                    : "No bookings yet."}
                </p>
              )}
              {matches.slice(offset, offset + size).map((b) => {
                const [color, Icon, hint] = styles[b.status];
                return (
                  <button
                    key={b._id}
                    onClick={() => select(b)}
                    className="grid w-full cursor-pointer items-center gap-4 border-t border-slate-100 p-5 text-left transition hover:bg-sky-50/50 focus-visible:outline-offset-[-3px] sm:grid-cols-2 sm:p-6 lg:grid-cols-[1.4fr_1fr_9rem_8rem]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                        <Photo src={b.itemId?.images?.[0]} />
                      </span>
                      <span className="min-w-0">
                        <strong className="block wrap-anywhere">
                          {b.itemId?.title || "Destination unavailable"}
                        </strong>
                        <span className="text-xs text-slate-500">
                          #{b._id.slice(-8)} · {date(b)}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 text-sm wrap-anywhere">
                      <span className="block font-semibold">
                        {b.userId?.name || "Traveler unavailable"}
                      </span>
                      <span className="text-slate-500">{b.userId?.email}</span>
                    </span>
                    <span>
                      <span
                        className={
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold " +
                          color
                        }
                      >
                        <Icon size={14} />
                        {label(b.status)}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {hint}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2 sm:justify-end">
                      <span className="sm:text-right">
                        <strong className="block wrap-anywhere">
                          {money(b.totalPrice)}
                        </strong>
                        <span className="text-xs text-slate-500">
                          {b.quantity} traveler{b.quantity === 1 ? "" : "s"}
                        </span>
                      </span>
                      <ChevronRight
                        size={18}
                        className="shrink-0 text-sky-700"
                      />
                    </span>
                  </button>
                );
              })}
              {pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4 text-sm">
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
            b={selected}
            demo={demo}
            close={() => select(undefined)}
            saved={(op) => saved(selected, op)}
          />
        )}
      </div>
    </main>
  );
}
function Details({
  b,
  demo,
  close,
  saved,
}: {
  b: Booking;
  demo: boolean;
  close: () => void;
  saved: (op: Operation) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [op, setOp] = useState<Operation>();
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
    if (op) setOp(undefined);
    else close();
  }
  async function submit() {
    if (!op || busy || demo) return;
    setBusy(true);
    setError(false);
    try {
      await applyChange(api, b, op, demo);
      saved(op);
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  const [color, Icon, hint] = styles[b.status];
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      aria-labelledby="booking-title"
      className="catalog-editor m-auto max-h-[92dvh] w-[min(94%,540px)] rounded-3xl text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative h-40 bg-slate-900">
        <Photo src={b.itemId?.images?.[0]} />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/95 to-transparent" />
        <button
          className="catalog-icon absolute top-3 right-3"
          disabled={busy}
          aria-label="Close"
          onClick={dismiss}
        >
          <X size={17} />
        </button>
        <h2
          id="booking-title"
          className="absolute inset-x-5 bottom-4 text-xl font-bold text-white wrap-anywhere"
        >
          {b.itemId?.title || "Booking details"}
        </h2>
      </div>
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex flex-wrap gap-3 text-sm text-slate-600">
          <span className="flex items-center gap-1">
            <MapPin size={16} />
            {b.itemId?.location || "Location unavailable"}
          </span>
          <span className="flex items-center gap-1">
            <Users size={16} />
            {b.quantity} traveler{b.quantity === 1 ? "" : "s"}
          </span>
        </div>
        <div className="wrap-anywhere">
          <strong>{b.userId?.name || "Traveler unavailable"}</strong>
          <p className="text-sm text-slate-500">{b.userId?.email}</p>
          <p className="mt-2 text-xs text-slate-500">
            Booked {date(b)} · #{b._id}
          </p>
        </div>
        <div
          className={
            "flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 " +
            color
          }
        >
          <div>
            <strong className="flex items-center gap-2">
              <Icon size={18} />
              {label(b.status)}
            </strong>
            <p className="text-sm">{hint}</p>
          </div>
          <div>
            <p className="text-xs">Booking total</p>
            <strong className="text-xl">{money(b.totalPrice)}</strong>
          </div>
        </div>
        {b.status !== "cancelled" && (
          <ol className="flex gap-2 text-xs">
            {["Booked", "Paid", "Confirmed"].map((s, i) => (
              <li
                key={s}
                className={
                  "flex-1 border-t-4 pt-2 " +
                  (i <= statuses.indexOf(b.status)
                    ? "border-sky-600 font-bold text-sky-800"
                    : "border-slate-200 text-slate-500")
                }
              >
                {s}
              </li>
            ))}
          </ol>
        )}
        {demo ? (
          <p className="text-sm text-slate-500">Demo admin · Read only</p>
        ) : op ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm">
              {op === "confirmed"
                ? "Confirm this paid reservation?"
                : op === "delete"
                  ? "Permanently delete this booking record? This cannot be undone and won’t issue a refund."
                  : "Cancel this confirmed trip? This won’t issue a refund."}
            </p>
            {error && (
              <p role="alert" className="text-sm text-rose-700">
                Couldn’t verify the change. Close and refresh bookings to check
                the latest status.
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button className="catalog-btn" disabled={busy} onClick={dismiss}>
                Go back
              </button>
              <button
                className={
                  "catalog-btn " + (op === "confirmed" ? "primary" : "danger")
                }
                disabled={busy || error}
                onClick={submit}
              >
                {busy
                  ? "Saving…"
                  : op === "confirmed"
                    ? "Confirm booking"
                    : op === "delete"
                      ? "Delete permanently"
                      : "Cancel booking"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-between gap-2">
            <button className="catalog-btn" onClick={() => setOp("delete")}>
              <Trash2 size={16} className="text-rose-600" />
              Delete
            </button>
            {b.status === "paid" && (
              <button
                className="catalog-btn primary"
                onClick={() => setOp("confirmed")}
              >
                Confirm trip
              </button>
            )}
            {b.status === "confirmed" && (
              <button
                className="catalog-btn danger"
                onClick={() => setOp("cancelled")}
              >
                Cancel trip
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}

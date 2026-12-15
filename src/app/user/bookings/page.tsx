"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Compass,
  CreditCard,
  MapPin,
  MapPinned,
  Printer,
  RefreshCw,
  Search,
  Ticket,
  UsersRound,
  X,
} from "lucide-react";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import PaymentModal from "@/components/ui/PaymentModal";
import api from "@/services/api";
import { booked, money, states, title, travelers, type Booking } from "./model";
import "./bookings.css";

function Badge({ booking }: { booking: Booking }) {
  const state = states[booking.status];
  return (
    <span
      className={`inline-flex items-center gap-2 w-fit rounded-full px-3 py-1.5 text-xs font-bold ${state.color}`}
    >
      <span className="size-1.5 bg-current rounded-full" />
      {state.label}
    </span>
  );
}

function TripPhoto({ booking }: { booking: Booking }) {
  const [failed, setFailed] = useState(false);
  const src = booking.itemId?.images?.[0];
  return (
    <div className="relative min-h-44 sm:min-h-52 grid place-items-center overflow-hidden bg-sky-50 text-blue-500">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="absolute inset-0 size-full object-cover"
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <MapPinned size={38} />
      )}
      <div className="absolute top-4 left-4">
        <Badge booking={booking} />
      </div>
    </div>
  );
}

function TicketModal({
  booking: b,
  close,
  pay,
}: {
  booking: Booking;
  close: () => void;
  pay: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      className="trip-ticket m-auto w-[min(93%,510px)] max-h-[92dvh] rounded-3xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm text-slate-900"
      ref={dialog}
      onCancel={close}
      aria-labelledby="ticket-title"
    >
      <header className="bg-slate-900 p-6 sm:p-8 text-white">
        <div className="flex items-center justify-between gap-2 mb-5">
          <span className="flex items-center gap-2 text-sm font-bold text-sky-200">
            <Ticket size={20} />
            GlobeTrek AI · Booking ticket
          </span>
          <button
            className="p-2 bg-white/15 rounded-full"
            aria-label="Close ticket"
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        <h2
          id="ticket-title"
          className="text-2xl font-bold tracking-tight wrap-anywhere"
        >
          {title(b)}
        </h2>
        <p className="mt-2 text-slate-200">{b.itemId?.location}</p>
      </header>
      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <Badge booking={b} />
          <span className="text-xs font-semibold text-slate-500">
            Booked {booked(b)}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-5 mt-6 text-sm">
          <div className="col-span-2">
            <dt>Booking ID</dt>
            <dd className="font-mono wrap-anywhere">{b._id}</dd>
          </div>
          <div>
            <dt>Travelers</dt>
            <dd>{b.quantity}</dd>
          </div>
          <div>
            <dt>Travel style</dt>
            <dd className="capitalize">{b.itemId?.category || "—"}</dd>
          </div>
        </dl>
        <div className="mt-6 border-t-2 border-dashed border-slate-200 py-5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">
            {b.status === "pending" ? "Amount due" : "Booking total"}
          </span>
          <strong className="text-2xl">{money(b.totalPrice)} USD</strong>
        </div>
        <p className={`p-4 rounded-2xl text-sm ${states[b.status].color}`}>
          {states[b.status].note}
        </p>
        <div className="mt-5 flex gap-2 flex-wrap print:hidden">
          <button
            className="booking-btn secondary flex-1"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            Print ticket
          </button>
          {b.status === "pending" && (
            <button className="booking-btn flex-1" onClick={pay}>
              Pay now
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

const filters = ["all", "pending", "paid", "confirmed", "cancelled"] as const;
type Modal = { kind: "ticket" | "payment"; booking: Booking };
function BookingList() {
  const params = useSearchParams();
  const filter =
    filters.find((value) => value === params.get("status")) || "all";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [modal, setModal] = useState<Modal | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/bookings/my-bookings", {
        timeout: 20000,
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw new Error();
        if (controller.signal.aborted) return;
        setBookings(data.data);
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("error");
      });
    return () => controller.abort();
  }, [revision]);

  function reload() {
    setState("loading");
    setRevision((n) => n + 1);
  }
  function setFilter(value: string) {
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("status");
    else url.searchParams.set("status", value);
    window.history.replaceState(null, "", url.pathname + url.search);
  }
  function clear() {
    setQuery("");
    setFilter("all");
  }
  function paymentDone() {
    setModal(null);
    clear();
    setNotice("Payment verified. Your booking status has been updated.");
    reload();
  }
  const term = query.trim().toLowerCase();
  const searched = bookings.filter((b) =>
    [title(b), b.itemId?.location, b._id].some((field) =>
      field?.toLowerCase().includes(term),
    ),
  );
  const rows = searched
    .filter((b) => filter === "all" || b.status === filter)
    .sort((a, b) => {
      const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      return sort === "amount"
        ? b.totalPrice - a.totalPrice
        : sort === "oldest"
          ? -diff
          : diff;
    });
  const pending = bookings.filter((b) => b.status === "pending");
  const due = pending.reduce((sum, b) => sum + b.totalPrice, 0);
  const ready = state === "ready";

  return (
    <div className="booking-page min-h-screen pt-24 sm:pt-28 pb-20 bg-slate-50">
      <div className="w-[92%] sm:w-[88%] max-w-6xl mx-auto">
        <header className="relative isolate overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12 bg-slate-900 text-white flex flex-wrap gap-6 items-center justify-between">
          <Image
            src="/alps.jpg"
            alt=""
            fill
            priority
            sizes="(min-width:1300px) 1152px, 92vw"
            className="object-cover -z-20"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/90 via-slate-950/55 to-slate-950/20" />
          <div>
            <Link
              href="/user/dashboard"
              className="inline-flex gap-2 items-center text-sky-200 uppercase text-xs font-extrabold tracking-[.15em] hover:underline"
            >
              My dashboard <ArrowUpRight size={16} />
            </Link>
            <h1 className="mt-3 text-[clamp(2.35rem,5vw,4.35rem)] leading-tight tracking-[-.05em] font-bold">
              My <em className="font-normal text-sky-200">bookings</em>
            </h1>
            <p className="text-sm sm:text-base mt-2">
              Track your trips, manage payments and find your tickets.
            </p>
          </div>
          {ready && pending.length > 0 && (
            <button
              className="text-left bg-slate-950/40 border border-white/35 backdrop-blur-md rounded-2xl p-5 hover:bg-slate-950/60 w-full sm:w-auto"
              onClick={() => {
                setQuery("");
                setFilter("pending");
              }}
            >
              <span className="flex items-center justify-between gap-6 font-semibold text-sm">
                Payment due <ArrowUpRight size={18} />
              </span>
              <strong className="block text-3xl tracking-tight mt-1">
                {money(due)}
              </strong>
              <span className="text-sm">
                {pending.length} pending{" "}
                {pending.length === 1 ? "booking" : "bookings"}
              </span>
            </button>
          )}
        </header>
        {notice && (
          <p
            role="status"
            className="mt-5 rounded-xl p-4 bg-emerald-50 text-emerald-800 font-semibold"
          >
            {notice}
          </p>
        )}
        <div className="my-6 sm:my-8 space-y-5">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <label className="flex items-center gap-3 rounded-2xl bg-white border border-slate-200 pl-4 pr-3 w-full sm:max-w-sm focus-within:border-blue-500">
              <Search size={19} className="text-blue-600 shrink-0" />
              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Trip, location or booking ID"
                className="flex-1 min-w-0 py-3 outline-none"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="flex gap-3 items-center flex-wrap">
              <select
                aria-label="Sort bookings"
                className="bg-white border border-slate-200 rounded-xl py-3 px-3 text-sm font-semibold"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="amount">Highest total</option>
              </select>
              <button
                onClick={() => {
                  setNotice("");
                  reload();
                }}
                disabled={state === "loading"}
                className="text-sm font-bold text-blue-700 inline-flex gap-2 items-center p-2"
              >
                <RefreshCw
                  size={16}
                  className={
                    state === "loading" ? "motion-safe:animate-spin" : ""
                  }
                />
                Refresh
              </button>
            </div>
          </div>
          <div
            role="group"
            aria-label="Booking status"
            className="flex flex-wrap gap-2"
          >
            {filters.map((key) => (
              <button
                key={key}
                aria-pressed={key === filter}
                className="booking-filter"
                onClick={() => setFilter(key)}
              >
                {key === "all" ? "All trips" : states[key].label}
                {ready && (
                  <span>
                    {key === "all"
                      ? searched.length
                      : searched.filter((b) => b.status === key).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        {state === "loading" ? (
          <div role="status" className="space-y-5">
            <span className="sr-only">Loading bookings</span>
            {[1, 2].map((i) => (
              <div
                key={i}
                className="rounded-3xl h-56 bg-slate-200 motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : state === "error" ? (
          <div role="alert" className="booking-empty">
            We couldn’t load your bookings.
            <button className="booking-btn" onClick={reload}>
              Try again
            </button>
          </div>
        ) : !rows.length ? (
          <div className="booking-empty">
            <Compass size={40} className="text-blue-600" />
            <h2 className="text-xl font-bold">
              {bookings.length ? "No matching bookings" : "No trips booked yet"}
            </h2>
            {bookings.length > 0 ? (
              <button className="booking-btn" onClick={clear}>
                Clear filters
              </button>
            ) : (
              <Link href="/destinations" className="booking-btn">
                Explore destinations
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <span className="sr-only" role="status">
              {rows.length} bookings
            </span>
            {rows.map((b) => (
              <article
                key={b._id}
                className="grid sm:grid-cols-[29%_minmax(0,1fr)] lg:grid-cols-[25%_minmax(0,1fr)] overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-sm"
              >
                <TripPhoto booking={b} />
                <div className="min-w-0 p-5 sm:p-6 lg:p-8">
                  <div className="flex flex-wrap justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight wrap-anywhere">
                        {b.itemId?._id ? (
                          <Link
                            href={`/destinations/${b.itemId._id}`}
                            className="hover:text-blue-700"
                          >
                            {title(b)}
                          </Link>
                        ) : (
                          title(b)
                        )}
                      </h2>
                      {b.itemId?.location && (
                        <p className="flex items-center gap-1.5 text-sm text-slate-600 mt-2">
                          <MapPin size={15} />
                          {b.itemId.location}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {b.status === "pending"
                          ? "Amount due"
                          : "Booking total"}
                      </p>
                      <strong className="text-2xl tracking-tight">
                        {money(b.totalPrice)}
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center text-sm text-slate-600 gap-x-5 gap-y-2 my-5">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays size={16} />
                      Booked {booked(b)}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <UsersRound size={16} />
                      {travelers(b)}
                    </span>
                    <span className="font-mono text-xs">
                      #{b._id.slice(-8).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex gap-4 items-center flex-wrap border-t border-slate-100 pt-5 justify-between">
                    <p className="max-w-sm text-sm text-slate-600">
                      {states[b.status].note}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="booking-btn secondary"
                        onClick={() => setModal({ kind: "ticket", booking: b })}
                      >
                        <Ticket size={17} />
                        View ticket
                      </button>
                      {b.status === "pending" && (
                        <button
                          className="booking-btn"
                          onClick={() =>
                            setModal({ kind: "payment", booking: b })
                          }
                        >
                          <CreditCard size={17} />
                          Pay now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {modal?.kind === "ticket" && (
        <TicketModal
          booking={modal.booking}
          close={() => setModal(null)}
          pay={() => setModal({ ...modal, kind: "payment" })}
        />
      )}
      {modal?.kind === "payment" && (
        <PaymentModal
          booking={modal.booking}
          onSuccess={paymentDone}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

export default function UserBookings() {
  return (
    <ProtectedRoute requiredRole="USER">
      <Suspense
        fallback={<div className="pt-32 text-center">Loading bookings…</div>}
      >
        <BookingList />
      </Suspense>
    </ProtectedRoute>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Compass,
  CreditCard,
  MapPin,
  RefreshCw,
  Sparkles,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import ProfileForm from "@/components/forms/ProfileForm";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import api from "@/services/api";
import "./dashboard.css";

type Booking = {
  _id: string;
  status: "pending" | "paid" | "confirmed" | "cancelled";
  totalPrice: number;
  quantity: number;
  createdAt: string;
  itemId?: {
    _id?: string;
    title: string;
    location: string;
    images?: string[];
  } | null;
};
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const steps = ["pending", "paid", "confirmed"];
const colors = {
  pending: "bg-amber-50 text-amber-800",
  paid: "bg-blue-50 text-blue-700",
  confirmed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-rose-50 text-rose-700",
};
const stats = [
  ["all", "All bookings", BriefcaseBusiness, "bg-slate-100 text-slate-700"],
  ["pending", "Pending", Clock3, colors.pending],
  ["paid", "Paid", CreditCard, colors.paid],
  ["confirmed", "Confirmed", CheckCircle2, colors.confirmed],
] as const;

function BookingRow({ booking: b }: { booking: Booking }) {
  const [missing, setMissing] = useState(false);
  const photo = b.itemId?.images?.[0];
  const stage = steps.indexOf(b.status);
  const title = b.itemId?.title || "Destination no longer listed";
  const booked = new Date(b.createdAt);
  return (
    <li className="py-5 first:pt-0 last:pb-0 grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3">
      <div className="size-16 sm:size-20 rounded-2xl grid place-items-center bg-blue-50 text-blue-600 overflow-hidden">
        {photo && !missing ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            onError={() => setMissing(true)}
          />
        ) : (
          <MapPin size={24} />
        )}
      </div>
      <div className="min-w-0">
        <h3 className="font-bold tracking-tight leading-snug wrap-anywhere">
          {b.itemId?._id ? (
            <Link
              href={`/destinations/${b.itemId._id}`}
              className="hover:text-blue-700 hover:underline"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {b.itemId?.location && (
          <p className="mt-1 text-sm text-slate-600 wrap-anywhere">
            {b.itemId.location}
          </p>
        )}
        <div className="flex gap-x-3 gap-y-1 flex-wrap items-center text-xs text-slate-500 mt-2">
          <span className="inline-flex gap-1 items-center">
            <UsersRound size={14} />
            {b.quantity} {b.quantity === 1 ? "traveler" : "travelers"}
          </span>
          {!Number.isNaN(booked.valueOf()) && (
            <span>Booked {date.format(booked)}</span>
          )}
        </div>
      </div>
      <div className="col-span-2 sm:col-span-1 flex sm:flex-col items-center sm:items-end justify-between gap-2">
        <strong className="tabular-nums">{usd.format(b.totalPrice)}</strong>
        <Link
          href={`/user/bookings?status=${b.status}`}
          className="inline-flex items-center gap-2"
          aria-label={`View ${b.status} bookings`}
        >
          {stage >= 0 && (
            <span className="flex gap-1" aria-hidden="true">
              {steps.map((step, i) => (
                <span
                  key={step}
                  className={`h-1.5 w-3 rounded-full ${i <= stage ? "bg-blue-500" : "bg-slate-200"}`}
                />
              ))}
            </span>
          )}
          <span
            className={`capitalize rounded-full text-xs font-bold px-2.5 py-1.5 ${colors[b.status]}`}
          >
            {b.status}
          </span>
        </Link>
      </div>
    </li>
  );
}

function Overview({ bookings }: { bookings: Booking[] }) {
  const [limit, setLimit] = useState(4);
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const pending = bookings.filter((b) => b.status === "pending");
  const paid = bookings.filter((b) => b.status === "paid");
  const cancelled = bookings.filter((b) => b.status === "cancelled");
  const total = (items: Booking[]) =>
    usd.format(items.reduce((sum, b) => sum + b.totalPrice, 0));
  const counts = {
    all: bookings.length,
    pending: pending.length,
    paid: paid.length,
    confirmed: confirmed.length,
  };
  return (
    <>
      <nav
        aria-label="Bookings by status"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5"
      >
        {stats.map(([id, label, Icon, color]) => (
          <Link
            key={id}
            href={
              id === "all" ? "/user/bookings" : `/user/bookings?status=${id}`
            }
            className="dash-panel group p-4 sm:p-5 hover:border-blue-300! transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`grid place-items-center size-10 rounded-xl ${color}`}
              >
                <Icon size={20} />
              </span>
              <ArrowUpRight
                size={18}
                className="text-slate-400 group-hover:text-blue-600"
              />
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 items-baseline mt-4">
              <strong className="text-3xl tracking-tight">{counts[id]}</strong>
              <span className="text-sm text-slate-600 font-semibold">
                {label}
              </span>
            </div>
          </Link>
        ))}
      </nav>
      {pending.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <div className="flex items-center gap-3 text-amber-950">
            <Clock3 size={21} className="shrink-0" />
            <div>
              <p className="font-bold">
                {pending.length}{" "}
                {pending.length === 1 ? "booking needs" : "bookings need"}{" "}
                payment
              </p>
              <p className="text-sm mt-1">
                {total(pending)} pending in My Bookings
              </p>
            </div>
          </div>
          <Link
            href="/user/bookings?status=pending"
            className="inline-flex gap-2 items-center text-sm font-bold text-amber-950 hover:underline"
          >
            Review payments <ArrowRight size={17} />
          </Link>
        </div>
      )}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(290px,31%)] gap-6 items-start">
        <section className="dash-panel p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h2>Recent bookings</h2>
            <Link
              href="/user/bookings"
              className="inline-flex items-center gap-2 text-blue-700 font-bold text-sm hover:underline"
            >
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {bookings.length ? (
            <>
              <ul className="divide-y divide-slate-200">
                {bookings.slice(0, limit).map((b) => (
                  <BookingRow key={b._id} booking={b} />
                ))}
              </ul>
              {limit < bookings.length && (
                <button
                  className="dash-action bg-blue-50 text-blue-700 hover:bg-blue-100 w-full mt-5"
                  onClick={() => setLimit((n) => n + 4)}
                >
                  Show more bookings
                </button>
              )}
            </>
          ) : (
            <div className="text-center py-10">
              <Compass className="mx-auto text-blue-600" size={40} />
              <h3 className="mt-5 text-xl font-bold">No trips booked yet</h3>
              <p className="mt-2 mb-6 text-slate-600 text-sm">
                Your destinations and booking updates will appear here.
              </p>
              <Link
                href="/destinations"
                className="dash-action bg-blue-600 hover:bg-blue-700 text-white"
              >
                Find your first trip <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </section>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
          <section className="dash-panel p-6">
            <div className="flex gap-2 items-center text-blue-700 font-bold text-sm">
              <Wallet size={18} />
              Confirmed trip spending
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight wrap-anywhere">
              {total(confirmed)}
            </p>
            <p className="text-sm text-slate-600 mt-2">
              {confirmed.length} confirmed{" "}
              {confirmed.length === 1 ? "booking" : "bookings"} · USD
            </p>
            <div className="border-t border-slate-200 mt-5 pt-4 text-sm text-slate-600">
              <Link
                className="flex flex-wrap gap-2 justify-between hover:text-blue-700"
                href="/user/bookings?status=paid"
              >
                <span>Paid, awaiting confirmation</span>
                <strong>{total(paid)}</strong>
              </Link>
              <Link
                className="flex justify-between mt-3 hover:text-blue-700"
                href="/user/bookings?status=cancelled"
              >
                <span>Cancelled bookings</span>
                <strong>{cancelled.length}</strong>
              </Link>
            </div>
          </section>
          <Link
            href="/ai-planner"
            className="relative isolate overflow-hidden rounded-3xl p-6 min-h-56 flex flex-col justify-end text-white bg-slate-900"
          >
            <Image
              src="/kyoto.jpg"
              fill
              alt=""
              className="object-cover -z-20"
              sizes="(min-width:768px) 35vw, 95vw"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950/95 via-slate-950/55 to-transparent" />
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-sky-200">
              <Sparkles size={18} />
              AI trip planner
            </div>
            <p className="my-3 text-2xl font-bold tracking-tight">
              Plan your next escape
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              Build an itinerary <ArrowRight size={16} />
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}

function DashboardContent() {
  const user = useAuthStore((state) => state.user);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (user?.role !== "USER") return;
    const controller = new AbortController();
    api
      .get("/bookings/my-bookings", {
        signal: controller.signal,
        timeout: 20000,
      })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw new Error();
        if (!controller.signal.aborted) setBookings(data.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh, user?._id, user?.role]);
  function reload() {
    setLoading(true);
    setError(false);
    setRefresh((n) => n + 1);
  }
  if (!user || user.role !== "USER") return null;
  return (
    <div className="traveler-dashboard pt-24 sm:pt-28 pb-20 bg-slate-50 min-h-screen">
      <div className="w-[92%] sm:w-[88%] max-w-7xl mx-auto space-y-5 sm:space-y-6">
        <header className="relative isolate overflow-hidden rounded-3xl bg-slate-900 text-white p-6 sm:p-10 lg:p-12">
          <Image
            src="/thailand.jpg"
            alt=""
            fill
            priority
            sizes="(min-width:1455px) 1280px, 92vw"
            className="object-cover object-[65%_55%] -z-20"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/90 via-slate-950/60 to-slate-950/15" />
          <div className="flex items-center gap-3">
            <span className="rounded-full size-11 bg-white/20 backdrop-blur-md border border-white/40 grid place-items-center font-bold text-lg">
              {user.name?.charAt(0).toUpperCase()}
            </span>
            <span className="uppercase text-sky-200 tracking-[.16em] text-xs font-bold">
              My dashboard
            </span>
          </div>
          <h1 className="mt-5 text-[clamp(2rem,4vw,3.7rem)] leading-[1.1] font-bold tracking-[-.045em] wrap-anywhere">
            Welcome back,{" "}
            <em className="font-normal text-sky-200">{user.name}</em>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/90 wrap-anywhere">
            {user.email}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Link
              href="/destinations"
              className="dash-action bg-white text-blue-700 hover:bg-blue-50"
            >
              <Compass size={17} />
              Explore trips
            </Link>
            <ProfileForm user={user} />
          </div>
        </header>
        <div className="flex items-center flex-wrap justify-between gap-3">
          <h2>Trip overview</h2>
          <button
            disabled={loading}
            onClick={reload}
            className="flex items-center gap-2 font-bold text-sm text-blue-700 disabled:text-slate-500 py-2"
          >
            <RefreshCw
              size={16}
              className={loading ? "motion-safe:animate-spin" : ""}
            />
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
        {error && (
          <div
            role="alert"
            className="dash-panel flex flex-wrap items-center justify-between gap-4 p-6"
          >
            <span>
              {bookings
                ? "We couldn’t refresh your bookings. Showing the last loaded details."
                : "We couldn’t load your bookings."}
            </span>
            <button className="font-bold text-blue-700" onClick={reload}>
              Try again
            </button>
          </div>
        )}
        {bookings ? (
          <Overview bookings={bookings} />
        ) : loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" role="status">
            <span className="sr-only">Loading bookings</span>
            {stats.map(([id]) => (
              <div
                key={id}
                className="h-32 bg-slate-200 rounded-3xl motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function UserDashboard() {
  return (
    <ProtectedRoute requiredRole="USER">
      <DashboardContent />
    </ProtectedRoute>
  );
}

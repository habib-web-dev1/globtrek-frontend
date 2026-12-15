"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Compass,
  RefreshCw,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import api from "@/services/api";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import StatsCard from "@/components/ui/StatsCard";
import RecentBookings from "@/components/ui/RecentBookings";
import {
  analyze,
  change,
  colors,
  money,
  statuses,
  type Booking,
  type Period,
  type Report,
  type Stats,
} from "./metrics";
import "./analytics.css";

function Trend({ report }: { report: Report }) {
  const [metric, setMetric] = useState<"revenue" | "count">("revenue");
  const [active, setActive] = useState<number | null>(null);
  const { buckets, current } = report;
  const peak = Math.max(...buckets.map((b) => b[metric]));
  const selected = buckets[active ?? -1];
  const format = (n: number) =>
    metric === "revenue"
      ? money(n)
      : n.toLocaleString() + (n === 1 ? " booking" : " bookings");
  return (
    <section className="admin-panel admin-block">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h2>Booking trends</h2>
        <div className="inline-flex bg-slate-100 rounded-xl p-1">
          {(["revenue", "count"] as const).map((key) => (
            <button
              className="text-xs sm:text-sm font-semibold px-3 py-2 rounded-lg text-slate-600 aria-pressed:bg-white aria-pressed:text-blue-700 aria-pressed:shadow-sm"
              key={key}
              aria-pressed={metric === key}
              onClick={() => {
                setMetric(key);
                setActive(null);
              }}
            >
              {key === "count" ? "Bookings" : "Revenue"}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 min-h-16" aria-live="polite">
        <p className="text-2xl font-extrabold tracking-tight">
          {format((selected || current)[metric])}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {selected?.label || report.range} · UTC
        </p>
      </div>
      {peak > 0 ? (
        <div
          className="trend-bars"
          role="group"
          aria-label="Select a period for exact values"
        >
          {buckets.map((bucket, i) => (
            <button
              key={bucket.label}
              aria-pressed={active === i}
              title={bucket.label + " · " + format(bucket[metric])}
              aria-label={bucket.label + " · " + format(bucket[metric])}
              onClick={() => setActive(active === i ? null : i)}
            >
              <span className="flex items-end h-40 justify-center">
                <span
                  className="trend-fill"
                  style={{
                    height: bucket[metric]
                      ? `max(4px, ${(100 * bucket[metric]) / peak}%)`
                      : "2px",
                  }}
                />
              </span>
              <span className="block mt-3 text-[10px] sm:text-xs font-semibold leading-snug text-slate-600">
                {bucket.short.replace(" ", "\n")}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="h-48 grid place-items-center text-sm text-slate-600 bg-slate-50 rounded-2xl text-center p-4">
          {metric === "count"
            ? "No bookings in this period."
            : "No confirmed revenue in this period."}
        </p>
      )}
      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        {metric === "revenue"
          ? "Confirmed bookings in USD, grouped by booking date."
          : "All statuses, grouped by booking date."}{" "}
        {peak > 0 && "Select a bar for details."}
      </p>
    </section>
  );
}

function Breakdown({ report }: { report: Report }) {
  const total = report.current.count;
  let offset = 0;
  const slices = statuses.map((status) => {
    const from = offset;
    offset += total ? (report.counts[status] / total) * 100 : 0;
    return colors[status] + " " + from + "% " + offset + "%";
  });
  return (
    <section className="admin-panel admin-block">
      <h2>Booking status</h2>
      <div
        className="rounded-full size-40 mx-auto my-5 p-4"
        style={{
          background: total
            ? "conic-gradient(" + slices.join(",") + ")"
            : "#e2e8f0",
        }}
      >
        <div className="size-full flex flex-col justify-center items-center rounded-full bg-white">
          <strong className="text-3xl font-extrabold tracking-tight">
            {total}
          </strong>
          <span className="text-xs text-slate-600">Bookings</span>
        </div>
      </div>
      <div className="grid gap-1">
        {statuses.map((status) => (
          <Link
            href={`/admin/bookings?status=${status}`}
            className="flex items-center gap-2 py-1.5 text-sm font-semibold hover:text-blue-700 group"
            key={status}
          >
            <span
              className="size-2.5 rounded-full"
              style={{ background: colors[status] }}
            />
            <span className="capitalize">{status}</span>
            <span className="ml-auto tabular-nums">
              {report.counts[status]}
            </span>
            <span className="w-12 text-right text-slate-500 tabular-nums">
              {total
                ? Math.round((100 * report.counts[status]) / total) + "%"
                : "—"}
            </span>
            <ArrowUpRight size={14} />
          </Link>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Open a status to manage all matching bookings.
      </p>
    </section>
  );
}

function Performance({ report }: { report: Report }) {
  const { current, top } = report;
  const details = [
    [
      "Avg. confirmed value",
      current.confirmed ? money(current.revenue / current.confirmed) : "—",
      "Per confirmed booking",
    ],
    [
      "Confirmation rate",
      current.count
        ? Math.round((100 * current.confirmed) / current.count) + "%"
        : "—",
      "Confirmed share of all bookings",
    ],
    [
      "Repeat customers",
      report.repeatRate,
      "Customers with 2+ non-cancelled bookings",
    ],
  ];
  return (
    <>
      <div className="admin-split">
        <Trend report={report} />
        <Breakdown report={report} />
      </div>
      <div className="admin-panel grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {details.map(([label, value, note]) => (
          <div key={label} className="p-5 sm:p-6 min-w-0">
            <p className="text-sm font-semibold text-slate-600">{label}</p>
            <strong className="text-2xl block my-1 wrap-anywhere">
              {value}
            </strong>
            <p className="text-xs text-slate-500">{note}</p>
          </div>
        ))}
      </div>
      <div className="admin-split items-start">
        <RecentBookings bookings={report.rows} />
        <section className="admin-panel admin-block">
          <h2>Top destinations</h2>
          <p className="text-sm text-slate-600 mt-2">
            Ranked by bookings, excluding cancellations.
          </p>
          {top.length === 0 && (
            <p className="text-sm mt-6">No destinations to rank.</p>
          )}
          <ol className="space-y-5 mt-6">
            {top.map((place, i) => (
              <li key={i}>
                <div className="flex gap-4 justify-between text-sm font-bold">
                  <span className="wrap-anywhere">{place.name}</span>
                  <span>{place.count}</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full my-2">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: (100 * place.count) / top[0].count + "%" }}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  {place.travelers}{" "}
                  {place.travelers === 1 ? "traveler" : "travelers"}
                </p>
              </li>
            ))}
          </ol>
          <Link href="/admin/items" className="admin-link mt-6">
            Manage destinations <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
    </>
  );
}

type Snapshot = {
  stats: Stats | null;
  bookings: Booking[] | null;
  time: number;
};
function AdminContent() {
  const demo = useAuthStore((state) => state.isDemoAdmin);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [period, setPeriod] = useState<Period>(0);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, timeout: 20000 };
    Promise.allSettled([
      api.get("/users/admin/stats", options),
      api.get("/bookings", options),
    ]).then(([summary, feed]) => {
      if (controller.signal.aborted) return;
      const stats =
        summary.status === "fulfilled" ? summary.value.data.data : null;
      const rows = feed.status === "fulfilled" ? feed.value.data.data : null;
      setSnapshot({
        stats: stats ?? null,
        bookings: Array.isArray(rows) ? rows : null,
        time: Date.now(),
      });
      setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  const report = useMemo(
    () =>
      snapshot?.bookings
        ? analyze(snapshot.bookings, period, snapshot.time)
        : null,
    [snapshot, period],
  );
  const stats = snapshot?.stats;
  const revenue =
    report?.current.revenue ?? (!period ? stats?.totalRevenue : undefined);
  const count =
    report?.current.count ?? (!period ? stats?.totalOrders : undefined);
  const comparison = (key: "count" | "revenue") =>
    report?.previous
      ? change(report.current[key], report.previous[key]) +
        " vs prior " +
        period +
        " days"
      : "All time";
  function refresh() {
    setLoading(true);
    setAttempt((n) => n + 1);
  }
  return (
    <div
      className={`admin-overview min-h-screen bg-slate-50 pb-16 ${demo ? "pt-32" : "pt-24 sm:pt-28"}`}
    >
      <div className="w-[92%] sm:w-[88%] max-w-7xl mx-auto space-y-5 sm:space-y-6">
        <header className="relative isolate overflow-hidden rounded-3xl p-6 sm:p-10 bg-slate-900 text-white flex flex-wrap gap-6 items-end justify-between">
          <Image
            src="/alps.jpg"
            alt=""
            priority
            fill
            sizes="(min-width:1455px) 1280px,92vw"
            className="object-cover object-[center_44%] -z-20"
          />
          <div className="absolute inset-0 bg-linear-to-r from-slate-950/90 via-slate-950/65 to-slate-950/25 -z-10" />
          <div>
            <p className="flex items-center gap-2 font-bold tracking-[.16em] uppercase text-xs text-sky-200">
              <ChartNoAxesCombined size={17} />
              {demo ? "Admin · Read only" : "Admin panel"}
            </p>
            <h1 className="text-[clamp(2.3rem,4.6vw,4.1rem)] font-bold tracking-[-.045em] leading-[1.08] mt-4">
              Platform <em className="text-sky-200 font-normal">overview</em>
            </h1>
            <p className="text-sm mt-4 text-white/90" role="status">
              {loading
                ? "Updating analytics…"
                : report || stats
                  ? "Updated " +
                    new Date(snapshot!.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Analytics unavailable"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex gap-2 items-center rounded-2xl bg-white text-slate-900 px-4 py-3.5 text-sm font-bold">
              <CalendarDays size={18} className="text-blue-600" />
              <select
                aria-label="Booking period"
                value={period}
                disabled={!report}
                onChange={(event) =>
                  setPeriod(Number(event.target.value) as Period)
                }
              >
                <option value={0}>All time</option>
                {[7, 30, 90].map((n) => (
                  <option key={n} value={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={refresh}
              disabled={loading}
              aria-label="Refresh analytics"
              title="Refresh analytics"
              className="bg-white/15 backdrop-blur-md border border-white/50 rounded-2xl px-4 py-3 hover:bg-white/25"
            >
              <RefreshCw
                size={18}
                className={loading ? "motion-safe:animate-spin" : ""}
              />
            </button>
          </div>
        </header>
        {snapshot && (!report || !stats) && (
          <div role="alert" className="admin-panel p-5 text-sm">
            {!report && !stats
              ? "Analytics couldn’t load."
              : !report
                ? "Detailed booking data couldn’t load."
                : "User and listing totals couldn’t load."}{" "}
            <button
              onClick={refresh}
              disabled={loading}
              className="admin-link ml-2"
            >
              Try again
            </button>
          </div>
        )}
        {!snapshot ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-3xl h-44 bg-slate-200 motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            <StatsCard
              title="Confirmed revenue"
              value={revenue === undefined ? "—" : money(revenue)}
              icon={Wallet}
              tone="bg-emerald-50 text-emerald-700"
              caption={
                revenue === undefined ? "Unavailable" : comparison("revenue")
              }
              href="/admin/bookings?status=confirmed"
            />
            <StatsCard
              title="Bookings"
              value={count?.toLocaleString() ?? "—"}
              icon={Ticket}
              tone="bg-blue-50 text-blue-700"
              caption={
                count === undefined ? "Unavailable" : comparison("count")
              }
              href="/admin/bookings"
            />
            <StatsCard
              title="Users"
              value={stats?.totalUsers?.toLocaleString() ?? "—"}
              icon={Users}
              tone="bg-indigo-50 text-indigo-700"
              caption="All accounts"
              href="/admin/users"
            />
            <StatsCard
              title="Listings"
              value={stats?.totalItems?.toLocaleString() ?? "—"}
              icon={Compass}
              tone="bg-amber-50 text-amber-700"
              caption="All destinations"
              href="/admin/items"
            />
          </div>
        )}
        {report && <Performance key={period} report={report} />}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <AdminContent />
    </ProtectedRoute>
  );
}

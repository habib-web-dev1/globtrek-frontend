import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import {
  colors,
  dateLabel,
  money,
  type Booking,
} from "@/app/admin/analytics/metrics";

export default function RecentBookings({ bookings }: { bookings: Booking[] }) {
  return (
    <section className="admin-panel admin-block">
      <div className="flex justify-between flex-wrap items-center gap-3">
        <h2>Recent bookings</h2>
        <Link href="/admin/bookings" className="admin-link">
          View all <ArrowUpRight size={16} />
        </Link>
      </div>
      {bookings.length === 0 && (
        <p className="mt-6 text-slate-600">No bookings in this period.</p>
      )}
      <ul className="divide-y divide-slate-100 mt-3">
        {bookings.slice(0, 6).map((b) => (
          <li
            key={b._id}
            className="py-4 grid gap-3 grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_7rem_7rem] sm:items-center text-sm"
          >
            <div className="min-w-0 flex gap-3 items-center col-span-2 sm:col-span-1">
              <span className="size-10 grid place-items-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
                <MapPin size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">
                  {b.itemId?.title || "Unlisted destination"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {dateLabel(Date.parse(b.createdAt))} · {b.quantity}{" "}
                  {b.quantity === 1 ? "traveler" : "travelers"}
                </p>
              </div>
            </div>
            <Link
              className="inline-flex items-center gap-2 capitalize font-semibold hover:underline"
              href={`/admin/bookings?status=${b.status}`}
            >
              <span
                className="size-2 rounded-full"
                style={{ background: colors[b.status] }}
              />
              {b.status}
            </Link>
            <strong className="text-right tabular-nums wrap-anywhere">
              {money(b.totalPrice)}
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

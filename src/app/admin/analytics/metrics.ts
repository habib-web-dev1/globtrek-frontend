export const statuses = ["confirmed", "paid", "pending", "cancelled"] as const;
export type Status = (typeof statuses)[number];
export const colors: Record<Status, string> = {
  confirmed: "#059669",
  paid: "#2563eb",
  pending: "#e69b18",
  cancelled: "#e65d72",
};
export type Booking = {
  _id: string;
  status: Status;
  totalPrice: number;
  quantity: number;
  createdAt: string;
  itemId?: {
    _id: string;
    title: string;
    location: string;
    images?: string[];
  } | null;
  userId?: { _id: string } | null;
};
export type Stats = {
  totalRevenue: number;
  totalUsers: number;
  totalItems: number;
  totalOrders: number;
};
export type Period = 0 | 7 | 30 | 90;
const day = 86400000;
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (n: number) => usd.format(n);
export function dateLabel(date: number) {
  return new Date(date).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
function summary(rows: Booking[]) {
  const confirmed = rows.filter((row) => row.status === "confirmed");
  const revenue =
    confirmed.reduce((sum, row) => sum + Math.round(row.totalPrice * 100), 0) /
    100;
  return { count: rows.length, revenue, confirmed: confirmed.length };
}
export function change(current: number, previous: number) {
  if (!previous) return current ? "No prior activity" : "No change";
  const delta = ((current - previous) * 100) / previous;
  return (
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 1,
      signDisplay: "exceptZero",
    }).format(delta) + "%"
  );
}
export function analyze(bookings: Booking[], period: Period, now: number) {
  // Calendar windows include today. UTC avoids differing daylight-saving boundaries.
  const end = (Math.floor(now / day) + 1) * day;
  const sorted = bookings
    .filter((b) => Date.parse(b.createdAt) <= now)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const oldest = sorted.at(-1);
  const start = period
    ? end - period * day
    : oldest
      ? Math.floor(Date.parse(oldest.createdAt) / day) * day
      : end - day;
  const rows = sorted.filter((b) => Date.parse(b.createdAt) >= start);
  const previous = period
    ? summary(
        sorted.filter((b) => {
          const time = Date.parse(b.createdAt);
          return time >= start - period * day && time < start;
        }),
      )
    : null;
  const current = summary(rows);
  const counts = { pending: 0, paid: 0, confirmed: 0, cancelled: 0 };
  const customers = new Map<string, number>();
  const places = new Map<
    string,
    { name: string; count: number; travelers: number }
  >();
  for (const row of rows) {
    counts[row.status]++;
    if (row.status === "cancelled") continue;
    const user = row.userId?._id;
    if (user) customers.set(user, (customers.get(user) || 0) + 1);
    if (row.itemId?._id) {
      const place = places.get(row.itemId._id) || {
        name: row.itemId.title,
        count: 0,
        travelers: 0,
      };
      place.count++;
      place.travelers += row.quantity;
      places.set(row.itemId._id, place);
    }
  }
  const repeat = [...customers.values()].filter((n) => n > 1).length;
  const span = (end - start) / day;
  const size =
    period === 7
      ? 1
      : period === 30
        ? 5
        : period === 90
          ? 15
          : Math.max(1, Math.ceil(span / 8));
  const buckets = Array.from({ length: Math.ceil(span / size) }, (_, i) => {
    const from = start + i * size * day;
    const to = Math.min(end, from + size * day);
    const label =
      to - from === day
        ? dateLabel(from)
        : dateLabel(from) + " – " + dateLabel(to - day);
    return {
      label,
      short: new Date(from).toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
      }),
      revenue: 0,
      count: 0,
    };
  });
  for (const row of rows) {
    const bucket =
      buckets[Math.floor((Date.parse(row.createdAt) - start) / (size * day))];
    bucket.count++;
    if (row.status === "confirmed") bucket.revenue += row.totalPrice;
  }
  return {
    rows,
    counts,
    previous,
    current,
    buckets,
    top: [...places.values()]
      .sort((a, b) => b.count - a.count || b.travelers - a.travelers)
      .slice(0, 5),
    repeatRate: customers.size
      ? Math.round((repeat * 100) / customers.size) + "%"
      : "—",
    range: dateLabel(start) + " – " + dateLabel(end - day),
  };
}
export type Report = ReturnType<typeof analyze>;

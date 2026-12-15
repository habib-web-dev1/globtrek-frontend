export const statuses = ["pending", "paid", "confirmed", "cancelled"] as const;
export type Status = (typeof statuses)[number];
export type Booking = {
  _id: string;
  status: Status;
  quantity: number;
  totalPrice: number;
  createdAt: string;
  userId?: { name: string; email: string } | null;
  itemId?: { title: string; location: string; images?: string[] } | null;
};
export function selectBookings(
  rows: Booking[],
  filter: string,
  search: string,
  sort: string,
) {
  const terms = search.toLowerCase().trim().split(/\s+/);
  return rows
    .filter((b) => {
      if (filter !== "all" && filter !== b.status) return false;
      const text = [
        b._id,
        b.userId?.name,
        b.userId?.email,
        b.itemId?.title,
        b.itemId?.location,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => text.includes(t.replace(/^#/, "")));
    })
    .sort((a, b) => {
      const delta = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      if (sort === "high") return b.totalPrice - a.totalPrice || delta;
      if (sort === "low") return a.totalPrice - b.totalPrice || delta;
      return sort === "old" ? -delta : delta;
    });
}
export function total(rows: Booking[]) {
  return rows.reduce((sum, b) => sum + Math.round(b.totalPrice * 100), 0) / 100;
}
export type Operation = "confirmed" | "cancelled" | "delete";
type Client = {
  patch: (
    url: string,
    data: { status: Status },
  ) => Promise<{ data: { data: Booking | null } }>;
  delete: (url: string) => Promise<unknown>;
};
export async function applyChange(
  client: Client,
  b: Booking,
  op: Operation,
  demo: boolean,
) {
  if (demo) throw Error("Read only");
  const url = "/bookings/" + b._id;
  if (op === "delete") {
    await client.delete(url);
    return;
  }
  if (op === "confirmed" ? b.status !== "paid" : b.status !== "confirmed")
    throw Error("Invalid status");
  const { data } = await client.patch(url, { status: op });
  if (data.data?.status !== op) throw Error("Update not confirmed");
}

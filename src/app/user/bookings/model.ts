export type Booking = {
  _id: string;
  status: "pending" | "paid" | "confirmed" | "cancelled";
  totalPrice: number;
  quantity: number;
  createdAt: string;
  itemId?: {
    _id: string;
    title: string;
    location: string;
    images: string[];
    category: string;
  } | null;
};
export const states = {
  pending: {
    label: "Pending",
    color: "text-amber-900 bg-amber-50",
    note: "Payment is due. Pay now to send your booking for confirmation.",
  },
  paid: {
    label: "Paid",
    color: "text-blue-800 bg-blue-50",
    note: "Payment received. Your booking is awaiting confirmation.",
  },
  confirmed: {
    label: "Confirmed",
    color: "text-emerald-800 bg-emerald-50",
    note: "Your trip is confirmed. Show this ticket at check-in.",
  },
  cancelled: {
    label: "Cancelled",
    color: "text-rose-800 bg-rose-50",
    note: "This booking is cancelled. This ticket is no longer valid.",
  },
};
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (value: number) => dollars.format(value);
export const booked = (b: Booking) =>
  new Date(b.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const title = (b: Booking) =>
  b.itemId?.title || "Destination no longer listed";
export const travelers = (b: Booking) =>
  b.quantity + (b.quantity === 1 ? " traveler" : " travelers");

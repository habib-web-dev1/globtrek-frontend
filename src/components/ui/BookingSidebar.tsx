"use client";

import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { ArrowRight, CheckCircle, Minus, Plus, Users, X } from "lucide-react";
import { isAxiosError } from "axios";
import api from "@/services/api";
import Link from "next/link";
import type { Destination } from "./DestinationCard";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export default function BookingSidebar({
  item,
  initialQuantity,
}: {
  item: Destination;
  initialQuantity: number;
}) {
  const { token, user } = useAuthStore();
  const signedIn = Boolean(token);
  const [quantity, setQuantity] = useState(
    Number.isSafeInteger(initialQuantity) && initialQuantity > 0
      ? initialQuantity
      : 1,
  );
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<{ totalPrice: number } | null>(null);
  const [error, setError] = useState("");
  const [unknown, setUnknown] = useState(false);
  const confirm = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const success = useRef<HTMLHeadingElement>(null);
  const available = !item.status || item.status === "available";
  const total = usd.format(item.price * quantity);
  const travelers =
    quantity + " " + (quantity === 1 ? "traveler" : "travelers");
  const login =
    "/login?trip=" + encodeURIComponent(item._id) + "&travelers=" + quantity;
  useEffect(() => {
    if (receipt) success.current?.focus();
  }, [receipt]);
  useEffect(() => {
    if (initialQuantity > 0 && location.hash === "#booking")
      document.getElementById("booking")?.scrollIntoView();
  }, [initialQuantity]);

  async function book() {
    if (
      sending.current ||
      !available ||
      receipt ||
      !token ||
      user?.role !== "USER"
    )
      return;
    sending.current = true;
    setPending(true);
    setError("");
    try {
      const { data } = await api.post(
        "/bookings",
        { itemId: item._id, quantity },
        { timeout: 25000 },
      );
      if (!data.data?._id) throw new Error();
      setReceipt(data.data);
    } catch (err) {
      if (!isAxiosError(err) || !err.response || err.response.status >= 500) {
        setUnknown(true);
        setError(
          "We couldn’t verify this request. Check My Bookings before trying again.",
        );
      } else {
        setError(
          err.response.data?.message ||
            "The request could not be completed. Please try again.",
        );
      }
    } finally {
      confirm.current?.close();
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <div className="lg:sticky lg:top-24 bg-white border border-slate-200 rounded-3xl shadow-[0_14px_50px_-18px_rgba(15,45,90,.19)] p-5 sm:p-7">
      {receipt ? (
        <div className="space-y-4">
          <CheckCircle size={38} className="text-emerald-600" />
          <h2 tabIndex={-1} ref={success}>
            Booking requested
          </h2>
          <p className="text-slate-600">
            {travelers} · {usd.format(receipt.totalPrice)} total
          </p>
          <p>
            Your request is pending. Choose <strong>Pay Now</strong> in My
            Bookings to complete payment before final confirmation.
          </p>
          <Link href="/user/bookings" className="booking-action">
            Go to My Bookings <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <>
          <div className="flex justify-between gap-3 flex-wrap items-center">
            <div>
              <p className="text-3xl font-extrabold tracking-tight">
                {usd.format(item.price)}
              </p>
              <p className="text-sm text-slate-500 mt-1">per traveler</p>
            </div>
            <span
              className={`rounded-full text-xs font-bold px-3 py-2 ${available ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
            >
              {available
                ? "Available"
                : item.status === "sold-out"
                  ? "Sold out"
                  : "Unavailable"}
            </span>
          </div>
          {!available || user?.role === "ADMIN" ? (
            <div className="mt-6 space-y-4">
              <p className="text-slate-600">
                {!available
                  ? "This trip is currently unavailable to book."
                  : "Bookings are available to traveler accounts."}
              </p>
              <Link href="/destinations" className="booking-action">
                Explore trips
              </Link>
            </div>
          ) : (
            <>
              <div className="my-6 flex flex-wrap gap-3 justify-between items-center border-y border-slate-200 py-5">
                <span className="inline-flex gap-2 items-center font-bold text-sm">
                  <Users size={18} className="text-blue-600" />
                  Travelers
                </span>
                <div className="flex items-center gap-3">
                  <button
                    className="quantity-button"
                    aria-label="Remove traveler"
                    disabled={quantity <= 1 || pending}
                    onClick={() => setQuantity((q) => q - 1)}
                  >
                    <Minus size={17} />
                  </button>
                  <span className="min-w-5 text-center font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    className="quantity-button"
                    aria-label="Add traveler"
                    disabled={pending || quantity >= Number.MAX_SAFE_INTEGER}
                    onClick={() => setQuantity((q) => q + 1)}
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
              <p className="text-slate-600 text-sm">
                {usd.format(item.price)} × {travelers}
              </p>
              <div
                aria-live="polite"
                className="flex flex-wrap justify-between items-center gap-2 font-bold mt-2 mb-6"
              >
                <span>Total (USD)</span>
                <span className="text-2xl tracking-tight">{total}</span>
              </div>
              {error && (
                <p className="mb-4 text-red-700 text-sm" role="alert">
                  {error}
                </p>
              )}
              {unknown ? (
                <Link className="booking-action" href="/user/bookings">
                  Check My Bookings
                </Link>
              ) : signedIn ? (
                <button
                  className="booking-action"
                  disabled={pending}
                  onClick={() => confirm.current?.showModal()}
                >
                  Review booking <ArrowRight size={18} />
                </button>
              ) : (
                <Link className="booking-action" href={login}>
                  Sign in to book <ArrowRight size={18} />
                </Link>
              )}
              <p className="text-center text-sm leading-relaxed text-slate-600 mt-4">
                No charge when you request a booking. Pay later in My Bookings.
              </p>
              <dialog
                ref={confirm}
                aria-labelledby="review-heading"
                className="w-[min(92%,450px)] max-h-[90dvh] rounded-3xl p-6 sm:p-8 m-auto text-slate-900 backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
                onCancel={(e) => {
                  if (pending) e.preventDefault();
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 id="review-heading">Review booking</h2>
                  <button
                    disabled={pending}
                    className="p-2 bg-slate-100 rounded-full"
                    aria-label="Close booking review"
                    onClick={() => confirm.current?.close()}
                  >
                    <X size={19} />
                  </button>
                </div>
                <h3 className="mt-6 font-bold text-xl">{item.title}</h3>
                <p className="text-slate-600">{item.location}</p>
                <div className="my-6 py-4 border-y border-slate-200 flex flex-wrap gap-2 justify-between">
                  <span>{travelers}</span>
                  <strong>{total} USD</strong>
                </div>
                <p className="text-slate-600 mb-5">
                  This creates a pending booking. Payment and final confirmation
                  are separate steps.
                </p>
                <button
                  className="booking-action"
                  disabled={pending}
                  onClick={book}
                >
                  {pending ? "Sending request…" : "Request booking"}
                </button>
                <button
                  className="block mx-auto mt-4 text-blue-700 font-bold"
                  disabled={pending}
                  onClick={() => confirm.current?.close()}
                >
                  Edit travelers
                </button>
              </dialog>
            </>
          )}
        </>
      )}
    </div>
  );
}

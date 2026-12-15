"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Stripe } from "@stripe/stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { CreditCard, Loader2, ShieldCheck, X } from "lucide-react";
import api from "@/services/api";
import {
  money,
  title,
  travelers,
  type Booking,
} from "@/app/user/bookings/model";

type Props = { booking: Booking; onSuccess: () => void; onClose: () => void };
const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const preview = !key || /demokey|placeholder/i.test(key);
const test = key?.startsWith("pk_test_");
let stripeLoader: Promise<Stripe | null> | undefined;

function Checkout({
  booking: b,
  onSuccess,
  onClose,
  providerError,
}: Props & { providerError: boolean }) {
  const stripe = useStripe();
  const elements = useElements();
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [complete, setComplete] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verifyOnly, setVerifyOnly] = useState(false);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    if (ready || preview) return;
    const timer = setTimeout(() => setFailed(true), 18000);
    return () => clearTimeout(timer);
  }, [ready]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    const card = elements?.getElement(CardElement);
    if (
      !verifyOnly &&
      (!card || !stripe || !complete || name.trim().length < 2)
    )
      return;
    lock.current = true;
    setBusy(true);
    setError("");
    let checking = verifyOnly;
    try {
      const { data } = await api.post(
        "/payments/create-intent",
        { bookingId: b._id },
        { timeout: 22000 },
      );
      const intent = data.data;
      if (
        intent.bookingId === b._id &&
        ["paid", "confirmed"].includes(intent.status)
      ) {
        onSuccess();
        return;
      }
      if (intent.status === "processing") {
        setVerifyOnly(true);
        setError(
          "Stripe is processing this payment. Check its status again shortly.",
        );
        return;
      }
      if (
        intent.status !== "ready" ||
        !intent.clientSecret ||
        intent.amount !== Math.round(b.totalPrice * 100) ||
        intent.currency !== "usd" ||
        intent.livemode !== !test
      ) {
        setError(
          "The checkout details changed. Close this window and refresh your bookings.",
        );
        return;
      }
      if (verifyOnly) {
        setVerifyOnly(false);
        setError(
          "No completed payment found. Review your card details before trying again.",
        );
        return;
      }
      if (!stripe || !card) return;
      checking = true;
      // Let Stripe place its bank authentication challenge above the checkout.
      const el = dialog.current;
      el?.close();
      el?.show();
      const result = await stripe
        .confirmCardPayment(intent.clientSecret, {
          payment_method: { card, billing_details: { name: name.trim() } },
        })
        .finally(() => {
          if (el?.isConnected) {
            el.close();
            el.showModal();
          }
        });
      if (result.error) {
        setVerifyOnly(
          result.error.type !== "card_error" &&
            result.error.type !== "validation_error",
        );
        setError(result.error.message || "Payment could not be completed.");
        return;
      }
      if (result.paymentIntent?.status !== "succeeded") {
        setVerifyOnly(true);
        setError(
          "Payment hasn’t been verified yet. Check the status before trying again.",
        );
        return;
      }
      const verified = await api.patch(
        "/bookings/mark-paid/" + b._id,
        {},
        { timeout: 22000 },
      );
      if (
        verified.data.data?.bookingId !== b._id ||
        !["paid", "confirmed"].includes(verified.data.data.status)
      )
        throw new Error();
      onSuccess();
    } catch {
      if (checking) {
        setVerifyOnly(true);
        setError(
          "We couldn’t verify the payment yet. Check its status before making another payment.",
        );
      } else {
        setError(
          "Checkout is unavailable. No card payment was submitted. Refresh your bookings and try again.",
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const unavailable = failed || providerError;
  return (
    <>
      {busy && (
        <div
          className="fixed inset-0 z-[201] bg-slate-950/60"
          aria-hidden="true"
        />
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          if (!lock.current) onClose();
        }}
        aria-labelledby="payment-title"
        className="fixed inset-0 z-[202] m-auto w-[min(94%,480px)] max-h-[94dvh] rounded-3xl p-5 sm:p-7 text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex justify-between items-center gap-3">
          <h2
            id="payment-title"
            className="flex gap-2 items-center font-extrabold text-xl tracking-tight"
          >
            <ShieldCheck className="text-blue-600" />
            Checkout
          </h2>
          <button
            aria-label="Close checkout"
            disabled={busy}
            className="rounded-full bg-slate-100 p-2.5"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="bg-slate-50 p-4 my-5 rounded-2xl">
          <p className="font-bold wrap-anywhere">{title(b)}</p>
          <p className="text-sm text-slate-600 mt-1">
            {travelers(b)} · #{b._id.slice(-8).toUpperCase()}
          </p>
          <div className="flex flex-wrap gap-2 justify-between items-center border-t border-slate-200 mt-4 pt-3 text-sm font-semibold">
            Total due{" "}
            <strong className="text-xl">{money(b.totalPrice)} USD</strong>
          </div>
        </div>
        {test && !preview && (
          <p className="text-amber-950 bg-amber-50 text-sm p-3 rounded-xl mb-4">
            <strong>Stripe test mode.</strong> Use test card details only. No
            real money is charged.
          </p>
        )}
        {preview ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-blue-50 border border-blue-100 p-4 text-blue-950">
              <div className="flex items-center gap-2 font-bold mb-2">
                <CreditCard size={19} />
                Checkout preview
              </div>
              <p className="text-sm leading-relaxed">
                Card payments aren’t configured for this preview. No payment has
                been taken and your booking remains pending.
              </p>
            </div>
            <button
              type="button"
              className="booking-btn w-full"
              onClick={onClose}
            >
              Back to bookings
            </button>
          </div>
        ) : unavailable ? (
          <p role="alert" className="text-rose-700">
            Card checkout couldn’t load. Close this window and try again later.
          </p>
        ) : (
          <form className="space-y-4" onSubmit={submit}>
            <label className="block text-sm font-semibold">
              Name on card
              <input
                autoComplete="cc-name"
                value={name}
                required
                minLength={2}
                disabled={busy || verifyOnly}
                onChange={(e) => setName(e.target.value)}
                className="block w-full border border-slate-300 rounded-xl mt-2 p-3 text-base font-normal"
              />
            </label>
            <div>
              <p className="text-sm font-semibold mb-2">Card details</p>
              <div className="rounded-xl p-3 border border-slate-300">
                {!ready && (
                  <span className="text-slate-500 text-sm">
                    Loading Stripe…
                  </span>
                )}
                <CardElement
                  options={{
                    disabled: busy || verifyOnly,
                    style: { base: { fontSize: "16px", color: "#0f172a" } },
                  }}
                  onReady={() => setReady(true)}
                  onChange={(event) => {
                    setComplete(event.complete);
                    if (!busy && !verifyOnly)
                      setError(event.error?.message || "");
                  }}
                />
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Stripe processes your card. Once paid, your trip will await
              confirmation.
            </p>
            {error && (
              <p
                role="alert"
                className="text-rose-800 text-sm bg-rose-50 rounded-xl p-3"
              >
                {error}
              </p>
            )}
            <button
              className="booking-btn w-full"
              disabled={
                busy ||
                (!verifyOnly &&
                  (!stripe || !complete || name.trim().length < 2))
              }
            >
              {busy ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Processing…
                </>
              ) : verifyOnly ? (
                "Check payment status"
              ) : (
                <>
                  <CreditCard size={18} />
                  Pay {money(b.totalPrice)} USD
                </>
              )}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}

export default function PaymentModal(props: Props) {
  const [provider, setProvider] = useState<Stripe | null>(null);
  const [failed, setFailed] = useState(!key);
  useEffect(() => {
    if (!key || preview) return;
    let active = true;
    stripeLoader ??= loadStripe(key);
    stripeLoader
      .then((value) => {
        if (!active) return;
        if (value) setProvider(value);
        else setFailed(true);
      })
      .catch(() => {
        stripeLoader = undefined;
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <Elements stripe={provider}>
      <Checkout {...props} providerError={failed} />
    </Elements>
  );
}

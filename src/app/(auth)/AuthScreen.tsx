"use client";

import { Suspense, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Shield,
  UserRound,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import api from "@/services/api";
import { useBookingReturn } from "./useBookingReturn";
import "./auth.css";

type Role = "USER" | "ADMIN";
type Credentials = { email: string; password: string };
type Props = { register?: boolean; demoAccount?: boolean };
type Field = "name" | "email" | "password";
type Values = Record<Field, string>;
const fields = [
  {
    id: "name",
    label: "Full name",
    placeholder: "Your full name",
    Icon: UserRound,
  },
  {
    id: "email",
    label: "Email address",
    placeholder: "you@example.com",
    Icon: Mail,
  },
  {
    id: "password",
    label: "Password",
    placeholder: "Your password",
    Icon: LockKeyhole,
  },
] as const;

function validate(id: Field, value: string, register: boolean) {
  if (id === "name") {
    if (!value.trim()) return "Enter your full name.";
    if (value.trim().length < 2)
      return "Use at least 2 characters for your name.";
  }
  if (id === "email") {
    if (!value.trim()) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))
      return "Enter an email address like name@example.com.";
  }
  if (id === "password") {
    if (!value) return "Enter your password.";
    if (register && value.length < 8) return "Use at least 8 characters.";
    if (register && new TextEncoder().encode(value).length > 72)
      return "Use a shorter password (72 bytes maximum).";
  }
  return "";
}

function Strength({ password }: { password: string }) {
  const level =
    password.length < 8
      ? 0
      : password.length < 10
        ? 1
        : !/[A-Z]/.test(password) || !/[0-9]/.test(password)
          ? 2
          : 3;
  const label = ["Too short", "Weak", "Fair", "Strong"][level];
  const color = [
    "bg-rose-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-emerald-600",
  ][level];
  return (
    <div
      id="password-hint"
      className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"
    >
      <span>At least 8 characters</span>
      {password && (
        <div className="flex gap-2 items-center" role="status">
          <div className="flex gap-1" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`rounded-full w-4 h-1.5 ${i <= level ? color : "bg-slate-200"}`}
              />
            ))}
          </div>
          <span className="font-semibold">
            <span className="sr-only">Password strength </span>
            {label}
          </span>
        </div>
      )}
    </div>
  );
}

function Scenery({ register }: { register: boolean }) {
  return (
    <div className="relative isolate overflow-hidden flex flex-col justify-end min-h-32 sm:min-h-40 lg:min-h-full p-5 sm:p-8 lg:p-11 xl:p-14 text-white bg-slate-900">
      <Image
        src={register ? "/thailand.jpg" : "/alps.jpg"}
        alt=""
        fill
        priority
        sizes="(min-width:1280px) 570px, (min-width:1024px) 46vw, 100vw"
        className="object-cover object-[65%_50%] -z-20"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950/85 via-slate-950/35 to-slate-950/10" />
      <div className="hidden lg:block mb-9">
        <p className="text-[clamp(2.75rem,4.2vw,4.1rem)] leading-[1.05] font-bold tracking-[-.05em]">
          {register ? "Your journey" : "Your next trip"}
          <br />
          <em className="font-normal text-sky-200">
            {register ? "starts here." : "awaits."}
          </em>
        </p>
        <p className="mt-5 max-w-sm leading-relaxed text-white/95">
          {register
            ? "Build a personal itinerary, find trips that fit your budget and manage your bookings."
            : "Pick up your travel plans, check your bookings or find somewhere new to explore."}
        </p>
      </div>
      <p className="inline-flex w-fit gap-2 items-center text-xs sm:text-sm font-semibold rounded-full px-3 py-2 border border-white/30 bg-slate-900/30 backdrop-blur-sm">
        <MapPin size={16} />
        {register ? "Krabi, Thailand" : "Italian Alps"}
      </p>
    </div>
  );
}

export default function AuthScreen(props: Props) {
  return (
    <Suspense
      fallback={
        <div role="status" className="pt-36 text-center">
          Loading…
        </div>
      }
    >
      <AccountForm {...props} />
    </Suspense>
  );
}

function AccountForm({ register = false, demoAccount }: Props) {
  const { destination, suffix } = useBookingReturn();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [values, setValues] = useState<Values>({
    name: "",
    email: "",
    password: "",
  });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [busy, setBusy] = useState<Role | "form" | null>(null);
  const lock = useRef(false);
  const notice = useRef<HTMLDivElement>(null);
  const activeFields = fields.filter(
    (field) => register || field.id !== "name",
  );
  const subtitle = suffix.includes("planner")
    ? "Continue to your AI planner with your saved draft."
    : suffix
      ? "Return to your trip to review your booking."
      : register
        ? "Plan your next adventure with a free account."
        : "Sign in to continue planning your next trip.";

  async function authenticate(
    credentials: Credentials | undefined,
    role?: Role,
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(role || "form");
    setError("");
    setVisible(false);
    setCaps(false);
    let registered = false;
    try {
      if (register) {
        await api.post(
          "/auth/register",
          { name: values.name.trim(), ...credentials },
          { timeout: 25000 },
        );
        registered = true;
      }
      const { data } = await api.post(
        role ? "/auth/demo" : "/auth/login",
        role ? { role } : credentials,
        {
          timeout: 25000,
        },
      );
      setAuth(data.data.user, data.data.token, data.data.isDemoAdmin === true);
      router.push(
        data.data.user.role === "ADMIN" ? "/admin/analytics" : destination,
      );
    } catch (err) {
      lock.current = false;
      setBusy(null);
      if (registered) {
        setCreated(true);
      } else if (isAxiosError(err) && !err.response) {
        setError(
          "We couldn’t reach GlobeTrek. Check your connection and try again.",
        );
      } else if (role) {
        setError("Demo sign-in is unavailable. Please try again later.");
      } else {
        const message = isAxiosError(err) ? err.response?.data?.message : null;
        setError(
          typeof message === "string" && message
            ? message
            : register
              ? "We couldn’t create your account. Please try again."
              : "Check your email and password and try again.",
        );
      }
      requestAnimationFrame(() => notice.current?.focus());
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setTouched({ name: true, email: true, password: true });
    const invalid = activeFields.find(({ id }) =>
      validate(id, values[id], register),
    );
    if (invalid) {
      event.currentTarget
        .querySelector<HTMLInputElement>("#" + invalid.id)
        ?.focus();
      return;
    }
    void authenticate({
      email: values.email.trim(),
      password: values.password,
    });
  }

  return (
    <div className="auth-page bg-slate-50 px-[4%] sm:px-[6%] pt-24 sm:pt-28 pb-14 sm:pb-20 min-h-screen flex items-center justify-center">
      <div className="w-full max-w-xl lg:max-w-[1160px] grid lg:grid-cols-[46%_54%] bg-white rounded-3xl lg:rounded-[2rem] overflow-hidden border border-slate-200/80 shadow-[0_20px_65px_-35px_rgba(15,45,90,.26)]">
        <Scenery register={register} />
        <section className="min-w-0 py-7 px-5 sm:p-10 lg:px-12 xl:px-16 lg:py-12 self-center">
          {created ? (
            <div ref={notice} tabIndex={-1} className="space-y-5">
              <CheckCircle2 size={40} className="text-emerald-600" />
              <h1>Account created</h1>
              <p className="text-slate-600">
                Automatic sign-in didn’t finish. Sign in with the email and
                password you just used.
              </p>
              <Link className="auth-primary" href={"/login" + suffix}>
                Sign in <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <>
              <p className="font-extrabold text-blue-700 text-xs tracking-[.16em] uppercase mb-3">
                GlobeTrek AI
              </p>
              <h1>{register ? "Create your account" : "Welcome back"}</h1>
              <p className="text-slate-600 mt-3 leading-relaxed text-sm sm:text-base">
                {subtitle}
              </p>

              <form
                noValidate
                onSubmit={submit}
                aria-busy={!!busy}
                className="my-6 space-y-5"
              >
                {activeFields.map(({ id, label, placeholder, Icon }) => {
                  const problem = touched[id]
                    ? validate(id, values[id], register)
                    : "";
                  const password = id === "password";
                  const help = [
                    problem ? id + "-error" : "",
                    password && register ? "password-hint" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <div key={id}>
                      <label
                        htmlFor={id}
                        className="block text-sm font-bold text-slate-800 mb-2"
                      >
                        {label}
                      </label>
                      <div className={`auth-input ${problem ? "invalid" : ""}`}>
                        <Icon
                          size={18}
                          className="shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                        <input
                          id={id}
                          name={id}
                          type={
                            password
                              ? visible
                                ? "text"
                                : "password"
                              : id === "email"
                                ? "email"
                                : "text"
                          }
                          autoComplete={
                            password
                              ? register
                                ? "new-password"
                                : "current-password"
                              : id === "email" && !register
                                ? "username"
                                : id
                          }
                          autoCapitalize={id === "name" ? "words" : "none"}
                          spellCheck={false}
                          required
                          disabled={!!busy}
                          placeholder={
                            password && register ? "New password" : placeholder
                          }
                          value={values[id]}
                          aria-invalid={!!problem}
                          aria-describedby={help || undefined}
                          onChange={(e) => {
                            setValues({ ...values, [id]: e.target.value });
                            setError("");
                          }}
                          onBlur={(event) => {
                            if (event.relatedTarget instanceof HTMLInputElement)
                              setTouched((prev) => ({ ...prev, [id]: true }));
                            if (password) setCaps(false);
                          }}
                          onKeyUp={(e) => {
                            if (password)
                              setCaps(e.getModifierState("CapsLock"));
                          }}
                          className="py-3.5 min-w-0 flex-1 outline-none placeholder:text-slate-400 text-base"
                        />
                        {password && (
                          <button
                            type="button"
                            aria-label={
                              visible ? "Hide password" : "Show password"
                            }
                            disabled={!!busy}
                            className="grid place-items-center size-11 text-slate-500 hover:text-blue-700 shrink-0 rounded-lg"
                            onClick={() => setVisible((v) => !v)}
                          >
                            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                          </button>
                        )}
                      </div>
                      {password && register && (
                        <Strength password={values.password} />
                      )}
                      {password && caps && (
                        <p
                          role="status"
                          className="mt-2 text-sm text-amber-800"
                        >
                          Caps Lock is on.
                        </p>
                      )}
                      {problem && (
                        <p
                          id={id + "-error"}
                          role="alert"
                          className="text-sm text-rose-700 mt-1.5"
                        >
                          {problem}
                        </p>
                      )}
                    </div>
                  );
                })}
                {error && (
                  <div
                    ref={notice}
                    tabIndex={-1}
                    role="alert"
                    className="text-sm text-rose-800 p-3 bg-rose-50 rounded-xl wrap-anywhere"
                  >
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={!!busy}
                  className="auth-primary"
                >
                  {busy === "form" ? (
                    <>
                      <Loader2 className="animate-spin" size={19} />
                      {register ? "Creating account…" : "Signing in…"}
                    </>
                  ) : (
                    <>
                      {register ? "Create account" : "Sign in"}
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
              <p className="text-center text-slate-600 text-sm leading-relaxed">
                {register ? "Already have an account? " : "New to GlobeTrek? "}
                <Link
                  className="text-blue-700 font-bold hover:underline"
                  href={(register ? "/login" : "/register") + suffix}
                >
                  {register ? "Sign in" : "Create an account"}
                </Link>
              </p>
              {demoAccount && (
                <div className="mt-7">
                  <p className="flex gap-3 items-center text-xs font-semibold text-slate-500 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">
                    Try a demo account
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3 mt-4">
                    {(["USER", "ADMIN"] as const).map((role) => {
                      const admin = role === "ADMIN";
                      const Icon =
                        busy === role ? Loader2 : admin ? Shield : UserRound;
                      return (
                        <button
                          key={role}
                          disabled={!!busy}
                          className="flex items-center gap-3 text-left border border-slate-200 hover:border-blue-400 hover:bg-blue-50 rounded-2xl p-3 transition-colors"
                          onClick={() => void authenticate(undefined, role)}
                        >
                          <Icon
                            size={19}
                            className={`shrink-0 text-blue-600 ${busy === role ? "animate-spin" : ""}`}
                          />
                          <span>
                            <strong className="text-sm block">
                              {admin ? "Demo Admin" : "Demo User"}
                            </strong>
                            <span className="block text-xs text-slate-500 mt-1">
                              {admin ? "Read-only access" : "Booking & payment"}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

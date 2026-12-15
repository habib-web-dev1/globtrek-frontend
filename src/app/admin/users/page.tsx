"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  Loader2,
  Search,
  Users,
  ShieldCheck,
  UserRound,
  CalendarDays,
  ChevronRight,
  Trash2,
  X,
  Copy,
  Check,
  UserSearch,
} from "lucide-react";
import api from "@/services/api";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { useAuthStore } from "@/store/authStore";
import "../items/catalog.css";
import {
  filterAccounts,
  initial,
  groups,
  canRemove,
  removeAccount,
  type Account,
} from "./directory";

const size = 12;
const labels = { ALL: "All accounts", USER: "Travelers", ADMIN: "Admins" };
const icons = { ALL: Users, USER: UserRound, ADMIN: ShieldCheck };
const field =
  "min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:outline-sky-600";
function joined(a: Account) {
  const date = new Date(a.createdAt);
  return isNaN(date.getTime())
    ? "Unknown"
    : date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}
function Avatar({ a }: { a: Account }) {
  const parts = a.name?.trim().split(/\s+/) ?? [];
  const initials =
    (parts[0]?.[0] || a.email?.[0] || "?") +
    (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "");
  const colors = [
    "bg-sky-100 text-sky-800",
    "bg-teal-100 text-teal-800",
    "bg-indigo-100 text-indigo-800",
    "bg-amber-100 text-amber-900",
  ];
  return (
    <span
      aria-hidden
      className={
        "grid size-12 shrink-0 place-items-center rounded-2xl text-sm font-bold " +
        (a.role === "ADMIN"
          ? "bg-slate-900 text-white"
          : colors[initials.charCodeAt(0) % colors.length])
      }
    >
      {initials.toUpperCase()}
    </span>
  );
}
function Badge({ a }: { a: Account }) {
  const admin = a.role === "ADMIN";
  const Icon = admin ? ShieldCheck : UserRound;
  return (
    <span
      className={
        "inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold " +
        (admin ? "bg-indigo-50 text-indigo-800" : "bg-sky-50 text-sky-800")
      }
    >
      <Icon size={14} />
      {admin ? "Admin" : "Traveler"}
    </span>
  );
}
export default function Page() {
  return (
    <ProtectedRoute requiredRole="ADMIN">
      <Directory />
    </ProtectedRoute>
  );
}
function Directory() {
  const { isDemoAdmin: demo, user } = useAuthStore();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [selected, select] = useState<Account>();
  useEffect(() => {
    const ctrl = new AbortController();
    api
      .get("/users", { signal: ctrl.signal })
      .then(({ data }) => {
        if (!Array.isArray(data.data)) throw Error();
        if (!ctrl.signal.aborted) setAccounts(data.data);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [revision]);
  function refresh() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    setRevision((v) => v + 1);
  }
  function change(values: Partial<typeof initial>) {
    setFilters({ ...filters, ...values });
    setPage(1);
  }
  const { role, search, sort, since, until } = filters;
  const results = filterAccounts(accounts, filters);
  const pages = Math.max(1, Math.ceil(results.length / size));
  const current = Math.min(page, pages);
  const offset = (current - 1) * size;
  function move(n: number) {
    setPage(n);
    document.getElementById("directory")?.scrollIntoView();
  }
  const invalid = !!(since && until && since > until);
  return (
    <main
      className={
        "min-h-screen bg-slate-50 pb-20 text-slate-900 " +
        (demo ? "pt-32" : "pt-24 sm:pt-28")
      }
    >
      <div className="mx-auto w-[92%] max-w-7xl sm:w-[88%]">
        <header className="relative isolate flex flex-wrap items-end justify-between gap-6 overflow-hidden rounded-3xl bg-slate-900 p-6 text-white sm:p-10">
          <Image
            src="/thailand.jpg"
            fill
            priority
            alt=""
            className="-z-20 object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/95 via-slate-950/70 to-slate-950/30" />
          <div>
            <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-200 hover:underline"
            >
              <ArrowLeft size={15} /> Admin dashboard
            </Link>
            <h1 className="mt-5 text-[clamp(2rem,4.6vw,4rem)] font-bold leading-tight tracking-tight">
              User{" "}
              <em className="font-serif font-normal text-sky-200">directory</em>
            </h1>
            <p className="mt-2 text-sm text-slate-200">
              {demo
                ? "Read-only preview · Explore traveler and admin profiles."
                : "Find travelers, review profiles and manage accounts."}
            </p>
          </div>
          <button className="catalog-btn" disabled={busy} onClick={refresh}>
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>
        {busy ? (
          <div role="status" className="flex justify-center gap-3 py-20">
            <Loader2 className="animate-spin text-sky-600" />
            Loading accounts…
          </div>
        ) : failed ? (
          <div
            role="alert"
            className="my-8 rounded-2xl bg-white p-10 text-center"
          >
            <p className="mb-4">Couldn’t load the directory.</p>
            <button className="catalog-btn" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <section
              aria-label="Filter by role"
              className="my-6 grid grid-cols-3 gap-2 sm:gap-5"
            >
              {groups.map((g) => {
                const Icon = icons[g];
                const active = role === g;
                return (
                  <button
                    key={g}
                    aria-pressed={active}
                    onClick={() => change({ role: g })}
                    className={
                      "flex cursor-pointer flex-col items-center gap-2 rounded-2xl border px-1 py-4 shadow-xs transition sm:flex-row sm:gap-3 sm:p-5 " +
                      (active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white hover:border-sky-500")
                    }
                  >
                    <span
                      className={
                        "rounded-xl p-2.5 " +
                        (active
                          ? "bg-white/10 text-sky-200"
                          : "bg-sky-50 text-sky-700")
                      }
                    >
                      <Icon size={19} />
                    </span>
                    <span className="text-xs font-semibold sm:text-sm">
                      {labels[g]}
                    </span>
                    <strong className="text-2xl tracking-tight sm:ml-auto">
                      {g === "ALL"
                        ? accounts.length
                        : accounts.filter((a) => a.role === g).length}
                    </strong>
                  </button>
                );
              })}
            </section>
            {notice && (
              <div
                role="status"
                className="mb-4 flex justify-between gap-2 rounded-xl bg-emerald-100 p-4 text-sm text-emerald-900"
              >
                {notice}
                <button onClick={() => setNotice("")}>Dismiss</button>
              </div>
            )}
            <section
              id="directory"
              className="scroll-mt-32 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-[1fr_auto_auto_auto]">
                <label className="relative flex min-w-0 flex-col gap-2 text-xs font-semibold text-slate-600">
                  Search users
                  <Search
                    className="absolute bottom-3 left-3 text-slate-400"
                    size={18}
                  />
                  <input
                    type="search"
                    placeholder="Name, email or ID"
                    value={search}
                    onChange={(e) => change({ search: e.target.value })}
                    className={field + " pl-10! font-normal"}
                  />
                </label>
                <label className="flex min-w-0 flex-col gap-2 text-xs font-semibold text-slate-600">
                  Sort by
                  <select
                    value={sort}
                    onChange={(e) => change({ sort: e.target.value })}
                    className={field + " font-normal"}
                  >
                    <option value="new">Newest first</option>
                    <option value="old">Oldest first</option>
                    <option value="az">Name A–Z</option>
                    <option value="za">Name Z–A</option>
                  </select>
                </label>
                {(["since", "until"] as const).map((k) => (
                  <label
                    key={k}
                    className="flex min-w-0 flex-col gap-2 text-xs font-semibold text-slate-600"
                  >
                    {k === "since" ? "Joined from" : "Joined through"}
                    <input
                      type="date"
                      className={field + " w-full font-normal"}
                      aria-invalid={invalid}
                      value={filters[k]}
                      onChange={(e) => change({ [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-sm">
                <span aria-live="polite" className="font-semibold">
                  {invalid
                    ? "Choose an end date on or after the start date."
                    : results.length +
                      " matching account" +
                      (results.length === 1 ? "" : "s")}
                </span>
                {(search ||
                  since ||
                  until ||
                  role !== "ALL" ||
                  sort !== "new") && (
                  <button
                    className="font-semibold text-sky-700 hover:underline"
                    onClick={() => change(initial)}
                  >
                    Reset filters
                  </button>
                )}
              </div>
              {!results.length && !invalid && (
                <div className="px-4 py-14 text-center text-slate-500">
                  <UserSearch className="mx-auto mb-3 text-sky-700" size={32} />
                  {accounts.length
                    ? "No accounts match these filters."
                    : "No accounts yet."}
                </div>
              )}
              {results.slice(offset, offset + size).map((a) => (
                <button
                  key={a._id}
                  onClick={() => select(a)}
                  className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-3 border-t border-slate-100 p-4 text-left transition hover:bg-sky-50/60 focus-visible:outline-offset-[-3px] sm:p-6 md:grid-cols-[1fr_7rem_9rem_auto]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar a={a} />
                    <span className="min-w-0 wrap-anywhere">
                      <strong className="block">
                        {a.name || "Unnamed user"}
                        {a._id === user?._id && (
                          <span className="ml-2 text-xs text-sky-700">You</span>
                        )}
                      </strong>
                      <span className="text-sm text-slate-500">{a.email}</span>
                    </span>
                  </span>
                  <span className="col-start-1 row-start-2 md:col-auto md:row-auto">
                    <Badge a={a} />
                  </span>
                  <span className="col-start-1 row-start-3 flex items-center gap-1.5 text-xs text-slate-500 md:col-auto md:row-auto">
                    <CalendarDays size={14} />
                    Joined {joined(a)}
                  </span>
                  <span className="col-start-2 row-start-1 flex items-center gap-1 text-sm font-semibold text-sky-700 md:col-auto md:row-auto">
                    <span className="hidden lg:inline">View profile</span>
                    <ChevronRight size={17} />
                  </span>
                </button>
              ))}
              {pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4 text-sm">
                  <button
                    className="catalog-btn"
                    disabled={current === 1}
                    onClick={() => move(current - 1)}
                  >
                    Previous
                  </button>
                  Page {current} of {pages}
                  <button
                    className="catalog-btn"
                    disabled={current === pages}
                    onClick={() => move(current + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          </>
        )}
        {selected && (
          <Profile
            a={selected}
            close={() => select(undefined)}
            removed={() => {
              setAccounts((old) => old.filter((a) => a._id !== selected._id));
              setNotice("Account deleted.");
              select(undefined);
            }}
          />
        )}
      </div>
    </main>
  );
}
function Profile({
  a,
  close,
  removed,
}: {
  a: Account;
  close: () => void;
  removed: () => void;
}) {
  const { isDemoAdmin: demo, user } = useAuthStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  function dismiss() {
    if (busy) return;
    setError("");
    if (confirm) setConfirm(false);
    else close();
  }
  async function remove() {
    if (!confirm || busy) return;
    setBusy(true);
    setError("");
    try {
      await removeAccount(api, a, demo, user?._id);
      removed();
    } catch {
      setError(
        "Couldn’t verify deletion. Refresh the directory to check the account.",
      );
      setBusy(false);
    }
  }
  async function copy(value: string) {
    setError("");
    setCopied("");
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
    } catch {
      setError("Copy unavailable. Select the text to copy it manually.");
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="profile-name"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      className="catalog-editor m-auto max-h-[92dvh] w-[min(94%,480px)] rounded-3xl text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-center justify-between">
          <Badge a={a} />
          <button
            className="catalog-icon"
            disabled={busy}
            aria-label="Close profile"
            onClick={dismiss}
          >
            <X size={17} />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <Avatar a={a} />
          <div>
            <h2 id="profile-name" className="text-xl font-bold wrap-anywhere">
              {a.name}
            </h2>
            <p className="text-sm text-slate-500">Joined {joined(a)}</p>
          </div>
        </div>
        <dl className="space-y-4 rounded-2xl bg-slate-50 p-4">
          {[
            ["Email", a.email],
            ["Account ID", a._id],
          ].map(([title, value]) => (
            <div key={title}>
              <dt className="text-xs font-semibold text-slate-500">{title}</dt>
              <dd className="flex items-center justify-between gap-2 text-sm wrap-anywhere">
                {value}
                <button
                  disabled={busy}
                  aria-label={"Copy " + title}
                  onClick={() => copy(value)}
                  className="catalog-icon shrink-0"
                >
                  {copied === value ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </dd>
            </div>
          ))}
        </dl>
        {copied && (
          <p role="status" className="text-sm text-emerald-700">
            Copied to clipboard.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        {!canRemove(a, demo, user?._id) ? (
          <p className="text-sm text-slate-500">
            {demo
              ? "Demo admin · Read only"
              : "Administrator accounts are protected here."}
          </p>
        ) : confirm ? (
          <>
            <p role="alert" className="text-sm font-semibold text-rose-800">
              Permanently delete this account? This cannot be undone. Existing
              bookings will remain.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button className="catalog-btn" disabled={busy} onClick={dismiss}>
                Go back
              </button>
              <button
                className="catalog-btn danger"
                disabled={busy}
                onClick={remove}
              >
                {busy ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </>
        ) : (
          <button
            className="catalog-btn"
            onClick={() => {
              setError("");
              setCopied("");
              setConfirm(true);
            }}
          >
            <Trash2 size={16} className="text-rose-600" />
            Delete account
          </button>
        )}
      </div>
    </dialog>
  );
}

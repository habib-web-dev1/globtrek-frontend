"use client";

import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, PenLine, X } from "lucide-react";
import { useAuthStore, type AuthUser } from "@/store/authStore";
import api from "@/services/api";

export default function ProfileForm({ user }: { user: AuthUser }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(user.name);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const updateName = useAuthStore((state) => state.updateName);
  const saving = status === "saving";
  const invalid = name.trim().length < 2;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving || invalid || name.trim() === user.name) return;
    setStatus("saving");
    try {
      const { data } = await api.patch(
        "/users/me",
        { name: name.trim() },
        { timeout: 18000 },
      );
      if (!data.success || typeof data.data?.name !== "string")
        throw new Error();
      if (useAuthStore.getState().user?._id !== user._id) return;
      updateName(data.data.name);
      setName(data.data.name);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button
        className="dash-action border border-white/50 bg-slate-950/30 hover:bg-slate-950/50 backdrop-blur-sm"
        aria-haspopup="dialog"
        onClick={() => {
          setName(user.name);
          setStatus("idle");
          dialog.current?.showModal();
        }}
      >
        <PenLine size={16} />
        Edit profile
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="profile-title"
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        className="m-auto w-[min(92%,460px)] max-h-[90dvh] rounded-3xl text-slate-900 backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={save} className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="profile-title"
              className="text-2xl font-extrabold tracking-tight"
            >
              Edit profile
            </h2>
            <button
              type="button"
              aria-label="Close profile"
              className="bg-slate-100 rounded-full p-2.5"
              disabled={saving}
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          <div>
            <label htmlFor="profile-name" className="text-sm font-bold">
              Full name
            </label>
            <input
              id="profile-name"
              autoComplete="name"
              className="mt-2 w-full border border-slate-300 rounded-xl p-3.5"
              value={name}
              disabled={saving}
              required
              aria-invalid={invalid}
              onChange={(e) => {
                setName(e.target.value);
                setStatus("idle");
              }}
            />
            {invalid && (
              <p role="alert" className="text-rose-700 text-sm mt-2">
                Use at least two characters.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="profile-email" className="text-sm font-bold">
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              readOnly
              className="mt-2 w-full bg-slate-100 text-slate-600 p-3.5 rounded-xl"
            />
            <p className="mt-2 text-sm text-slate-500">
              Your sign-in email can’t be changed here.
            </p>
          </div>
          {status === "error" && (
            <p role="alert" className="text-rose-700 text-sm">
              We couldn’t save your name. Please try again.
            </p>
          )}
          {status === "saved" && (
            <p
              role="status"
              className="flex items-center gap-2 text-emerald-700"
            >
              <CheckCircle2 size={18} />
              Profile updated.
            </p>
          )}
          <button
            disabled={saving || invalid || user.name === name.trim()}
            className="dash-action bg-blue-600 text-white w-full disabled:opacity-50 hover:bg-blue-700"
          >
            {saving && <Loader2 size={18} className="animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </dialog>
    </>
  );
}

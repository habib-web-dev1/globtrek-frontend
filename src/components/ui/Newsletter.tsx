"use client";
import { useState, type FormEvent } from "react";
import api from "@/services/api";

export default function Newsletter() {
  const [status, setStatus] = useState("idle");
  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    setStatus("pending");
    try {
      const { data } = await api.post(
        "/newsletter",
        { email },
        { timeout: 15000 },
      );
      if (!data.success) throw new Error();
      form.reset();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }
  return (
    <section className="bg-blue-50 py-16">
      <div className="frame flex flex-col lg:flex-row gap-7 justify-between lg:items-center">
        <div>
          <p className="kicker">GlobeTrek newsletter</p>
          <h2>Travel ideas in your inbox</h2>
        </div>
        <form onSubmit={subscribe} className="lg:w-2/5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              required
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              placeholder="Your email address"
              aria-label="Email address"
              className="min-w-0 flex-1 rounded-xl border border-blue-100 bg-white p-4"
            />
            <button
              disabled={status === "pending"}
              className="rounded-xl bg-blue-600 px-6 py-4 font-bold text-white hover:bg-blue-700 cursor-pointer"
            >
              {status === "pending" ? "Saving…" : "Subscribe"}
            </button>
          </div>
          <p role="status" className="mt-2 text-sm">
            {status === "done"
              ? "You’re on the list!"
              : status === "error"
                ? "We couldn’t save your email. Please try again."
                : ""}
          </p>
        </form>
      </div>
    </section>
  );
}

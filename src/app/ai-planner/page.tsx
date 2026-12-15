"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { isAxiosError } from "axios";
import {
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Compass,
  Heart,
  Landmark,
  Loader2,
  MapPinned,
  Mountain,
  RotateCcw,
  Sparkles,
  Square,
  Trees,
  Wallet,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import api from "@/services/api";
import TripForm, { buildPrompt, initialTrip, type Trip } from "./TripForm";
import { isGuide, outline } from "./outline";
import Reply from "./Reply";
import "./planner.css";

type Turn = {
  prompt: string;
  reply?: string;
  guide?: boolean;
  template?: boolean;
  sent: number;
  error?: string;
};
type Draft = { trip: Trip; input: string };
const suggestions = [
  [Heart, "Honeymoon ideas", "Best destinations for a honeymoon in April?"],
  [Mountain, "Adventure for less", "Plan a 7-day adventure trip under $1500"],
  [Compass, "Solo travel", "What are the safest countries for solo travel?"],
  [Landmark, "Culture in Asia", "Top cultural experiences in Southeast Asia"],
  [Wallet, "Europe on a budget", "Budget-friendly European cities to visit"],
  [Trees, "Japan in bloom", "Best time to visit Japan for cherry blossoms"],
] as const;
const draftKey = "globetrek:planner-draft";
const subscribe = () => () => {};
const loading = (
  <div className="pt-40 text-center" role="status">
    Loading your planner…
  </div>
);

export default function AIPlanner() {
  return (
    <Suspense fallback={loading}>
      <PlannerEntry />
    </Suspense>
  );
}

function PlannerEntry() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const params = useSearchParams();
  const { user, token } = useAuthStore();
  const place = params.get("destination")?.slice(0, 140) || "";
  if (!ready) return loading;
  return (
    <Planner
      key={(token ? user?.email : "guest") + ":" + place}
      place={place}
      resume={params.get("resume") === "1"}
      name={user?.name}
      signedIn={!!token}
    />
  );
}

function readDraft(place: string, resume: boolean): Draft {
  if (resume) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (
        typeof saved?.input === "string" &&
        Array.isArray(saved?.trip?.interests)
      )
        return saved;
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
  }
  return { trip: initialTrip(place), input: "" };
}

function Planner({
  place,
  resume,
  name,
  signedIn,
}: {
  place: string;
  resume: boolean;
  name?: string;
  signedIn: boolean;
}) {
  const [draft] = useState(() => readDraft(place, resume));
  const [trip, setTrip] = useState(draft.trip);
  const [input, setInput] = useState(draft.input);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const chat = useRef<HTMLElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const last = turns.at(-1);

  useEffect(() => {
    if (resume) {
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
    }
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [resume]);

  useEffect(() => {
    const container = feed.current;
    if (!container || !latest.current) return;
    container.scrollTop = latest.current.offsetTop - 12;
  }, [turns]);

  function edit(value: string) {
    setInput(value);
    setExpanded(false);
    requestAnimationFrame(() => {
      composer.current?.focus({ preventScroll: true });
      composer.current?.scrollIntoView({ block: "nearest" });
    });
  }

  function saveDraft(e: React.MouseEvent) {
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          trip,
          input: input || (last?.error ? last.prompt : ""),
        }),
      );
    } catch {
      if (!storageError) {
        e.preventDefault();
        setStorageError(true);
      }
    }
  }

  async function send(prompt = input.trim(), retry = false) {
    if (!signedIn || !prompt || request.current) return;
    const prior = retry ? turns.slice(0, -1) : turns;
    const history = prior
      .filter((t) => t.reply && !t.guide)
      .slice(-5)
      .flatMap((t) => [
        { role: "user", content: t.prompt },
        { role: "assistant", content: t.reply!.slice(0, 6000) },
      ]);
    const controller = new AbortController();
    request.current = controller;
    const turn = { prompt, sent: Date.now() };
    const template = prompt === buildPrompt(trip) ? outline(trip) : undefined;
    setTurns([...prior, turn]);
    if (!retry) setInput("");
    setBusy(true);
    requestAnimationFrame(() =>
      chat.current?.scrollIntoView({ block: "nearest" }),
    );
    try {
      const { data } = await api.post(
        "/ai/chat",
        { prompt, history },
        { signal: controller.signal, timeout: 60000 },
      );
      if (typeof data.data !== "string" || !data.data.trim())
        throw new Error("Empty reply");
      const guide = isGuide(data.data, data.source);
      if (!controller.signal.aborted)
        setTurns([
          ...prior,
          {
            ...turn,
            reply: guide && template ? template : data.data,
            guide,
            template: guide && !!template,
          },
        ]);
    } catch (err) {
      if (controller.signal.aborted) return;
      const status = isAxiosError(err) ? err.response?.status : undefined;
      const error =
        status === 401 || status === 403
          ? "Please sign in again to continue."
          : status === 429
            ? "The planner is busy. Try again in a moment."
            : "We couldn’t get a reply. Check your connection or try again.";
      setTurns([
        ...prior,
        template && !status
          ? { ...turn, reply: template, guide: true, template: true }
          : { ...turn, error },
      ]);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  function stop() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setTurns((prev) =>
      prev.map((t, i) =>
        i === prev.length - 1 ? { ...t, error: "Request stopped." } : t,
      ),
    );
  }

  function clear() {
    request.current?.abort();
    request.current = null;
    setTurns([]);
    setInput("");
    setBusy(false);
    setTrip(initialTrip(""));
    resetDialog.current?.close();
  }

  return (
    <div className="planner min-h-screen bg-slate-50 pb-16 pt-24 sm:pt-28">
      <div className="mx-auto w-[92%] sm:w-[88%] max-w-7xl">
        <header className="relative isolate rounded-3xl overflow-hidden px-6 py-9 sm:px-11 sm:py-11 bg-slate-900 text-white">
          <Image
            src="/kyoto.jpg"
            alt=""
            fill
            priority
            sizes="(min-width:1455px) 1280px, 92vw"
            className="object-cover object-[60%_47%] -z-20"
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-r from-slate-950/90 via-slate-950/55 to-slate-950/15" />
          <p className="inline-flex items-center gap-2 text-sky-200 text-xs uppercase tracking-[.18em] font-extrabold">
            <Sparkles size={16} /> AI trip planner
          </p>
          <h1 className="text-[clamp(2.55rem,5vw,4.5rem)] font-bold tracking-[-.05em] leading-[1.05] mt-3">
            Where to <em className="text-sky-200 font-normal">next?</em>
          </h1>
          <p className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed">
            Build a day-by-day itinerary or ask about places, prices and the
            best time to go.
          </p>
        </header>
        <div className="grid lg:grid-cols-[minmax(300px,31%)_minmax(0,1fr)] gap-5 sm:gap-6 mt-5 sm:mt-7 items-start">
          <aside className="panel p-5 sm:p-6 min-w-0">
            <button
              className="lg:hidden flex items-center gap-2 font-bold w-full text-left"
              aria-expanded={expanded}
              aria-controls="preferences"
              onClick={() => setExpanded(!expanded)}
            >
              <MapPinned className="text-blue-600 shrink-0" size={20} />
              <span className="truncate">
                {trip.place || "Trip details"} · {trip.days || "–"} days
              </span>
              <ChevronDown
                className={`ml-auto shrink-0 ${expanded ? "rotate-180" : ""}`}
                size={19}
              />
            </button>
            <h2 className="hidden lg:flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <MapPinned size={21} className="text-blue-600" />
              Trip details
            </h2>
            <div
              id="preferences"
              className={expanded ? "block" : "hidden lg:block"}
            >
              <p className="text-sm text-slate-600 mt-2 mb-6">
                Fill in what you know, then edit the request before sending.
              </p>
              <TripForm
                trip={trip}
                onChange={setTrip}
                onDraft={() => edit(buildPrompt(trip))}
              />
              {trip.place.trim() && (
                <Link
                  className="mt-4 flex items-center gap-1 justify-center text-sm text-blue-700 font-bold"
                  href={`/destinations?searchTerm=${encodeURIComponent(trip.place.trim().split(",")[0])}`}
                >
                  Find matching trips <ArrowUpRight size={16} />
                </Link>
              )}
            </div>
          </aside>

          <section
            ref={chat}
            aria-label="Travel chat"
            className="panel chatbox min-w-0 flex flex-col overflow-hidden scroll-mt-24"
            data-active={!!turns.length}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-4 sm:px-6 border-b border-slate-100">
              <h2 className="flex items-center gap-2 font-extrabold tracking-tight">
                <span className="rounded-xl p-2.5 bg-blue-600 text-white">
                  <Sparkles size={18} />
                </span>
                GlobeTrek AI
              </h2>
              <button
                aria-label="Clear chat and trip details"
                title="Start over"
                className="flex gap-1.5 items-center p-2 text-sm text-slate-600 font-semibold hover:text-blue-700"
                onClick={() => resetDialog.current?.showModal()}
              >
                <RotateCcw size={17} />
                <span className="hidden sm:inline">Start over</span>
              </button>
            </div>
            <div
              ref={feed}
              role="log"
              aria-label="Conversation"
              className="conversation min-h-0 flex-1 overflow-y-auto relative p-4 sm:p-6 space-y-7"
            >
              {!turns.length && (
                <div className="sm:px-2 py-2 sm:py-4">
                  <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight wrap-anywhere">
                    {name ? "Hi, " + name.split(" ")[0] + ". " : ""}Let’s plan
                    your trip.
                  </h3>
                  <p className="text-slate-600 leading-relaxed mt-3 mb-6 wrap-anywhere">
                    {trip.place
                      ? "Tell me what you’d like to do in " +
                        trip.place +
                        ", or use Trip details to draft an itinerary request."
                      : "Start with a question, use your trip details or try one of these ideas."}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {suggestions.map(([Icon, label, text]) => (
                      <button
                        key={label}
                        title={text}
                        className="flex gap-2.5 items-center text-left border border-slate-200 rounded-2xl hover:bg-blue-50 hover:border-blue-300 p-3 text-sm font-semibold transition-colors"
                        onClick={() => edit(text)}
                      >
                        <Icon className="text-blue-600 shrink-0" size={18} />
                        {label}
                        <ArrowUpRight
                          className="text-slate-400 ml-auto shrink-0"
                          size={16}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {turns.map((turn, index) => (
                <div
                  key={turn.sent}
                  ref={index === turns.length - 1 ? latest : null}
                  className="space-y-5 text-sm sm:text-base wrap-anywhere"
                >
                  <div className="ml-auto max-w-[92%] w-fit">
                    <div className="bg-blue-600 text-white rounded-2xl rounded-br-md px-4 py-3 whitespace-pre-wrap">
                      {turn.prompt}
                    </div>
                    <p className="text-right text-xs text-slate-500 mt-1.5">
                      {new Date(turn.sent).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {turn.reply && (
                    <div>
                      <p className="flex items-center gap-2 mb-2 text-blue-700 text-sm font-bold">
                        <Sparkles size={16} />
                        {turn.template
                          ? "Trip outline"
                          : turn.guide
                            ? "General travel guide"
                            : "GlobeTrek AI"}
                      </p>
                      {turn.guide && (
                        <p className="text-sm text-slate-600 mb-3">
                          {turn.template
                            ? "AI is unavailable. Here’s a starting point based on your form."
                            : "AI is unavailable. These general tips may not match your trip."}
                        </p>
                      )}
                      <Reply text={turn.reply} />
                    </div>
                  )}
                  {turn.error && (
                    <p role="alert" className="text-sm text-slate-700">
                      {turn.error}
                    </p>
                  )}
                  {index === turns.length - 1 && (turn.error || turn.guide) && (
                    <div className="flex flex-wrap gap-4 text-blue-700 font-bold text-sm">
                      <button onClick={() => send(turn.prompt, true)}>
                        Try again
                      </button>
                      <button onClick={() => edit(turn.prompt)}>
                        Edit request
                      </button>
                      {turn.error?.includes("sign in") && (
                        <Link href="/login?from=planner" onClick={saveDraft}>
                          Sign in
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {busy && (
                <div
                  role="status"
                  className="flex items-center gap-2 text-blue-700 text-sm"
                >
                  <Loader2 className="animate-spin" size={17} />
                  Planning your reply…
                </div>
              )}
            </div>

            <div className="p-4 sm:px-6 sm:pb-5 bg-white border-t border-slate-100">
              {last?.reply && !last.guide && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {["Lower the budget", "Slow the pace", "Add local food"].map(
                    (text) => (
                      <button
                        className="text-blue-700 font-semibold text-xs bg-blue-50 rounded-full px-3 py-2"
                        key={text}
                        onClick={() => edit(text)}
                      >
                        {text}
                      </button>
                    ),
                  )}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy) void send();
                }}
                className="flex items-end p-2 gap-2 bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100"
              >
                <textarea
                  aria-label="Message"
                  rows={1}
                  maxLength={4000}
                  ref={composer}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      signedIn &&
                      !busy
                    ) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={last ? "Ask a follow-up…" : "Ask about a trip…"}
                  className="min-w-0 flex-1 resize-none p-2.5 text-base focus-visible:outline-none!"
                />
                {busy ? (
                  <button
                    type="button"
                    aria-label="Stop response"
                    className="bg-slate-900 rounded-xl p-3 text-white"
                    onClick={stop}
                  >
                    <Square size={20} fill="currentColor" />
                  </button>
                ) : signedIn ? (
                  <button
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="bg-blue-600 rounded-xl p-3 text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    <ArrowUp size={20} />
                  </button>
                ) : (
                  <Link
                    href="/login?from=planner"
                    aria-label="Sign in to chat"
                    onClick={saveDraft}
                    className="bg-blue-600 text-white flex items-center gap-2 font-bold text-sm rounded-xl p-3 hover:bg-blue-700"
                  >
                    <span className="hidden sm:inline">Sign in to chat</span>
                    <ArrowUpRight size={18} />
                  </Link>
                )}
              </form>
              {!signedIn && (
                <p className="text-center text-sm text-slate-600 mt-3">
                  <Link
                    href="/login?from=planner"
                    onClick={saveDraft}
                    className="font-semibold text-blue-700"
                  >
                    Sign in
                  </Link>{" "}
                  or{" "}
                  <Link
                    href="/register?from=planner"
                    onClick={saveDraft}
                    className="font-semibold text-blue-700"
                  >
                    create an account
                  </Link>{" "}
                  to send your draft.
                </p>
              )}
              {storageError && (
                <p role="alert">
                  Draft storage is disabled. Copy your draft before continuing.
                </p>
              )}
              <p className="text-center text-xs text-slate-500 mt-3">
                AI can make mistakes. Verify prices, dates and travel
                requirements.
              </p>
            </div>
          </section>
        </div>
        <dialog
          ref={resetDialog}
          aria-labelledby="clear-title"
          className="m-auto p-6 rounded-3xl w-[min(92%,400px)] backdrop:bg-slate-950/50"
        >
          <div className="flex justify-between gap-3">
            <h2 id="clear-title" className="text-xl font-bold">
              Start over?
            </h2>
            <button
              aria-label="Close"
              onClick={() => resetDialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <p className="text-slate-600 mt-3">
            This will clear your conversation, draft and trip details.
          </p>
          <div className="flex gap-5 justify-end mt-6 font-bold">
            <button onClick={() => resetDialog.current?.close()}>Cancel</button>
            <button
              className="bg-blue-600 text-white rounded-xl px-5 py-3"
              onClick={clear}
            >
              Clear chat
            </button>
          </div>
        </dialog>
      </div>
    </div>
  );
}

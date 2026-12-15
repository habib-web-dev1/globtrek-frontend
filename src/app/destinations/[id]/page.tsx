"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  MapPin,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import api from "@/services/api";
import BookingSidebar from "@/components/ui/BookingSidebar";
import type { Destination } from "@/components/ui/DestinationCard";
import "./details.css";

type Trip = Destination & {
  description: string;
  tags?: string[];
  isDeleted?: boolean;
};
type Review = {
  _id: string;
  userId?: { name?: string };
  rating: number;
  comment: string;
  createdAt: string;
};

function Loading() {
  return (
    <div role="status" className="w-[90%] max-w-7xl mx-auto pt-32 pb-20">
      <span className="sr-only">Loading destination</span>
      <div className="rounded-3xl h-[45vh] motion-safe:animate-pulse bg-slate-200" />
      <div className="mt-8 w-2/3 h-8 rounded-full bg-slate-100" />
    </div>
  );
}

export default function DestinationDetails() {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense fallback={<Loading />}>
      <Detail key={id} id={id} />
    </Suspense>
  );
}

function Detail({ id }: { id: string }) {
  const params = useSearchParams();
  const [retry, setRetry] = useState(0);
  const [item, setItem] = useState<Trip | null>(null);
  const [failure, setFailure] = useState<"missing" | "network" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/items/" + encodeURIComponent(id), {
        signal: controller.signal,
        timeout: 18000,
      })
      .then(({ data }) => {
        if (!data.data?._id || data.data.isDeleted) setFailure("missing");
        else setItem(data.data);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setFailure(
            isAxiosError(err) && [400, 404].includes(err.response?.status ?? 0)
              ? "missing"
              : "network",
          );
      });
    return () => controller.abort();
  }, [id, retry]);

  if (failure)
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-5 text-center px-6">
        <h1 className="text-3xl font-bold">
          {failure === "missing"
            ? "This trip is no longer listed"
            : "We couldn’t load this trip"}
        </h1>
        {failure === "network" && (
          <button
            className="text-blue-700 font-bold cursor-pointer"
            onClick={() => {
              setFailure(null);
              setRetry((n) => n + 1);
            }}
          >
            Try again
          </button>
        )}
        <Link href="/destinations" className="underline">
          Explore destinations
        </Link>
      </div>
    );
  if (!item) return <Loading />;

  return (
    <article className="trip-detail mx-auto w-[92%] sm:w-[88%] max-w-7xl pt-24 sm:pt-28 pb-20">
      <Gallery item={item} />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,34%)] gap-x-12 xl:gap-x-20 gap-y-8 mt-8 sm:mt-11">
        <section className="min-w-0">
          <p className="trip-label">Overview</p>
          <h2>About this trip</h2>
          <p className="mt-4 text-slate-600 sm:text-lg leading-relaxed whitespace-pre-line wrap-anywhere">
            {item.description}
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            {[...new Set(item.tags)].map((tag) => (
              <Link
                key={tag}
                href={`/destinations?searchTerm=${encodeURIComponent(tag)}`}
                className="bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-full px-4 py-2 text-sm font-semibold capitalize wrap-anywhere"
              >
                {tag}
              </Link>
            ))}
          </div>
        </section>
        <aside
          id="booking"
          className="lg:col-start-2 lg:row-start-1 lg:row-span-2 min-w-0 scroll-mt-28"
        >
          <BookingSidebar
            item={item}
            initialQuantity={Number(params.get("travelers"))}
          />
        </aside>
        <div className="min-w-0 space-y-9">
          <Feedback id={item._id} location={item.location} />
          <Link
            href={`/destinations?category=${encodeURIComponent(item.category)}`}
            className="inline-flex items-center gap-2 text-blue-700 font-bold hover:underline"
          >
            More {item.category} trips <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Gallery({ item }: { item: Trip }) {
  const [failed, setFailed] = useState<string[]>([]);
  const images = [...new Set(item.images || [])].filter(
    (src) => src && !failed.includes(src),
  );
  const [index, setIndex] = useState(0);
  const current = index % Math.max(1, images.length);
  const src = images[current];
  const dialog = useRef<HTMLDialogElement>(null);
  const move = (offset: number) =>
    setIndex((current + offset + images.length) % images.length);
  const controls = images.length > 1 && (
    <div className="flex items-center gap-2">
      <button
        aria-label="Previous photo"
        className="glass"
        onClick={() => move(-1)}
      >
        <ChevronLeft size={20} />
      </button>
      <span aria-live="polite" className="text-sm font-bold">
        {current + 1} / {images.length}
      </span>
      <button aria-label="Next photo" className="glass" onClick={() => move(1)}>
        <ChevronRight size={20} />
      </button>
    </div>
  );

  return (
    <header className="relative isolate overflow-hidden bg-slate-900 rounded-3xl text-white min-h-[clamp(365px,48svh,560px)] flex flex-col justify-between gap-16 p-5 sm:p-9 lg:p-11">
      {/* Catalog photos can come from different image providers. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src || "cover"}
        src={src || "/alps.jpg"}
        alt={src ? item.location : ""}
        fetchPriority="high"
        onError={() => {
          if (src) setFailed((previous) => [...previous, src]);
        }}
        className="absolute inset-0 size-full object-cover -z-20"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-slate-950/95 via-slate-950/25 to-slate-950/25" />
      <div className="flex justify-between items-center gap-2">
        <Link
          href="/destinations"
          className="glass px-4 gap-2 text-sm font-semibold"
        >
          <ArrowLeft size={17} /> All destinations
        </Link>
        {src ? (
          <button
            className="glass"
            aria-label="Expand photo"
            onClick={() => dialog.current?.showModal()}
          >
            <Expand size={19} />
          </button>
        ) : (
          <span className="text-xs bg-black/60 rounded-full px-3 py-2">
            Cover photo
          </span>
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-4 items-end">
        <div className="min-w-0 max-w-4xl">
          <span className="inline-block font-bold text-xs uppercase tracking-[.14em] text-slate-900 bg-sky-100 rounded-full py-2 px-4">
            {item.category}
          </span>
          <h1 className="font-bold text-[clamp(2rem,4.7vw,4.4rem)] tracking-[-.045em] leading-[1.09] mt-4 mb-5 wrap-anywhere">
            {item.title}
          </h1>
          <div className="flex items-center gap-x-5 gap-y-2 flex-wrap text-sm sm:text-base font-semibold">
            <span className="inline-flex items-center gap-2">
              <MapPin size={18} className="shrink-0" />
              {item.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star size={18} fill="currentColor" className="text-amber-400" />
              {item.rating || "New"}
            </span>
            <a
              href="#booking"
              className="lg:hidden underline underline-offset-4"
            >
              See pricing
            </a>
          </div>
        </div>
        {controls}
      </div>
      <dialog
        aria-label="Destination photos"
        ref={dialog}
        className="m-auto bg-transparent text-white backdrop:bg-slate-950/95 w-[95vw]"
        onKeyDown={(event) => {
          if (
            images.length > 1 &&
            ["ArrowLeft", "ArrowRight"].includes(event.key)
          )
            move(event.key === "ArrowLeft" ? -1 : 1);
        }}
      >
        <div className="flex items-center justify-between mb-3 gap-2">
          <span>{item.location}</span>
          <button
            className="glass shrink-0"
            onClick={() => dialog.current?.close()}
            aria-label="Close photos"
          >
            <X size={20} />
          </button>
        </div>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={item.location}
            className="w-full h-[68dvh] object-contain"
          />
        )}
        <div className="flex justify-center mt-3">{controls}</div>
      </dialog>
    </header>
  );
}

function Feedback({ id, location }: { id: string; location: string }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [limit, setLimit] = useState(3);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, timeout: 20000 };
    api
      .get("/ai/summary/" + id, options)
      .then(({ data }) =>
        setSummary(typeof data.data === "string" ? data.data : ""),
      )
      .catch(() => {
        if (!controller.signal.aborted) setSummary("");
      });
    api
      .get("/reviews/item/" + id, options)
      .then(({ data }) => {
        if (Array.isArray(data.data)) setReviews(data.data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [id]);
  return (
    <>
      <section className="rounded-3xl bg-linear-to-br from-sky-50 to-indigo-50 border border-blue-100 p-6 sm:p-8">
        <div className="flex items-center gap-2 text-blue-700 font-bold">
          <Sparkles size={20} />
          AI travel insights
        </div>
        <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-line wrap-anywhere">
          {summary === null
            ? "Preparing trip insights…"
            : summary || "Trip insights are temporarily unavailable."}
        </p>
        <Link
          href={`/ai-planner?destination=${encodeURIComponent(location)}`}
          className="mt-5 inline-flex items-center gap-2 font-bold text-sm text-blue-700"
        >
          Plan with AI <ArrowRight size={16} />
        </Link>
      </section>
      {reviews && (
        <section>
          <h2>Traveler reviews</h2>
          {!reviews.length && (
            <p className="mt-3 text-slate-600">No written reviews yet.</p>
          )}
          {reviews.slice(0, limit).map((review) => (
            <div key={review._id} className="py-5 border-b border-slate-200">
              <div className="flex items-center justify-between gap-3 font-bold">
                <span>{review.userId?.name || "Traveler"}</span>
                <span className="flex items-center gap-1">
                  <Star
                    size={16}
                    className="text-amber-500"
                    fill="currentColor"
                  />
                  {review.rating}
                </span>
              </div>
              <p className="text-slate-600 mt-3 wrap-anywhere">
                {review.comment}
              </p>
            </div>
          ))}
          {reviews.length > limit && (
            <button
              className="text-blue-700 font-bold mt-5"
              onClick={() => setLimit((n) => n + 5)}
            >
              Show more reviews
            </button>
          )}
        </section>
      )}
    </>
  );
}

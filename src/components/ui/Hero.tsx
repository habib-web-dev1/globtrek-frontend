"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Search,
  Sparkles,
  Compass,
} from "lucide-react";

const slides = [
  ["thailand", "Krabi, Thailand"],
  ["kyoto", "Kyoto, Japan"],
  ["alps", "Italian Alps"],
];

export default function Hero() {
  const [index, setIndex] = useState(0);
  return (
    <section
      aria-label="Travel inspiration"
      className="relative isolate overflow-hidden bg-slate-900 text-white"
    >
      <Image
        src={`/${slides[index][0]}.jpg`}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[65%_55%] -z-20"
      />
      <div className="absolute inset-0 -z-10 scenery" />
      <div className="frame flex min-h-[clamp(620px,80svh,850px)] flex-col pt-32 pb-8 sm:pb-11">
        <div className="my-auto py-9">
          <Link
            href="/ai-planner"
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur-md hover:bg-white/20"
          >
            <Sparkles size={16} /> Plan with AI <ArrowRight size={15} />
          </Link>
          <h1 className="mt-6 text-[clamp(2.8rem,7.2vw,7rem)] leading-[1.02] tracking-[-.045em] font-bold">
            Find your next
            <br />
            <em className="font-normal text-sky-200 tracking-[-.05em]">
              escape.
            </em>
          </h1>
          <p className="mt-5 max-w-lg text-base sm:text-lg leading-relaxed text-white/95">
            Discover handpicked trips and build a personal itinerary with your
            AI travel planner.
          </p>
          <form
            action="/destinations"
            role="search"
            className="mt-8 flex max-w-2xl flex-col rounded-3xl bg-white p-2 text-slate-900 shadow-xl sm:flex-row sm:items-center sm:rounded-full"
          >
            <label className="flex flex-1 min-w-0 items-center gap-3 px-4 py-3">
              <MapPin className="text-blue-600 shrink-0" size={21} />
              <input
                className="w-full min-w-0 placeholder:text-slate-500"
                type="search"
                name="searchTerm"
                aria-label="Destination"
                placeholder="Where to?"
              />
            </label>
            <label className="flex gap-2 items-center border-t sm:border-t-0 sm:border-l border-slate-200 px-4 py-3">
              <Compass size={20} className="text-blue-600" />
              <select
                aria-label="Travel style"
                name="category"
                className="bg-white cursor-pointer text-sm font-semibold flex-1"
              >
                <option value="">All travel styles</option>
                {["Adventure", "Luxury", "Budget", "Cultural"].map((style) => (
                  <option key={style} value={style.toLowerCase()}>
                    {style}
                  </option>
                ))}
              </select>
            </label>
            <button className="flex gap-2 items-center justify-center text-white bg-blue-600 hover:bg-blue-700 rounded-2xl sm:rounded-full py-4 px-6 font-bold cursor-pointer">
              <Search size={19} />
              Search
            </button>
          </form>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {[ArrowLeft, ArrowRight].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? "Next photo" : "Previous photo"}
                onClick={() =>
                  setIndex(
                    (index + slides.length + (i ? 1 : -1)) % slides.length,
                  )
                }
                className="rounded-full border border-white/50 bg-black/10 hover:bg-white/25 p-3 cursor-pointer"
              >
                <Icon size={18} />
              </button>
            ))}
            <span className="hidden sm:block ml-4 text-sm font-semibold tracking-wider">
              0{index + 1} &nbsp; / &nbsp; 03
            </span>
          </div>
          <span
            aria-live="polite"
            className="flex gap-2 items-center font-medium text-sm drop-shadow"
          >
            <MapPin size={17} />
            {slides[index][1]}
          </span>
        </div>
      </div>
    </section>
  );
}

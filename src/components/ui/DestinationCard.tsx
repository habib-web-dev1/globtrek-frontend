"use client";

import Image from "next/image";
import { MapPin, Star, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

export type Destination = {
  _id: string;
  title: string;
  location: string;
  price: number;
  rating: number;
  images: string[];
  category: string;
  status?: string;
};

const covers: Record<string, string> = {
  luxury: "/maldives.jpg",
  budget: "/bali.jpg",
  adventure: "/alps.jpg",
  cultural: "/kyoto.jpg",
};

export default function DestinationCard({ item }: { item: Destination }) {
  const [index, setIndex] = useState(0);
  const photo = item.images?.[index];
  return (
    <Link
      href={`/destinations/${item._id}`}
      className="group flex flex-col min-w-0 rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden hover:shadow-xl hover:shadow-slate-200/60 transition-shadow focus-visible:outline-blue-600"
    >
      <div className="relative aspect-[1.58] overflow-hidden bg-slate-100">
        {photo ? (
          // Catalog images may come from arbitrary provider domains.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt=""
            loading="lazy"
            onError={() => setIndex((i) => i + 1)}
            className="size-full object-cover group-hover:scale-105 motion-safe:transition-transform duration-700"
          />
        ) : (
          <>
            <Image
              src={covers[item.category] || "/thailand.jpg"}
              fill
              alt=""
              sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw"
              className="object-cover"
            />
            <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/70 px-3 py-1 text-xs text-white">
              Travel style photo
            </span>
          </>
        )}
        <div className="absolute inset-x-4 top-4 flex justify-between gap-2 text-xs font-bold">
          <span className="rounded-full bg-white/95 backdrop-blur px-3 py-2 capitalize">
            {item.category}
          </span>
          {item.status && item.status !== "available" && (
            <span className="rounded-full bg-slate-900 px-3 py-2 text-white capitalize">
              {item.status.replace("-", " ")}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col flex-1 p-5 gap-2">
        <div className="flex justify-between gap-2 text-sm items-center">
          <span className="flex gap-1.5 items-center text-slate-600">
            <MapPin size={16} className="text-blue-600 shrink-0" />
            {item.location}
          </span>
          <span className="flex items-center gap-1 font-bold">
            <Star size={15} className="text-amber-500" fill="currentColor" />
            {item.rating || "New"}
          </span>
        </div>
        <h3 className="text-xl font-extrabold tracking-tight mb-3 wrap-anywhere">
          {item.title}
        </h3>
        <div className="flex justify-between gap-2 items-center mt-auto border-t border-slate-100 pt-4">
          <span className="text-sm text-slate-500">
            From{" "}
            <strong className="text-xl tracking-tight text-slate-900">
              ${item.price.toLocaleString("en-US")}
            </strong>
          </span>
          <span className="text-blue-700 font-bold text-sm flex gap-1 items-center">
            View trip <ArrowUpRight size={17} />
          </span>
        </div>
      </div>
    </Link>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const categories = [
  ["Adventure", "alps"],
  ["Luxury", "maldives"],
  ["Cultural", "kyoto"],
  ["Budget", "bali"],
];

export default function CategoryExplorer() {
  return (
    <section className="frame py-14 sm:py-20">
      <p className="kicker">Trip inspiration</p>
      <h2>Explore by travel style</h2>
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {categories.map(([style, photo]) => (
          <Link
            key={style}
            href={`/destinations?category=${style.toLowerCase()}`}
            className="relative group overflow-hidden rounded-2xl aspect-[4/5] sm:aspect-[6/5] bg-slate-800"
          >
            <Image
              src={`/${photo}.jpg`}
              fill
              sizes="(min-width:1024px) 25vw, 50vw"
              alt=""
              className="object-cover motion-safe:transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 flex items-end bg-linear-to-t from-slate-950/85 via-transparent to-transparent p-3 sm:p-6 text-white">
              <span className="text-base sm:text-2xl font-bold">{style}</span>
              <ArrowUpRight
                className="absolute right-3 top-3 rounded-full border border-white/60 bg-black/20 p-2 backdrop-blur-sm group-hover:bg-blue-600"
                size={36}
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

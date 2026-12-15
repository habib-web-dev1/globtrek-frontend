import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const ideas = [
  [
    "Kyoto",
    "Walk through Higashiyama early, then spend the afternoon exploring tea houses and gardens.",
  ],
  [
    "Bali",
    "Pair a morning in Ubud’s rice terraces with a cooking class at a local market.",
  ],
  [
    "Italy",
    "Take the train between the villages of Cinque Terre and leave time for a seaside lunch.",
  ],
];

export default function TravelInsights() {
  return (
    <section className="frame py-16 sm:py-20">
      <p className="kicker">Travel notes</p>
      <h2>Ideas for your next trip</h2>
      <div className="grid md:grid-cols-3 gap-7 mt-9">
        {ideas.map(([place, copy]) => (
          <Link
            key={place}
            href={`/destinations?searchTerm=${place}`}
            className="border-t border-slate-200 pt-5 hover:text-blue-600"
          >
            <h3 className="flex justify-between font-bold text-xl">
              {place}
              <ArrowUpRight />
            </h3>
            <p className="mt-3 text-slate-600 leading-relaxed">{copy}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

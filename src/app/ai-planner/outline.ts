import type { Trip } from "./TripForm";

// Older deployments returned unmarked, prewritten suggestions.
const guideStarts = [
  "🌴 For a romantic honeymoon",
  "💰 Best budget destinations:",
  "🏔️ Top adventure destinations:",
  "🏛️ Rich cultural experiences:",
  "✨ Top luxury destinations:",
  "🌸 Japan travel guide:",
  "🗺️ Best European cities:",
  "🎒 Safest solo travel destinations:",
  "🏖️ Best beach destinations:",
  "🍜 Top food travel destinations:",
  "📋 Visa-free travel tips:",
  "✈️ Welcome to GlobeTrek AI!",
];

export function isGuide(text: string, source?: string) {
  return (
    source === "guide" ||
    (!source && guideStarts.some((prefix) => text.startsWith(prefix)))
  );
}

const activities: Record<string, string[]> = {
  Food: [
    "Explore a market and pick a lunch spot nearby.",
    "Try a cooking class or a neighborhood tasting walk.",
    "Compare two local specialties at small cafés.",
  ],
  Culture: [
    "Choose a museum and explore the surrounding historic streets.",
    "Look for a local craft workshop or gallery.",
  ],
  Nature: [
    "Spend the morning in a park or botanical garden.",
    "Plan a walk around a nearby scenic area.",
  ],
  Adventure: [
    "Reserve time for a guided outdoor activity.",
    "Pick a short trail suited to your group.",
  ],
  Beaches: [
    "Set aside a beach morning and a relaxed waterfront lunch.",
    "Explore a different stretch of coast.",
  ],
  Relaxation: [
    "Leave the morning free and choose a quiet café.",
    "Set aside a slow afternoon for reading or a spa visit.",
  ],
};

export function outline(trip: Trip) {
  const days = Number(trip.days);
  const group = Number(trip.people);
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });
  const notes = [
    "## " +
      (trip.place.trim() || "Trip outline") +
      " · " +
      days +
      " days · " +
      group +
      (group === 1 ? " traveler" : " travelers"),
    "Planning template only. Check local options, hours and prices before booking.",
  ];
  if (trip.budget) {
    const daily = Number(trip.budget) / days;
    notes.push(
      "**Daily spending target:** " +
        money.format(daily) +
        " for the group (" +
        money.format(daily / group) +
        " each), excluding flights. Set aside lodging and transport first.",
    );
  }
  const choices = (
    trip.interests.length ? trip.interests : ["Culture", "Nature", "Food"]
  ).flatMap((key) => activities[key] || []);
  notes.push(
    "**Day 1** — Settle in, check local transport and walk around your neighborhood.",
  );
  for (let day = 2; day < days && day <= 8; day++) {
    notes.push(
      "**Day " +
        day +
        "** — " +
        (choices[(day - 2) % choices.length] || "Explore a new neighborhood."),
    );
  }
  if (days > 9)
    notes.push(
      "**Remaining days** — Alternate day trips with flexible days for your favorite places.",
    );
  if (days > 1)
    notes.push(
      "**Day " +
        days +
        "** — Leave time for a final meal, checkout and your onward journey.",
    );
  return notes.join("\n\n");
}

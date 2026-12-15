import {
  MapPin,
  CalendarDays,
  Users,
  Wallet,
  WandSparkles,
} from "lucide-react";

export type Trip = {
  place: string;
  days: string;
  people: string;
  budget: string;
  interests: string[];
};

export function initialTrip(place: string): Trip {
  return { place, days: "5", people: "2", budget: "", interests: [] };
}

export function buildPrompt(trip: Trip) {
  const { place, days, people, budget, interests } = trip;
  return [
    place.trim()
      ? "Plan a " + days + "-day trip to " + place.trim()
      : "Recommend a destination and plan a " + days + "-day trip",
    "for " + people + (Number(people) === 1 ? " traveler." : " travelers."),
    budget
      ? "Our total group budget is $" + budget + " USD, excluding flights."
      : "",
    interests.length ? "Focus on " + interests.join(", ") + "." : "",
    "Include a day-by-day itinerary, local transport and estimated group costs.",
  ]
    .filter(Boolean)
    .join(" ");
}

export default function TripForm({
  trip,
  onChange,
  onDraft,
}: {
  trip: Trip;
  onChange: (trip: Trip) => void;
  onDraft: () => void;
}) {
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        onDraft();
      }}
    >
      <label className="plan-field">
        <span>
          <MapPin /> Destination
        </span>
        <input
          maxLength={140}
          value={trip.place}
          placeholder="Surprise me"
          onChange={(e) => onChange({ ...trip, place: e.target.value })}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="plan-field">
          <span>
            <CalendarDays /> Days
          </span>
          <input
            required
            type="number"
            min="1"
            inputMode="numeric"
            value={trip.days}
            onChange={(e) => onChange({ ...trip, days: e.target.value })}
          />
        </label>
        <label className="plan-field">
          <span>
            <Users /> Travelers
          </span>
          <input
            required
            type="number"
            min="1"
            inputMode="numeric"
            value={trip.people}
            onChange={(e) => onChange({ ...trip, people: e.target.value })}
          />
        </label>
      </div>
      <label className="plan-field">
        <span>
          <Wallet /> Group budget (USD)
        </span>
        <input
          type="number"
          min="1"
          inputMode="decimal"
          step="0.01"
          placeholder="Flexible, excluding flights"
          value={trip.budget}
          onChange={(e) => onChange({ ...trip, budget: e.target.value })}
        />
      </label>
      <fieldset>
        <legend className="mb-3 text-sm font-bold">Interests</legend>
        <div className="flex flex-wrap gap-2">
          {[
            "Culture",
            "Food",
            "Nature",
            "Adventure",
            "Beaches",
            "Relaxation",
          ].map((interest) => {
            const active = trip.interests.includes(interest);
            return (
              <button
                type="button"
                key={interest}
                aria-pressed={active}
                className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:border-blue-400 aria-pressed:bg-blue-50 aria-pressed:border-blue-500 aria-pressed:text-blue-700"
                onClick={() =>
                  onChange({
                    ...trip,
                    interests: active
                      ? trip.interests.filter((i) => i !== interest)
                      : [...trip.interests, interest],
                  })
                }
              >
                {interest}
              </button>
            );
          })}
        </div>
      </fieldset>
      <button className="flex items-center justify-center gap-2 w-full rounded-2xl py-3.5 bg-slate-900 hover:bg-blue-700 text-white font-bold">
        <WandSparkles size={18} />
        Draft my request
      </button>
    </form>
  );
}

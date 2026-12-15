"use client";

import { useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

export type TripFilters = {
  minPrice: string;
  maxPrice: string;
  status: string;
};
export const emptyFilters: TripFilters = {
  minPrice: "",
  maxPrice: "",
  status: "",
};
const ranges = [
  ["Up to $500", "", "500"],
  ["$500 – $1,500", "500", "1500"],
  ["$1,500+", "1500", ""],
];

export default function TripFiltersDialog({
  filters,
  apply,
}: {
  filters: TripFilters;
  apply: (value: TripFilters) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filters);
  const count =
    Number(!!(filters.minPrice || filters.maxPrice)) + Number(!!filters.status);
  const invalid =
    !!draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice);

  return (
    <>
      <button
        className="trip-pill"
        aria-haspopup="dialog"
        onClick={() => {
          setDraft(filters);
          dialog.current?.showModal();
        }}
      >
        <SlidersHorizontal size={17} /> Filters{" "}
        {count > 0 && (
          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-white text-xs">
            {count}
          </span>
        )}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="filters-title"
        className="m-auto w-[min(92%,490px)] max-h-[90dvh] rounded-3xl text-slate-900 backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <form
          className="p-5 sm:p-8 space-y-7"
          onSubmit={(event) => {
            event.preventDefault();
            if (invalid) return;
            apply(draft);
            dialog.current?.close();
          }}
        >
          <div className="flex justify-between items-center">
            <h2
              id="filters-title"
              className="text-2xl font-bold tracking-tight"
            >
              Trip filters
            </h2>
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => dialog.current?.close()}
              className="p-2 rounded-full bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>
          <fieldset>
            <legend className="font-bold mb-4">Price range (USD)</legend>
            <div className="grid grid-cols-2 gap-3">
              {(["minPrice", "maxPrice"] as const).map((key) => (
                <label key={key} className="text-sm text-slate-600">
                  {key === "minPrice" ? "Minimum" : "Maximum"}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={draft[key]}
                    placeholder={key === "minPrice" ? "0" : "No limit"}
                    className="mt-2 w-full border border-slate-300 p-3 rounded-xl text-base text-slate-900"
                    onChange={(event) =>
                      setDraft({ ...draft, [key]: event.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            {invalid && (
              <p role="alert" className="text-red-700 text-sm mt-2">
                Maximum price must be at least the minimum.
              </p>
            )}
            <div className="flex flex-wrap gap-2 mt-4">
              {ranges.map(([label, minPrice, maxPrice]) => {
                const active =
                  draft.minPrice === minPrice && draft.maxPrice === maxPrice;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={active}
                    className="trip-pill"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        minPrice: active ? "" : minPrice,
                        maxPrice: active ? "" : maxPrice,
                      })
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="flex gap-3 items-center font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-blue-600"
              checked={!!draft.status}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  status: event.target.checked ? "available" : "",
                })
              }
            />
            Available trips only
          </label>
          <div className="flex justify-between items-center gap-2 border-t border-slate-200 pt-5">
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => setDraft(emptyFilters)}
            >
              Reset
            </button>
            <button
              disabled={invalid}
              className="rounded-full bg-blue-600 px-6 py-3 font-bold text-white disabled:opacity-50"
            >
              Apply filters
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

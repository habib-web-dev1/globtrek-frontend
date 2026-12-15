import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Check, ImageOff, Loader2, Trash2, X } from "lucide-react";
import api from "@/services/api";
import {
  availability,
  categories,
  draftFor,
  label,
  parseDraft,
  saveListing,
  validUrl,
  type Action,
  type Draft,
} from "./catalog";

export function Photo({ src }: { src?: string }) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src || !validUrl(src))
    return (
      <span
        className="absolute inset-0 flex items-center justify-center bg-slate-100 text-slate-400"
        title="Photo unavailable"
      >
        <ImageOff size={22} aria-label="Photo unavailable" />
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="absolute inset-0 size-full object-cover"
      loading="lazy"
      alt=""
      referrerPolicy="no-referrer"
      src={src}
      onError={() => setFailed(src)}
    />
  );
}

export default function Editor({
  action,
  readOnly,
  close,
  saved,
}: {
  action: Action;
  readOnly: boolean;
  close: () => void;
  saved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const [initial] = useState(() =>
    draftFor(action.kind === "create" ? undefined : action.item),
  );
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [discard, setDiscard] = useState(false);
  const viewing = readOnly || action.kind === "details";
  const deleting = action.kind === "delete" && !viewing;
  const dirty = Object.keys(initial).some(
    (key) => draft[key as keyof Draft] !== initial[key as keyof Draft],
  );
  const { errors, payload } = parseDraft(draft);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  function dismiss() {
    if (inFlight.current) return;
    if (dirty && !viewing) setDiscard(true);
    else close();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (viewing || inFlight.current || discard) return;
    setSubmitted(true);
    if (!deleting && Object.keys(errors).length) {
      const bad = Object.keys(errors)[0];
      event.currentTarget
        .querySelector<HTMLElement>("#listing-" + bad)
        ?.focus();
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      await saveListing(api, action, draft, readOnly);
      saved();
    } catch (err) {
      const message = isAxiosError(err) ? err.response?.data?.message : null;
      setError(
        typeof message === "string" && message
          ? message
          : "The change couldn’t be verified. Check your connection and refresh the catalog before retrying.",
      );
      inFlight.current = false;
      setSaving(false);
    }
  }

  function field(
    key: keyof Draft,
    title: string,
    placeholder: string,
    options?: readonly string[],
  ) {
    const problem = submitted ? errors[key] : undefined;
    const attrs = {
      id: "listing-" + key,
      value: draft[key],
      placeholder,
      required: key !== "tags" && !viewing,
      "aria-invalid": !!problem,
      "aria-describedby": problem ? "issue-" + key : undefined,
      onChange: (
        event: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => {
        setDraft({ ...draft, [key]: event.target.value });
        setError("");
      },
    };
    return (
      <div className="min-w-0">
        <label htmlFor={attrs.id} className="block text-sm font-bold mb-2">
          {title}
        </label>
        {viewing ? (
          <p className="text-slate-600 text-sm whitespace-pre-line wrap-anywhere">
            {options ? label(draft[key]) : draft[key] || "None"}
          </p>
        ) : options ? (
          <select {...attrs}>
            {options.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        ) : key === "images" || key === "description" ? (
          <textarea {...attrs} rows={key === "images" ? 3 : 4} />
        ) : key === "price" || key === "rating" ? (
          <input
            {...attrs}
            type="number"
            inputMode="decimal"
            min="0"
            max={key === "rating" ? 5 : undefined}
            step={key === "price" ? "0.01" : "any"}
          />
        ) : (
          <input {...attrs} />
        )}
        {problem && (
          <p
            id={"issue-" + key}
            role="alert"
            className="text-sm text-rose-700 mt-1.5"
          >
            {problem}
          </p>
        )}
      </div>
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="editor-title"
      onCancel={(event) => {
        event.preventDefault();
        if (discard) setDiscard(false);
        else dismiss();
      }}
      className={`catalog-editor m-auto max-h-[94dvh] rounded-3xl text-slate-900 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm ${deleting ? "w-[min(94%,450px)]" : "w-[min(94%,740px)]"}`}
    >
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col max-h-[94dvh]"
      >
        <div className="flex items-center justify-between gap-2 px-5 sm:px-7 py-4 border-b border-slate-200">
          <h2
            id="editor-title"
            className="text-xl sm:text-2xl font-extrabold tracking-tight"
          >
            {deleting
              ? "Delete destination?"
              : viewing
                ? "Listing details"
                : action.kind === "create"
                  ? "Add destination"
                  : "Edit destination"}
          </h2>
          <button
            className="catalog-icon"
            type="button"
            disabled={saving}
            onClick={dismiss}
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-5 sm:p-7">
          {deleting ? (
            <p className="leading-relaxed wrap-anywhere">
              Permanently delete <strong>{draft.title}</strong> in{" "}
              {draft.location}? This cannot be undone. To keep the record, edit
              the listing and set its status to Archived instead.
            </p>
          ) : (
            <fieldset disabled={saving} className="space-y-5 min-w-0">
              <div className="grid sm:grid-cols-2 gap-5">
                {field("title", "Destination title", "Machu Picchu Trek")}
                {field("location", "Location", "Cusco, Peru")}
                {field("category", "Travel style", "", categories)}
                {field("status", "Availability", "", availability)}
                {field("price", "Price per traveler (USD)", "1299")}
                {field("rating", "Rating (0–5)", "4.5")}
              </div>
              {field(
                "description",
                "Description",
                "What makes this trip special?",
              )}
              {field("tags", "Tags (optional)", "hiking, mountains, history")}
              {!viewing && (
                <p className="text-xs text-slate-500">
                  Separate tags with commas.
                </p>
              )}
              {!viewing && field("images", "Photo URLs", "https://…")}
              {!viewing && (
                <p className="text-xs text-slate-500">
                  One URL per line or comma-separated. The first photo is the
                  cover.
                </p>
              )}
              {!!payload.images.length && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {payload.images.map((src, i) => (
                    <div
                      key={i}
                      className="relative aspect-[4/3] rounded-xl overflow-hidden"
                    >
                      <Photo src={src} />
                      {i === 0 && (
                        <span className="absolute left-1 bottom-1 text-xs text-white bg-slate-950/75 rounded-lg px-2 py-1">
                          Cover
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </fieldset>
          )}
        </div>
        <div className="border-t border-slate-200 px-5 sm:px-7 py-4">
          {error && (
            <div className="text-rose-700 text-sm mb-3" role="alert">
              {error}
            </div>
          )}
          {discard ? (
            <div role="alert">
              <p className="mb-3 font-bold">Discard your unsaved changes?</p>
              <div className="flex gap-2 flex-wrap justify-end">
                <button
                  className="catalog-btn"
                  type="button"
                  onClick={() => setDiscard(false)}
                >
                  Keep editing
                </button>
                <button
                  className="catalog-btn danger"
                  type="button"
                  onClick={close}
                >
                  Discard
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2 flex-wrap justify-end">
              <button
                type="button"
                className="catalog-btn"
                disabled={saving}
                onClick={dismiss}
              >
                {viewing ? "Close" : "Cancel"}
              </button>
              {!viewing && (
                <button
                  type="submit"
                  disabled={saving || (!dirty && action.kind === "edit")}
                  className={`catalog-btn ${deleting ? "danger" : "primary"}`}
                >
                  {saving ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : deleting ? (
                    <Trash2 size={17} />
                  ) : (
                    <Check size={17} />
                  )}
                  {saving
                    ? "Working…"
                    : deleting
                      ? "Delete"
                      : action.kind === "create"
                        ? "Create listing"
                        : "Save changes"}
                </button>
              )}
            </div>
          )}
        </div>
      </form>
    </dialog>
  );
}

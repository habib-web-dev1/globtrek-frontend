export const categories = [
  "adventure",
  "luxury",
  "budget",
  "cultural",
] as const;
export const availability = ["available", "sold-out", "archived"] as const;
export const sorts = [
  ["-createdAt,-_id", "Newest first"],
  ["-updatedAt,-_id", "Recently updated"],
  ["title,_id", "Title A–Z"],
  ["price,_id", "Lowest price"],
  ["-price,_id", "Highest price"],
  ["-rating,_id", "Highest rating"],
] as const;

export type Listing = {
  _id: string;
  title: string;
  location: string;
  description: string;
  price: number;
  rating: number;
  category: (typeof categories)[number];
  status: (typeof availability)[number];
  images: string[];
  tags: string[];
};
export type Draft = Omit<
  Listing,
  "_id" | "price" | "rating" | "tags" | "images"
> & {
  price: string;
  rating: string;
  tags: string;
  images: string;
};
export type Action =
  | { kind: "create" }
  | { kind: "edit" | "delete" | "details"; item: Listing };
export const label = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replace("-", " ");
export const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

export function draftFor(item?: Listing): Draft {
  return {
    title: item?.title ?? "",
    location: item?.location ?? "",
    description: item?.description ?? "",
    price: item ? String(item.price) : "",
    rating: String(item?.rating ?? 4.5),
    category: item?.category ?? "adventure",
    status: item?.status ?? "available",
    images: (item?.images ?? []).join("\n"),
    tags: (item?.tags ?? []).join(", "),
  };
}
export function photos(value: string) {
  return value
    .split(/\r?\n|,\s*(?=https?:\/\/)/i)
    .map((url) => url.trim())
    .filter(Boolean);
}
export function validUrl(src: string) {
  try {
    return /^https?:$/.test(new URL(src).protocol) && !/\s/.test(src);
  } catch {
    return false;
  }
}

export function parseDraft(draft: Draft) {
  const images = photos(draft.images);
  const errors: Partial<Record<keyof Draft, string>> = {};
  for (const key of ["title", "location", "description"] as const) {
    if (!draft[key].trim()) errors[key] = "This field is required.";
  }
  if (
    !draft.price.trim() ||
    !Number.isFinite(Number(draft.price)) ||
    Number(draft.price) < 0 ||
    !/^\d+(\.\d{1,2})?$/.test(draft.price)
  )
    errors.price = "Enter a non-negative price with up to two decimals.";
  if (
    !draft.rating.trim() ||
    !Number.isFinite(Number(draft.rating)) ||
    Number(draft.rating) < 0 ||
    Number(draft.rating) > 5
  )
    errors.rating = "Enter a rating between 0 and 5.";
  if (!images.length || !images.every(validUrl))
    errors.images = "Enter a valid HTTP or HTTPS address for each photo.";
  return {
    errors,
    payload: {
      title: draft.title.trim(),
      location: draft.location.trim(),
      description: draft.description.trim(),
      price: Number(draft.price),
      rating: Number(draft.rating),
      category: draft.category,
      status: draft.status,
      images,
      tags: draft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    },
  };
}

type CatalogClient = {
  post: (path: string, data: Omit<Listing, "_id">) => Promise<unknown>;
  patch: (path: string, data: Omit<Listing, "_id">) => Promise<unknown>;
  delete: (path: string) => Promise<unknown>;
};
export async function saveListing(
  client: CatalogClient,
  action: Action,
  draft: Draft,
  readOnly: boolean,
) {
  if (readOnly || action.kind === "details") throw new Error("Read only");
  if (action.kind === "delete")
    return client.delete("/items/" + action.item._id);
  const { errors, payload } = parseDraft(draft);
  if (Object.keys(errors).length) throw new Error("Invalid destination");
  if (action.kind === "create") return client.post("/items", payload);
  return client.patch("/items/" + action.item._id, payload);
}

type Destination = {
  _id: string;
  title: string;
  location?: string;
  images?: string[];
  isDeleted?: boolean;
};
export type Review = {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  userId?: { name: string } | null;
  itemId?: Destination | null;
};
export const initial = { search: "", score: 0, sort: "new", destination: "" };
export function selectReviews(rows: Review[], filters: typeof initial) {
  const { search, score, sort, destination } = filters;
  const terms = search.trim().toLowerCase().split(/\s+/);
  return rows
    .filter((r) => {
      if (score && Math.round(r.rating) !== score) return false;
      if (destination && destination !== r.itemId?._id) return false;
      const text = [
        r.comment,
        r.userId?.name,
        r.itemId?.title,
        r.itemId?.location,
        r._id,
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => text.includes(t));
    })
    .sort((a, b) => {
      const delta = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      if (sort === "high") return b.rating - a.rating || delta;
      if (sort === "low") return a.rating - b.rating || delta;
      return sort === "old" ? -delta : delta;
    });
}
type Reader = {
  get: (
    url: string,
    options: { signal: AbortSignal; params?: Record<string, string | number> },
  ) => Promise<{ data: { data: unknown; meta?: { total: number } } }>;
};
function list<T>(value: unknown) {
  if (!Array.isArray(value)) throw Error("Invalid response");
  return value as T[];
}
export async function loadReviews(
  client: Reader,
  signal: AbortSignal,
  progress: (done: number, count: number) => void,
) {
  try {
    const { data } = await client.get("/reviews", { signal });
    return { rows: list<Review>(data.data), missing: 0 };
  } catch (error) {
    if ((error as { response?: { status: number } })?.response?.status !== 404)
      throw error;
  }
  // Older API versions only offer one destination at a time.
  const items: Destination[] = [];
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const { data } = await client.get("/items", {
      signal,
      params: { page, limit: 100, sort: "_id" },
    });
    const batch = list<Destination>(data.data);
    items.push(...batch);
    if (items.length >= (data.meta?.total ?? items.length)) break;
    if (!batch.length) throw Error("Incomplete destination list");
  }
  const rows: Review[] = [];
  let cursor = 0,
    done = 0,
    missing = 0;
  async function worker() {
    while (cursor < items.length) {
      signal.throwIfAborted();
      const item = items[cursor++];
      try {
        const { data } = await client.get("/reviews/item/" + item._id, {
          signal,
        });
        for (const r of list<Review>(data.data))
          rows.push({ ...r, itemId: item });
      } catch {
        signal.throwIfAborted();
        missing++;
      }
      progress(++done, items.length);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (items.length && missing === items.length)
    throw Error("Reviews unavailable");
  return { rows, missing };
}
export async function removeReview(
  client: { delete: (url: string) => Promise<unknown> },
  review: Review,
  demo: boolean,
) {
  if (demo || !review._id) throw Error("Cannot delete review");
  await client.delete("/reviews/" + review._id);
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  loadReviews,
  selectReviews,
  removeReview,
} from "./src/app/admin/reviews/reviews.ts";
const r = {
  _id: "abc",
  rating: 2,
  comment: "Long queues",
  userId: { name: "Jay" },
  itemId: { _id: "tok", title: "Tokyo" },
  createdAt: "2026-01-01",
};
const rows = [
  r,
  {
    ...r,
    _id: "xyz",
    userId: null,
    itemId: null,
    rating: 5,
    createdAt: "2026-02-12",
  },
];
test("filter by rating, text and destination, preserving input", () => {
  assert.deepEqual(
    selectReviews(rows, {
      ...initial,
      score: 2,
      search: "jaY queues",
      destination: "tok",
    }),
    [r],
  );
  assert.equal(selectReviews(rows, initial)[0].rating, 5);
  assert.equal(selectReviews(rows, { ...initial, sort: "low" })[0], r);
  assert.equal(rows[0], r);
});
const load = (get) =>
  loadReviews({ get }, new AbortController().signal, () => {});
test("admin route and errors", async () => {
  assert.deepEqual(
    await load(async (url) => {
      assert.equal(url, "/reviews");
      return { data: { data: rows } };
    }),
    { rows, missing: 0 },
  );
  await assert.rejects(
    load(async () => {
      throw Error("offline");
    }),
    /offline/,
  );
});
test("legacy API includes later pages and reports missing reviews", async () => {
  const result = await load(async (url, { params }) => {
    if (url === "/reviews") throw { response: { status: 404 } };
    if (url === "/items")
      return {
        data: {
          meta: { total: 101 },
          data:
            params.page === 1
              ? Array.from({ length: 100 }, (_, i) => ({ _id: String(i) }))
              : [{ _id: "last" }],
        },
      };
    if (url === "/reviews/item/3") throw Error("offline");
    return { data: { data: url === "/reviews/item/last" ? [r] : [] } };
  });
  assert.equal(result.rows[0].itemId._id, "last");
  assert.equal(result.missing, 1);
});
test("demo protection, delete route and failure feedback", async () => {
  const calls = [];
  const client = { delete: async (path) => calls.push(path) };
  await assert.rejects(removeReview(client, r, true));
  await removeReview(client, r, false);
  assert.deepEqual(calls, ["/reviews/abc"]);
  await assert.rejects(
    removeReview(
      {
        delete: async () => {
          throw Error("offline");
        },
      },
      r,
      false,
    ),
    /offline/,
  );
});

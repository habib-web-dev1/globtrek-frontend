import test from "node:test";
import assert from "node:assert/strict";
import {
  draftFor,
  parseDraft,
  saveListing,
} from "./src/app/admin/items/catalog.ts";
const item = {
  _id: "a",
  title: "Tokyo",
  location: "Japan",
  price: 0,
  rating: 0,
  category: "cultural",
  description: "City",
  tags: ["city"],
  status: "sold-out",
  images: ["https://example.org/a?fit=crop,fill", "https://example.org/b"],
};
const draft = draftFor(item);
test("zero values and photo URLs survive editing", () => {
  const { payload, errors } = parseDraft({
    ...draft,
    images: item.images.join(", "),
  });
  assert.deepEqual(errors, {});
  assert.deepEqual({ ...payload, _id: "a" }, item);
});
test("invalid fields", () =>
  assert.deepEqual(
    Object.keys(
      parseDraft({
        ...draft,
        title: " ",
        price: "-1",
        rating: "6",
        images: "bad",
      }).errors,
    ),
    ["title", "price", "rating", "images"],
  ));
test("write routes and read only guard", async () => {
  const calls = [];
  const client = Object.fromEntries(
    ["post", "patch", "delete"].map((method) => [
      method,
      async (path) => calls.push([method, path]),
    ]),
  );
  for (const kind of ["create", "edit", "delete"]) {
    await assert.rejects(
      saveListing(client, { kind, item }, draft, true),
      /Read only/,
    );
    await saveListing(client, { kind, item }, draft, false);
  }
  assert.deepEqual(calls, [
    ["post", "/items"],
    ["patch", "/items/a"],
    ["delete", "/items/a"],
  ]);
  await assert.rejects(
    saveListing(
      {
        post: async () => {
          throw Error("offline");
        },
      },
      { kind: "create" },
      draft,
      false,
    ),
    /offline/,
  );
});

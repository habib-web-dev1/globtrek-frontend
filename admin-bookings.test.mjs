import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyChange,
  selectBookings,
  total,
} from "./src/app/admin/bookings/management.ts";
const b = {
  _id: "abc123",
  status: "paid",
  totalPrice: 12.1,
  userId: { name: "Jane", email: "j@example.org" },
  itemId: { title: "Tokyo" },
};
const rows = [
  b,
  {
    _id: "xyz",
    status: "pending",
    userId: null,
    itemId: null,
    totalPrice: 1.2,
  },
];
test("search across traveler, trip and ID with status filters", () => {
  assert.deepEqual(selectBookings(rows, "paid", "JANE Tokyo #123", "new"), [b]);
  assert.deepEqual(selectBookings(rows, "pending", "Tokyo", "new"), []);
  assert.equal(selectBookings(rows, "all", "", "low")[0]._id, "xyz");
  assert.equal(total(rows), 13.3);
});
test("allowed actions use existing booking endpoints", async () => {
  const calls = [];
  const client = {
    patch: async (url, data) => {
      calls.push([url, data.status]);
      return { data: { data } };
    },
    delete: async (url) => calls.push([url, "delete"]),
  };
  await applyChange(client, b, "confirmed", false);
  await applyChange(client, { ...b, status: "confirmed" }, "cancelled", false);
  await applyChange(client, b, "delete", false);
  for (const op of ["confirmed", "cancelled", "delete"])
    await assert.rejects(applyChange(client, b, op, true), /Read only/);
  await assert.rejects(
    applyChange(client, rows[1], "confirmed", false),
    /Invalid/,
  );
  assert.deepEqual(
    calls,
    ["confirmed", "cancelled", "delete"].map((x) => ["/bookings/abc123", x]),
  );
});
test("missing booking does not report success", async () => {
  await assert.rejects(
    applyChange(
      { patch: async () => ({ data: { data: null } }) },
      b,
      "confirmed",
      false,
    ),
    /not confirmed/,
  );
});

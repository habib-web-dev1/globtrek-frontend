import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  filterAccounts,
  removeAccount,
} from "./src/app/admin/users/directory.ts";
const traveler = {
  name: "Zoe Brown",
  email: "zoe@example.org",
  _id: "abc123",
  role: "USER",
  createdAt: "2026-03-04T23:59:59",
};
const admin = {
  name: "Alice",
  email: "admin@example.org",
  _id: "abc456",
  role: "ADMIN",
  createdAt: "2026-03-05T00:00:00",
};
const rows = [traveler, admin];
test("combined role, search and inclusive local dates", () => {
  assert.deepEqual(
    filterAccounts(rows, {
      ...initial,
      role: "USER",
      search: " BROWN  @example 123",
      since: "2026-03-04",
      until: "2026-03-04",
    }),
    [traveler],
  );
  assert.deepEqual(filterAccounts(rows, { ...initial, until: "2026-03-04" }), [
    traveler,
  ]);
  assert.deepEqual(
    filterAccounts(rows, { ...initial, role: "ADMIN", search: "zoe" }),
    [],
  );
});
test("sorting preserves input", () => {
  for (const sort of ["new", "az"])
    assert.equal(filterAccounts(rows, { ...initial, sort })[0], admin);
  for (const sort of ["old", "za"])
    assert.equal(filterAccounts(rows, { ...initial, sort })[0], traveler);
  assert.equal(rows[0], traveler);
});
test("delete guards and endpoint", async () => {
  const calls = [];
  const client = { delete: async (path) => calls.push(path) };
  await assert.rejects(removeAccount(client, admin, false));
  await assert.rejects(removeAccount(client, traveler, true));
  await assert.rejects(removeAccount(client, traveler, false, traveler._id));
  await removeAccount(client, traveler, false, admin._id);
  assert.deepEqual(calls, ["/users/abc123"]);
  await assert.rejects(
    removeAccount(
      {
        delete: async () => {
          throw Error("offline");
        },
      },
      traveler,
      false,
    ),
    /offline/,
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { analyze, change } from "./src/app/admin/analytics/metrics.ts";

const now = Date.parse("2026-12-14T12:00:00Z");
function row(date, status, user = "a") {
  return {
    createdAt: date,
    status,
    totalPrice: 120.25,
    quantity: 2,
    userId: { _id: user },
    itemId: { _id: "place", title: "Kyoto" },
  };
}
const sample = [
  row("2026-12-07T23:59:59Z", "confirmed"),
  row("2026-12-08T00:00:00Z", "confirmed"),
  row("2026-12-12T12:00:00Z", "paid"),
  row("2026-12-13T12:00:00Z", "pending", "b"),
  row("2026-12-14T00:00:00Z", "cancelled", "b"),
];
test("Seven calendar days and the preceding window are disjoint", () => {
  const report = analyze(sample, 7, now);
  assert.deepEqual(report.current, { count: 4, confirmed: 1, revenue: 120.25 });
  assert.deepEqual(report.previous, {
    count: 1,
    confirmed: 1,
    revenue: 120.25,
  });
  assert.equal(report.rows[0].status, "cancelled");
  assert.equal(report.buckets[0].revenue, 120.25);
  assert.equal(report.buckets.at(-1).count, 1);
});
test("Ranking and repeat share exclude cancellations", () => {
  const report = analyze(sample, 7, now);
  assert.equal(report.repeatRate, "50%");
  assert.deepEqual(report.top, [{ name: "Kyoto", count: 3, travelers: 6 }]);
  assert.deepEqual(report.counts, {
    confirmed: 1,
    pending: 1,
    paid: 1,
    cancelled: 1,
  });
});
test("Chart totals match the selected range", () => {
  for (const days of [0, 7, 30, 90]) {
    const report = analyze(sample, days, now);
    for (const key of ["count", "revenue"]) {
      assert.equal(
        report.buckets.reduce((sum, b) => sum + b[key], 0),
        report.current[key],
      );
    }
  }
});
test("Empty periods, missing references and zero baselines", () => {
  assert.equal(analyze([], 0, now).repeatRate, "—");
  assert.equal(
    analyze([{ ...sample[1], itemId: null, userId: null }], 0, now).top.length,
    0,
  );
  assert.equal(change(10, 0), "No prior activity");
  assert.equal(change(30, 20), "+50%");
});

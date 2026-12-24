import { test } from "node:test";
import assert from "node:assert/strict";
import { briefRows, briefStamp, briefTitle } from "./brief.js";

const T = Date.parse("2026-12-23T21:00:00Z") / 1000; // Wednesday, New York close
const row = (key, q) => briefRows({ [key]: { time: T, ...q } })[0];

test("a dearer dollar is a weaker rand, shown as bad news", () => {
  const r = row("zar", { price: 17.79, prev: 17.77 });
  assert.equal(r.text, "One US dollar costs 2c more than at the last close, so the rand is slightly weaker.");
  assert.equal(r.tag, "0.11% weaker");
  assert.equal(r.dir, -1);
});

test("a cheaper dollar is a stronger rand, and big moves use rand", () => {
  assert.match(row("zar", { price: 16.7, prev: 17.8 }).text, /costs R1\.10 less .* much stronger/);
  assert.equal(row("zar", { price: 17.771, prev: 17.77 }).tag, "No change");
});

test("the S&P 500 says closed or so far today, on New York's day", () => {
  assert.match(row("spx", { price: 7378, prev: 7318, open: false }).text, /closed higher on Wednesday\.$/);
  assert.match(row("spx", { price: 7300, prev: 7318, open: true }).text, /is down so far today\.$/);
});

test("words match the size and direction of the move", () => {
  assert.match(row("gold", { price: 100.01, prev: 100 }).text, /^Gold barely moved/);
  assert.match(row("gold", { price: 99.7, prev: 100 }).text, /^Gold slipped/);
  assert.match(row("oil", { price: 103, prev: 100 }).text, /^Oil jumped/);
  assert.equal(row("btc", { price: 99.4, prev: 100 }).tag, "−0.60%");
});

test("a missing or broken price is left out", () => {
  assert.deepEqual(briefRows({ zar: null, gold: { price: 0, prev: 1 }, oil: { price: 5 } }), []);
  assert.deepEqual(briefRows(undefined), []);
});

test("the title follows South African time", () => {
  assert.equal(briefTitle(new Date("2026-12-24T04:00:00Z")), "What moved while you slept");
  assert.equal(briefTitle(new Date("2026-12-24T09:00:00Z")), "What's moving today");
  assert.equal(briefTitle(new Date("2026-12-24T16:00:00Z")), "How the day went");
  assert.equal(briefTitle(new Date("2026-12-26T04:00:00Z")), "How markets ended the week");
});

test("the stamp says which day an old price is from", () => {
  const now = new Date("2026-12-24T04:00:00Z");
  assert.equal(briefStamp({ zar: { price: 1, prev: 1, time: Date.parse("2026-12-24T01:52:00Z") / 1000 } }, now), "Thursday 24 December, latest price 03:52");
  assert.match(briefStamp({ zar: { price: 1, prev: 1, time: Date.parse("2026-12-23T19:00:00Z") / 1000 } }, now), /latest price 21:00 on Wednesday$/);
});

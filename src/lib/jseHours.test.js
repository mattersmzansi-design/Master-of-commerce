// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { jseStatus, nextClosures, publicHolidays } from "./jseHours.js";
import { GUIDES, META, QUESTIONS, SHARES } from "./jseContent.js";

const at = (s) => jseStatus(new Date(`${s}+02:00`));

test("holidays match the government's lists for 2026 and 2027", () => {
  assert.deepEqual(Object.keys(publicHolidays(2026)).sort(), [
    "2026-01-01", "2026-03-21", "2026-04-03", "2026-04-06", "2026-04-27", "2026-05-01", "2026-06-16",
    "2026-08-09", "2026-08-10", "2026-09-24", "2026-12-16", "2026-12-25", "2026-12-26"]);
  assert.deepEqual(Object.keys(publicHolidays(2027)).sort(), [
    "2027-01-01", "2027-03-21", "2027-03-22", "2027-03-26", "2027-03-29", "2027-04-27", "2027-05-01", "2027-06-16",
    "2027-08-09", "2027-09-24", "2027-12-16", "2027-12-25", "2027-12-26", "2027-12-27"]);
});

test("a normal trading day", () => {
  assert.equal(at("2026-12-22T08:59").detail, "Opens today at 09:00, in 1 min");
  const open = at("2026-12-22T14:20");
  assert.equal(open.state, "open");
  assert.equal(open.detail, "Closes in 2 h 40 min");
  assert.ok(Math.abs(open.progress - 2 / 3) < 0.001);
  assert.equal(at("2026-12-22T09:00").progress, 0);
  assert.equal(at("2026-12-22T17:00").state, "closed");
  assert.equal(at("2026-12-22T17:00").detail, "Opens tomorrow at 09:00");
});

test("never says when the shorter days end", () => {
  const s = at("2026-12-24T13:00");
  assert.equal(s.state, "short");
  assert.equal(s.progress, null);
  assert.doesNotMatch(`${s.title} ${s.detail}`, /\d\d:\d\d/);
  assert.equal(at("2026-12-24T08:00").shortDay, true);
  assert.equal(at("2026-12-24T18:00").detail, "Opens on Monday at 09:00");
});

test("holidays, weekends and the days after them", () => {
  assert.equal(at("2026-12-25T11:00").detail, "Christmas Day. Opens on Monday at 09:00");
  assert.equal(at("2026-12-19T11:00").detail, "Opens on Monday at 09:00");
  assert.equal(at("2027-01-01T11:00").detail, "New Year's Day. Opens on Monday at 09:00");
  assert.equal(at("2027-03-25T18:00").detail, "Opens on Tuesday at 09:00"); // over the Easter weekend
  assert.equal(at("2027-12-27T10:00").state, "closed");
});

test("uses South African time wherever the reader is", () => {
  assert.equal(jseStatus(new Date("2026-12-22T07:00:00Z")).state, "open");
  assert.equal(jseStatus(new Date("2026-12-22T15:00:00Z")).state, "closed");
  assert.equal(jseStatus(new Date("2026-12-21T23:30:00Z")).today, "2026-12-22");
});

test("lists what's coming, skipping weekends", () => {
  assert.deepEqual(nextClosures(new Date("2026-12-24T06:00:00Z")).map((c) => [c.date, c.name]), [
    ["2026-12-24", "Shorter day"], ["2026-12-25", "Christmas Day"], ["2026-12-31", "Shorter day"], ["2027-01-01", "New Year's Day"]]);
  assert.equal(nextClosures(new Date("2027-01-01T06:00:00Z"))[0].label, "Fri 1 January 2027");
});

test("the page's words fit Google and its links are well formed", () => {
  assert.ok(META.title.length <= 60, `${META.title.length}`);
  assert.ok(META.description.length >= 140 && META.description.length <= 160, `${META.description.length}`);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const g of [...GUIDES, ...QUESTIONS.map((q) => q.read)]) assert.match(g.path, /^\/blog\/[a-z0-9-]+$/);
  assert.equal(SHARES.find((s) => s.name === "BHP").code, "BHG");
});

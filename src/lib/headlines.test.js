import { test } from "node:test";
import assert from "node:assert/strict";
import { isPriceForecast, pickHeadlines, sameStory } from "../../api/_news/headlines.js";

const NOW = Date.parse("2026-12-24T02:00:00Z");
const SOURCES = [{ slug: "bb", name: "Bloomberg" }, { slug: "mw", name: "MarketWatch" }, { slug: "za", name: "Moneyweb", sa: true }];
const item = (source, title, hoursAgo) => ({ source, title, url: "https://example.com/" + title.length, published_at: new Date(NOW - hoursAgo * 3600e3).toISOString() });
const titles = (items) => pickHeadlines(items, SOURCES, NOW).map((h) => h.title);

test("the same story from two outlets is shown once, naming the other", () => {
  const out = pickHeadlines([
    item("bb", "US and China Agree to Extend Trade Truce", 1),
    item("mw", "U.S. and China extend trade truce by six months as tensions mount over chip-export bill", 4),
  ], SOURCES, NOW);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].also, ["MarketWatch"]);
  assert.equal(sameStory("Gold holds gain as inflation data offers clues", "Oil falls as inflation data offers clues"), false);
});

test("share tips, adverts and personal columns are left out", () => {
  assert.deepEqual(titles([
    item("mw", "Dorchester Minerals: The Pullback I Was Waiting For (Rating Upgrade)", 1),
    item("mw", "3 stocks to buy before January", 1),
    item("mw", "‘My wife thinks I’d be foolish’: My brother needs $2,000", 1),
    item("za", "Moving money to or from SA? We’ve found a cheaper, easier way", 1),
    item("za", "Anglo agrees to sell its nickel mines", 1),
  ]), ["Anglo agrees to sell its nickel mines"]);
});

test("the top three include a South African outlet, and old news is dropped", () => {
  const t = pickHeadlines([
    item("bb", "Asian stocks gain on tech rebound", 1), item("mw", "Consumer spending stays solid", 2),
    item("bb", "Copper wavers in London", 1.5), item("za", "Cities lose 60% of the water they buy", 20), item("za", "Three day old news here", 72),
  ], SOURCES, NOW);
  assert.ok(t.slice(0, 3).some((h) => h.source === "Moneyweb"));
  assert.ok(!t.some((h) => h.title.startsWith("Three day")));
});

test("guesses about where a price is going are left out", () => {
  for (const t of [
    "Anthropic’s stock jumps 10% as analysts chart a path to more gains in 2027",
    "Naspers shares could double next year",
    "Why this mining stock has room to run",
    "Bitcoin poised to surge past $60,000",
    "Analysts see more upside for Capitec shares",
    "Stocks to End 2027 Up Significantly, Morgan Stanley's Entwistle Predicts",
    "Where the S&P 500 is headed in 2027",
    "Gold price forecast: what to expect",
    "The rand may weaken further",
    "Winners for 2027: the shares to own",
  ]) assert.equal(isPriceForecast(t), true, t);
});

test("official forecasts, scheduled events and past moves stay", () => {
  for (const t of [
    "Reserve Bank expects inflation to slow",
    "Fed set to cut rates in January",
    "Eskom to raise tariffs",
    "Carlsberg India Set to Debut as Liquor Makers Line Up IPOs",
    "Petrol price set to fall in January",
    "Asian Stocks Advance on Tech Rebound",
    "Gold Holds Gain as Inflation Data Offers Clues to Fed Rate Path",
    "Stocks slip as electricity tariffs set to rise",
    "Interest rates in 2026: two hikes, four holds – Here’s what analysts are saying about 2027",
    "Bitcoin slips back to $47,000 as inflation data points to more rate hikes",
    "JSE to close early on Christmas Eve",
    "SEC, CFTC face political headwinds as they reshape crypto, prediction markets regulation",
    "Oil falls after Opec says it will raise output",
  ]) assert.equal(isPriceForecast(t), false, t);
});

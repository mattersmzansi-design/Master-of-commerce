/* global process */
// Vercel serverless function: the four market prices in the home page's brief, plus a month of the rand.
// Yahoo Finance's chart feed is free but unofficial and limits how often it answers, so prices are
// fetched one at a time, cached for 10 minutes and have a second source. A price that still fails is
// left out, and the page shows TradingView's for it.

const SYMBOLS = { zar: "ZAR=X", spx: "^GSPC", gold: "GC=F", oil: "BZ=F" };

const lastGood = {}; // survives between requests while the function stays warm
const MAX_AGE = 6 * 3600 * 1000;

async function chart(symbol, query) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${query}`, {
    headers: { "User-Agent": "MzansiMoneyMatters/1.0 (+https://www.mzansimoneymatters.co.za)" },
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).chart.result[0];
}

async function quote(symbol) {
  // Take previousClose from the one-day chart. Working it out from daily history is wrong for oil
  // and gold: when a futures contract expires, yesterday's price there belongs to the old contract.
  const { meta } = await chart(symbol, "range=1d&interval=1h");
  const { regularMarketPrice: price, previousClose: prev, regularMarketTime: time } = meta;
  if (!(price > 0) || !(prev > 0)) throw new Error("no price");
  const session = meta.currentTradingPeriod?.regular;
  const now = Date.now() / 1000;
  return { price, prev, time, open: Boolean(session && now >= session.start && now < session.end && now - time < 1800) };
}

// Second choice for the rand, shares and gold: Twelve Data, with the key the site already has.
// Oil isn't on its free plan. Only asked when Yahoo doesn't answer, to stay inside its daily limit.
const TWELVE = { zar: "USD/ZAR", spx: "SPX", gold: "XAU/USD" };

async function twelve(key) {
  const apiKey = process.env.TWELVEDATA_API_KEY;
  if (!apiKey || !TWELVE[key]) throw new Error("no second source");
  const r = await fetch(`https://api.twelvedata.com/quote?symbol=${encodeURIComponent(TWELVE[key])}&apikey=${apiKey}`, { signal: AbortSignal.timeout(5000) });
  const q = await r.json();
  const price = Number(q.close), prev = Number(q.previous_close);
  if (!(price > 0) || !(prev > 0)) throw new Error(`Twelve Data has no ${key}`);
  if (key === "spx" && price < 1000) throw new Error("that SPX isn't the index");
  return { price, prev, time: Number(q.last_quote_at || q.timestamp), open: q.is_market_open === true };
}

// The rand's daily rates from the European Central Bank, through Frankfurter: free, open, no key.
async function month() {
  const from = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10);
  const r = await fetch(`https://api.frankfurter.dev/v1/${from}..?base=USD&symbols=ZAR`, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  // The ECB publishes at about 16:00 in Frankfurt.
  return Object.entries((await r.json()).rates).map(([day, v]) => [Date.parse(`${day}T15:00:00Z`) / 1000, v.ZAR]);
}

async function remember(key, load) {
  try {
    lastGood[key] = { at: Date.now(), value: await load() };
  } catch (err) {
    console.error(`brief ${key}:`, err.message);
  }
  const kept = lastGood[key];
  return kept && Date.now() - kept.at < MAX_AGE ? kept.value : null;
}

export default async function handler(req, res) {
  const quotes = {};
  for (const [key, symbol] of Object.entries(SYMBOLS)) {
    const q = await remember(key, () => quote(symbol).catch((err) => {
      console.error(`brief ${key}: Yahoo ${err.message}`);
      return twelve(key);
    }));
    if (q) quotes[key] = q;
  }
  const randMonth = (await remember("randMonth", month)) || [];
  if (!quotes.zar && randMonth.length > 1) {
    const [[, prev], [time, price]] = randMonth.slice(-2);
    quotes.zar = { price, prev, time, open: false };
  }
  const complete = Object.keys(quotes).length === Object.keys(SYMBOLS).length;
  res.setHeader("Cache-Control", `public, s-maxage=${complete ? 600 : 60}, stale-while-revalidate=1800`);
  res.status(200).json({ quotes, randMonth });
}

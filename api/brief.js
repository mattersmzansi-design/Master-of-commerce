// Vercel serverless function: the four market prices in the home page's brief, plus a month of the rand.
// Yahoo Finance's chart feed is free but unofficial and limits how often it answers, so prices are
// fetched one at a time and cached for 10 minutes. A price that fails is left out; the page copes.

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

async function month(symbol) {
  const { timestamp, indicators } = await chart(symbol, "range=1mo&interval=1d");
  return timestamp.map((t, i) => [t, indicators.quote[0].close[i]]).filter(([, c]) => c > 0).map(([t, c]) => [t, Math.round(c * 100) / 100]);
}

async function remember(key, load) {
  for (const wait of [0, 1500]) { // one retry, after a pause, when the feed says it's busy
    try {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      lastGood[key] = { at: Date.now(), value: await load() };
      break;
    } catch (err) {
      console.error(`brief ${key}:`, err.message);
    }
  }
  const kept = lastGood[key];
  return kept && Date.now() - kept.at < MAX_AGE ? kept.value : null;
}

export default async function handler(req, res) {
  const quotes = {};
  for (const [key, symbol] of Object.entries(SYMBOLS)) {
    const q = await remember(key, () => quote(symbol));
    if (q) quotes[key] = q;
  }
  const randMonth = (await remember("randMonth", () => month(SYMBOLS.zar))) || [];
  const complete = Object.keys(quotes).length === Object.keys(SYMBOLS).length;
  res.setHeader("Cache-Control", `public, s-maxage=${complete ? 600 : 60}, stale-while-revalidate=1800`);
  res.status(200).json({ quotes, randMonth });
}

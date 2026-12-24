// The morning brief's words. Every sentence is built from the numbers in the price feed, so it
// can't say something the price doesn't. Describes what happened; never advice or a forecast.

const SAST = "Africa/Johannesburg";
const num = (n, d) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const weekday = (seconds, timeZone) => new Date(seconds * 1000).toLocaleDateString("en-GB", { timeZone, weekday: "long" });

export const change = ({ price, prev }) => ((price - prev) / prev) * 100;

const signed = (pct) => {
  const r = Math.abs(pct) < 0.005 ? 0 : pct;
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${num(Math.abs(r), 2)}%`;
};

function verb(pct) {
  const a = Math.abs(pct);
  if (a < 0.1) return "barely moved";
  if (pct > 0) return a < 0.5 ? "edged up" : a < 2 ? "rose" : "jumped";
  return a < 0.5 ? "slipped" : a < 2 ? "fell" : "dropped sharply";
}

function rand(q) {
  const cents = Math.round((q.price - q.prev) * 100);
  const pct = change(q);
  const base = { key: "zar", name: "US dollar in rand", value: `R${num(q.price, 2)}` };
  if (cents === 0) return { ...base, tag: "No change", dir: 0, text: "One US dollar costs about the same as at the last close." };
  const weaker = cents > 0;
  const size = Math.abs(cents) >= 100 ? `R${num(Math.abs(cents) / 100, 2)}` : `${Math.abs(cents)}c`;
  const how = Math.abs(pct) < 0.3 ? "slightly " : Math.abs(pct) >= 1.5 ? "much " : "";
  const word = weaker ? "weaker" : "stronger";
  return {
    ...base, dir: weaker ? -1 : 1, tag: `${num(Math.abs(pct), 2)}% ${word}`,
    text: `One US dollar costs ${size} ${weaker ? "more" : "less"} than at the last close, so the rand is ${how}${word}.`,
  };
}

function shares(q) {
  const pct = change(q);
  const flat = Math.abs(pct) < 0.1;
  const what = "The S&P 500, which tracks about 500 of the biggest US companies,";
  const text = q.open
    ? `${what} is ${flat ? "flat" : pct > 0 ? "up" : "down"} so far today.`
    : `${what} closed ${flat ? "flat" : pct > 0 ? "higher" : "lower"} on ${weekday(q.time, "America/New_York")}.`;
  return { key: "spx", name: "S&P 500", value: num(q.price, 0), tag: signed(pct), dir: Math.sign(pct), text };
}

const simple = (key, name, value, lead, why) => (q) => {
  const pct = change(q);
  return { key, name, value: value(q.price), tag: signed(pct), dir: Math.sign(pct), text: `${lead} ${verb(pct)}. ${why}` };
};

const ROWS = {
  zar: rand,
  spx: shares,
  gold: simple("gold", "Gold, per ounce", (p) => `$${num(p, 0)}`, "Gold", "South Africa mines it, so its price matters here."),
  oil: simple("oil", "Brent oil, per barrel", (p) => `$${num(p, 2)}`, "Oil", "It feeds into what we pay for petrol."),
  btc: simple("btc", "Bitcoin", (p) => `$${num(p, 0)}`, "Over the past 24 hours, bitcoin", "It trades day and night, weekends included."),
};

const usable = (q) => q && q.price > 0 && q.prev > 0;

/** The rows to show, in order. A price we don't have is left out, never guessed. */
export function briefRows(quotes) {
  return Object.keys(ROWS).filter((k) => usable(quotes?.[k])).map((k) => ROWS[k](quotes[k]));
}

export function briefTitle(now = new Date()) {
  const sast = new Date(now.toLocaleString("en-US", { timeZone: SAST }));
  if ([0, 6].includes(sast.getDay())) return "How markets ended the week";
  const h = sast.getHours();
  if (h < 10) return "What moved while you slept";
  return h < 17 ? "What's moving today" : "How the day went";
}

/** "Thursday 24 December, latest price 03:52" from the newest price we have. */
export function briefStamp(quotes, now = new Date()) {
  const day = `${now.toLocaleDateString("en-GB", { timeZone: SAST, weekday: "long" })} ${now.toLocaleDateString("en-GB", { timeZone: SAST, day: "numeric", month: "long" })}`;
  const times = Object.values(quotes || {}).filter(usable).map((q) => q.time).filter(Boolean);
  if (!times.length) return day;
  const at = new Date(Math.max(...times) * 1000);
  const same = at.toLocaleDateString("en-GB", { timeZone: SAST }) === now.toLocaleDateString("en-GB", { timeZone: SAST });
  const clock = at.toLocaleTimeString("en-GB", { timeZone: SAST, hour: "2-digit", minute: "2-digit" });
  return `${day}, latest price ${clock}${same ? "" : ` on ${weekday(at / 1000, SAST)}`}`;
}

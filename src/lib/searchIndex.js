// Everything the header search can find: the site's pages, plus the articles and
// Substack posts that App.jsx adds once they load.
// Each entry: { title, subtitle, path, kind }; kind is the tag on the result row.

const PAGES = [
  { title:"Home",               subtitle:"Today's brief: articles, headlines and prices",         path:"/",            kind:"Page" },
  { title:"News",               subtitle:"Latest business headlines and our articles",            path:"/news",        kind:"Page" },
  { title:"Blog",               subtitle:"Plain-English guides to South African and global markets", path:"/blog",     kind:"Page" },
  { title:"JSE",               subtitle:"Is the market open, Top 40, share prices and answers",  path:"/jse",     kind:"Page" },
  { title:"US Markets",         subtitle:"S&P 500, NYSE and Nasdaq shares, biggest movers",       path:"/nyse",        kind:"Page" },
  { title:"Crypto",             subtitle:"Bitcoin, Ethereum and the top 100 coins",               path:"/crypto",      kind:"Page" },
  { title:"Prediction Markets", subtitle:"Polymarket odds on politics, crypto and economics",     path:"/predictions", kind:"Page" },
  { title:"Economic Calendar",  subtitle:"Inflation, interest rates, jobs and GDP release dates", path:"/calendar",    kind:"Page" },
];

let extras = []; // populated at runtime by dynamic sources (Substack, live news, …)

// Merge a batch of runtime items into the searchable set. Call this once at
// app start for each async source (see App.jsx). Deduped by title+path so
// React StrictMode's double-invoked useEffects don't create duplicate results.
export function addToIndex(items) {
  const seen = new Set(extras.map(x => x.title + "|" + x.path));
  for (const it of items) {
    if (!it) continue;
    const key = it.title + "|" + it.path;
    if (seen.has(key)) continue;
    seen.add(key);
    extras.push(it);
  }
}

// Query: split on whitespace, every word must appear somewhere in title+subtitle
// (case-insensitive). Ranks title-hits above subtitle-hits, and full-word
// title matches above partial ones. Returns up to `limit` results.
export function search(query, limit = 12) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);

  const scored = [];
  for (const item of [...PAGES, ...extras]) {
    const title = item.title.toLowerCase();
    const sub   = item.subtitle.toLowerCase();
    let score = 0;
    let allWordsMatch = true;
    for (const w of words) {
      const inTitle = title.includes(w);
      const inSub   = sub.includes(w);
      if (!inTitle && !inSub) { allWordsMatch = false; break; }
      if (inTitle) score += (` ${title} `.includes(` ${w} `) ? 3 : 2);
      else score += 1;
    }
    if (allWordsMatch) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.item);
}

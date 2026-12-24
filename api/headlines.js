// Vercel serverless function: business headlines for the home and News pages, from the feeds in
// _news/sources.js marked `site: true`. Titles and links only; the story is read at its source.

import { SOURCES } from "./_news/sources.js";
import { fetchAllFeeds } from "./_news/rss.js";
import { pickHeadlines } from "./_news/headlines.js";

export default async function handler(req, res) {
  const sources = SOURCES.filter((s) => s.site);
  const { items, errors } = await fetchAllFeeds(sources);
  errors.forEach((e) => console.error("headlines:", e));
  const headlines = pickHeadlines(items, sources);
  res.setHeader("Cache-Control", `public, s-maxage=${headlines.length ? 600 : 60}, stale-while-revalidate=3600`);
  res.status(200).json({ headlines });
}

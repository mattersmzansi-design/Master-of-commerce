// Fetch and parse RSS / Atom feeds without any npm dependency.
//
// Deliberately lenient: we only need title, link, pubDate and description.
// Each RSS source formats these slightly differently; this handles RSS 2.0
// and basic Atom.

// Say who we are. If a site refuses this, drop it from sources.js; never disguise the request.
const UA = "MzansiMoneyMatters-NewsAgg/1.0 (+https://www.mzansimoneymatters.co.za)";

export async function fetchFeed(source) {
  const r = await fetch(source.url, {
    headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml, */*" },
    signal: AbortSignal.timeout(12_000),
    redirect: "follow",
  });
  if (!r.ok) throw new Error(`${source.slug}: HTTP ${r.status}`);
  const xml = await r.text();
  return parseFeed(xml, source);
}

/** Parse the XML and return an array of {source, title, url, summary, published_at}. */
function parseFeed(xml, source) {
  const items = [];
  // RSS <item>…</item> or Atom <entry>…</entry>
  const blockRe = /<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = blockRe.exec(xml))) {
    const block = m[2];
    const title = textOf(block, "title");
    const link = linkOf(block);
    const desc = textOf(block, "description") || textOf(block, "summary") || textOf(block, "content");
    const date = textOf(block, "pubDate") || textOf(block, "published") || textOf(block, "updated");
    if (!title || !link) continue;
    items.push({
      source: source.slug,
      title: title.slice(0, 500),
      url: link,
      summary: desc ? stripHtml(desc).slice(0, 800) : null,
      published_at: date ? safeDate(date) : null,
    });
  }
  return items;
}

function textOf(block, tag) {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  if (!m) return null;
  return decodeEntities(unwrapCdata(m[1])).trim();
}

/** Grabs <link>…</link> OR Atom's <link href="…" /> */
function linkOf(block) {
  const rss = block.match(/<link\b[^>]*>([^<]+)<\/link>/i);
  if (rss) return rss[1].trim();
  const atom = block.match(/<link\b[^>]*\bhref="([^"]+)"/i);
  if (atom) return atom[1].trim();
  // Fallback: guid that looks like a url
  const guid = block.match(/<guid\b[^>]*>([^<]+)<\/guid>/i);
  if (guid && /^https?:\/\//.test(guid[1])) return guid[1].trim();
  return null;
}

function unwrapCdata(s) { return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"); }
function stripHtml(s) { return s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
const NAMED = { lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", amp: "&" };
function decodeEntities(s) {
  return s.replace(/&amp;(?=#|[a-z]+;)/g, "&").replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (all, hex, dec, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? all;
    const code = parseInt(hex || dec, hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}
function safeDate(s) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/** Fetch all sources in parallel; failed ones are reported but don't break the run. */
export async function fetchAllFeeds(sources) {
  const results = await Promise.allSettled(sources.map(fetchFeed));
  const items = [];
  const errors = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...r.value);
    else errors.push(`${sources[i].slug}: ${r.reason?.message || r.reason}`);
  });
  return { items, errors };
}

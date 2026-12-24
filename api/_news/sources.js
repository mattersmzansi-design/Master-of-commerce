// The feeds the news pipeline watches. Edit this list to swap sources —
// the pipeline reads from here on every run, no other change needed.
//
// To add/remove: keep the shape {slug, name, url}. slug is a short lowercase
// identifier used in the DB (stays stable forever); name is what we show in
// the email / article attribution; url is the RSS feed. site: true also shows its headlines on
// the home and News pages; sa: true marks a South African outlet.
//
// All 9 below answered our own named user agent on 24 December 2026. If one starts
// returning 403 it is refusing automated reading: remove it and pick another source.

export const SOURCES = [
  // ── SA finance & business (3) ────────────────────────────────────────────
  { slug: "moneyweb",      name: "Moneyweb",          url: "https://www.moneyweb.co.za/feed/", site: true, sa: true },
  { slug: "citizen",       name: "The Citizen",       url: "https://www.citizen.co.za/business/feed/", site: true, sa: true },
  { slug: "techcentral",   name: "TechCentral",    url: "https://techcentral.co.za/feed/", site: true, sa: true },

  // ── Global markets & business (4) ────────────────────────────────────────
  { slug: "bloomberg",     name: "Bloomberg Markets", url: "https://feeds.bloomberg.com/markets/news.rss", site: true },
  { slug: "marketwatch",   name: "MarketWatch",       url: "https://feeds.content.dowjones.io/public/rss/mw_topstories", site: true },
  { slug: "investing",     name: "Investing.com",     url: "https://www.investing.com/rss/news.rss" },
  { slug: "benzinga",      name: "Benzinga",          url: "https://www.benzinga.com/feed" },

  // ── Crypto (2) ───────────────────────────────────────────────────────────
  { slug: "coindesk",      name: "CoinDesk",          url: "https://www.coindesk.com/arc/outboundfeeds/rss/", site: true },
  { slug: "theblock",      name: "The Block",         url: "https://www.theblock.co/rss.xml" },
];

export const SOURCE_BY_SLUG = Object.fromEntries(SOURCES.map(s => [s.slug, s]));

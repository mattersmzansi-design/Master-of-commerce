// Picks the headlines the site shows from the news feeds: business news from the last two days,
// without share tips, price predictions, adverts or personal-advice columns. Each links to the original report.

const HOUR = 3600 * 1000;
const SKIP = [
  /\b(price targets?|top picks?|rating (up|down)grade|strong buy|time to (buy|sell)|buy (now|the dip)|should (you|i))\b/i,
  /\b(stocks?|shares) (to|you should) (buy|sell|own|watch|hold)\b/i,
  /\bbest\b.*\bstocks\b/i,
  /^latest .* news and analysis/i,
  /\b(i|i'm|i'd|i've|my)\b/i,                       // "My brother needs $2,000…"
  /\b(sponsored|partner content|promoted|we've found)\b/i,
  /\b(lotto|powerball|horoscope|crossword)\b/i,
];

// Guesses about where a price is going: "path to more gains", "bitcoin could hit $60,000". Each needs
// a market word as well, so official forecasts ("Reserve Bank expects inflation to slow", "petrol
// price set to fall") and moves that already happened still get through.
const MARKET = String.raw`(?:stocks?|shares?|equit(?:y|ies)|index(?:es)?|indices|s&p(?: 500)?|nasdaq|dow|top 40|all share|jse|yields?|bitcoin|btc|ether(?:eum)?|xrp|crypto|solana|gold|silver|oil|rand)`;
const MOVE = "(?:rise|fall|climb|drop|soar|surge|rally|rebound|crash|plunge|sink|jump|slump|slide|double|triple|gain|outperform|hit|reach|top|weaken|strengthen)";
const LINK = "(?:as|after|on|while|amid|because|before|when)"; // what follows is a reason, not the price's own future
const FORECASTS = [
  String.raw`\b${MARKET}\b(?: (?!${LINK}\b)[\w'&,.-]+){0,4} (?:(?:poised|set|likely|expected|ready|tipped) to|could|may|might|will|to)(?: \w+)? ${MOVE}\b`,
  String.raw`\b${MARKET}\b.* to (?:end|finish) (?:20\d\d|the year)\b`,
  String.raw`\bpath to (?:more|further|new|fresh) (?:gains|highs|upside)\b`,
  String.raw`\b(?:gains|upside|downside|losses|pain|highs) (?:ahead|to come|in store|in 20\d\d|next year)\b`,
  String.raw`\broom to (?:run|rise|grow|fall)\b`,
  String.raw`\b(?:analysts?|strategists?|experts?|bulls|bears|traders|wall street)\b.* (?:sees?|expects?|says?|charts?|forecasts?|eyes?|bets?)\b.* (?:gains|upside|downside|rally|new highs|higher|lower|losses)\b`,
  String.raw`\bsees?\b.* at \$?\d`,
  String.raw`\bwhere\b.* (?:headed|heading|going)\b`,
  String.raw`\b(?:price|market|stock|share)s? (?:predictions?|outlook|forecasts?)\b`,
  String.raw`\b(?:outlook|forecasts?|predictions?) for\b`,
  String.raw`\b(?:predicts?|predictions?)\b(?! markets?)`,
  String.raw`\b(?:stocks|shares|winners|picks) for 20\d\d\b`,
].map((p) => new RegExp(p, "i"));
const HAS_MARKET = new RegExp(String.raw`\b${MARKET}\b`, "i");

/** Is this headline a guess about where a share, coin, index or commodity price is going? */
export const isPriceForecast = (title) => {
  const t = plain(title);
  return HAS_MARKET.test(t) && FORECASTS.some((re) => re.test(t));
};

const SMALL = new Set("a an and as at by for from has have in is it its of on or over says the their to up with after amid into will be are was that this than more new".split(" "));

const plain = (t) => t.replace(/[‘’]/g, "'").replace(/U\.S\./g, "US").replace(/U\.K\./g, "UK");
const tidy = (t) => t.replace(/^live updates?:\s*/i, "").replace(/:\s*markets wrap$/i, "").replace(/\s*\[(watch|video|listen)\]\s*$/i, "").trim();
const words = (t) => new Set(plain(t).toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 1 && !SMALL.has(w)) || []);

/** Two headlines are the same story if most (70%) of the shorter one's words are in the other. */
export function sameStory(a, b) {
  const x = words(a), y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared >= 4 && shared / Math.min(x.size, y.size) >= 0.7;
}

export function pickHeadlines(items, sources, now = Date.now()) {
  const bySlug = Object.fromEntries(sources.map((s) => [s.slug, s]));
  const fresh = items
    .map((i) => ({ title: tidy(i.title), url: i.url, slug: i.source, at: Date.parse(i.published_at) }))
    .filter((i) => /^https?:\/\//.test(i.url) && i.at <= now + HOUR && now - i.at < 48 * HOUR && !SKIP.some((re) => re.test(plain(i.title))) && !isPriceForecast(i.title))
    .sort((a, b) => b.at - a.at);

  const stories = [];
  for (const i of fresh) {
    const twin = stories.find((s) => sameStory(s.title, i.title));
    if (!twin) stories.push({ ...i, also: [] });
    else if (twin.slug !== i.slug && !twin.also.includes(i.slug)) twin.also.push(i.slug);
  }
  // A story counts as six hours newer for each extra outlet, and as four hours newer when a
  // South African outlet carries it.
  const local = (s) => [s.slug, ...s.also].some((x) => bySlug[x]?.sa);
  const rank = (s) => s.at + s.also.length * 6 * HOUR + (local(s) ? 4 * HOUR : 0);
  stories.sort((a, b) => rank(b) - rank(a));

  // The first three go on the home page: one per outlet, and at least one South African.
  const top = [];
  for (const s of stories) if (top.length < 3 && !top.some((t) => t.slug === s.slug)) top.push(s);
  if (!top.some((s) => bySlug[s.slug]?.sa)) {
    const home = stories.find((s) => bySlug[s.slug]?.sa);
    if (home) top.splice(-1, 1, home);
  }
  return [...top, ...stories.filter((s) => !top.includes(s))].slice(0, 30).map((s) => ({
    title: s.title, url: s.url, source: bySlug[s.slug]?.name || s.slug,
    publishedAt: new Date(s.at).toISOString(), also: s.also.map((x) => bySlug[x]?.name || x),
  }));
}

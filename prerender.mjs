// Prerender every route in public/sitemap.xml to real HTML.
//
// WHY: Vite+React ships a 3KB empty <div id="root"> as the HTML — Googlebot
// has nothing to index, so every route sits in GSC's "Discovered — not
// indexed" bucket. We fix that by writing per-route index.html files with
// hand-crafted preview content (headings, intro paragraph, keywords Google
// cares about) baked into the body. React's createRoot() replaces the
// content when the browser hydrates, so real users see the full live app.
//
// WHY NOT a headless browser: Playwright/Puppeteer need system libs that
// aren't present on Vercel's build container. First attempt failed silently
// and the site reverted to the pre-prerender deploy. Hand-written content
// has zero dependencies and always runs.

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { META as JSE_META } from './src/lib/jseContent.js';
import { jseMarkup } from './src/lib/jseMarkup.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, 'dist');
const BASE = 'https://www.mzansimoneymatters.co.za';

// One entry per fixed page. `preview` is what crawlers and slow connections see before
// React loads, so it may only describe things that are really on the page.
const ROUTES = [
  {
    path: '/',
    title: "Today's Market Brief — Mzansi Money Matters",
    description: "The rand, US shares, gold, oil and bitcoin in plain sentences, the three business stories to know, and what's coming up.",
    preview: `
      <h1>Today's market brief</h1>
      <p>What moved in the rand, US shares, gold, Brent oil and bitcoin, each explained in one plain sentence.</p>
      <h2>Three stories to know</h2>
      <p>The business headlines that matter most right now, from South African and global outlets. <a href="/news">All of today's headlines</a></p>
      <h2>Understand it</h2>
      <p>Plain-English guides to the JSE, the rand and investing words. <a href="/blog">All guides</a></p>
      <h2>Coming up</h2>
      <p>Economic releases that can move markets. <a href="/calendar">Full calendar</a></p>
      <p><a href="/jse">JSE</a> · <a href="/nyse">US Markets</a> · <a href="/crypto">Crypto</a> · <a href="/predictions">Predictions</a></p>
    `,
  },
  {
    path: '/news',
    title: "News — Mzansi Money Matters",
    description: "Business headlines from the wires and our own plain-English articles on South African and global markets.",
    preview: `
      <h1>News</h1>
      <p>The latest business headlines, each linking to the original report, and our own plain-English articles on the JSE, the rand, US shares, crypto and the South African economy.</p>
      <p><a href="/blog">All our articles</a></p>
    `,
  },
  {
    path: '/predictions',
    title: "Prediction Markets — Mzansi Money Matters",
    description: "Live Polymarket odds on politics, crypto and economics. Educational, not financial advice.",
    preview: `
      <h1>Prediction Markets</h1>
      <p>What traders on Polymarket are currently pricing for political, crypto and economic events, with the odds, the 24-hour trading volume and a link to each market.</p>
      <p>Educational information, not a forecast and not a recommendation to trade or bet.</p>
    `,
  },
  {
    path: '/jse',
    title: `${JSE_META.title} · Mzansi Money Matters`,
    description: JSE_META.description,
    preview: jseMarkup(),
  },
  {
    path: '/nyse',
    title: "US Markets — Mzansi Money Matters",
    description: "S&P 500 chart, prices for the biggest US shares, and today's top gainers and losers on the NYSE and Nasdaq, with US trading hours in SA time.",
    preview: `
      <h1>US Markets</h1>
      <p>An S&amp;P 500 chart, prices for Apple, Microsoft, Nvidia, Alphabet, Amazon, Meta, Tesla and JPMorgan, New York prices for South African companies such as Gold Fields and Sasol, and today's most active shares, gainers and losers.</p>
    `,
  },
  {
    path: '/crypto',
    title: "Crypto Prices — Mzansi Money Matters",
    description: "Live prices for Bitcoin, Ethereum and the top 100 cryptocurrencies by market cap, from CoinGecko.",
    preview: `
      <h1>Cryptocurrency Markets</h1>
      <p>Live prices for Bitcoin, Ethereum and the top 100 coins by market cap, with 24-hour change, 7-day chart, market cap and trading volume. Data from CoinGecko.</p>
    `,
  },
  {
    path: '/calendar',
    title: "Economic Calendar — Mzansi Money Matters",
    description: "Upcoming inflation, interest rate, jobs and GDP releases for South Africa, the US, the eurozone, the UK, China and Japan.",
    preview: `
      <h1>Economic Calendar</h1>
      <p>Upcoming economic releases for South Africa, the US, the eurozone, the UK, China and Japan, with the forecast and the previous figure.</p>
    `,
  },
  {
    path: '/legal',
    title: "Legal &amp; Compliance — Mzansi Money Matters",
    description: "Financial disclaimer, terms of use and POPIA-aligned privacy policy for Mzansi Money Matters.",
    preview: `
      <h1>Legal &amp; Compliance</h1>
      <p>The rules of the road for using Mzansi Money Matters — a financial disclaimer, the site's terms of use, and how we treat your personal information under POPIA.</p>
      <h2>Financial Disclaimer</h2>
      <p>Mzansi Money Matters is <strong>not a licensed financial services provider</strong>. The site publishes market news, live and delayed price data, sector commentary, prediction-market snapshots and the personal writing of its editor — all for general information and education only. Nothing on this site constitutes personal financial advice, a recommendation, or a solicitation to buy or sell any security.</p>
      <h2>Terms of Use</h2>
      <p>Permitted and prohibited use, intellectual property, limitation of liability and governing law (South Africa).</p>
      <h2>Privacy Policy (POPIA)</h2>
      <p>What we collect (anonymous analytics, newsletter signups via Substack, emails you send us), what we don't (no cookies, no personally identifiable tracking), and your rights under POPIA — access, correction, deletion, objection and complaint to the Information Regulator.</p>
    `,
  },
];

// Read the Vite-built template and keep its asset script references intact.
const template = readFileSync(join(DIST, 'index.html'), 'utf8');

// Keep an untouched copy for the blog: api/blog-page.js fills it with each article's HTML at
// request time (articles come from MMM BLADE SEO, so they can't be written at build time).
writeFileSync(join(DIST, '_shell.html'), template);

const results = [];

for (const route of ROUTES) {
  const canonical = BASE + route.path;
  let html = template
    // Replace <title>
    .replace(/<title>[^<]*<\/title>/, `<title>${route.title}</title>`)
    // Replace the top-of-head description (the one hard-coded in index.html)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${route.description}">`
    )
    // Replace og:title + og:description + og:url
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${route.title}">`
    )
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${route.description}">`
    )
    .replace(
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${canonical}">`
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${route.title}">`
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${route.description}">`
    )
    // Inject canonical before </head> (none exists in the template)
    .replace('</head>', `  <link rel="canonical" href="${canonical}">\n  </head>`)
    // Inject the preview content into the root. React's createRoot() will
    // replace this on hydration — see src/main.jsx — so real users never
    // see the preview, only Googlebot and link-preview crawlers do.
    .replace(
      '<div id="root"></div>',
      `<div id="root"><div style="max-width:900px;margin:0 auto;padding:40px 24px;font-family:system-ui,-apple-system,sans-serif;color:#012030;line-height:1.6">${route.preview}</div></div>`
    );

  const outPath = route.path === '/'
    ? join(DIST, 'index.html')
    : join(DIST, route.path.replace(/^\//, ''), 'index.html');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html);
  const size = (Buffer.byteLength(html) / 1024).toFixed(1);
  results.push(`  ✓ ${route.path.padEnd(14)} → ${outPath.replace(DIST, 'dist')}  (${size} KB)`);
}

console.log(`→ Prerendering ${ROUTES.length} routes with static templates (no browser)`);
console.log(results.join('\n'));
console.log(`\n✓ Prerender complete — ${ROUTES.length}/${ROUTES.length} routes written`);

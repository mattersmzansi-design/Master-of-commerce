# Project briefer — where we are today

> A one-glance status of the site. This file is the **source of truth** for the
> branded `mzansi-briefer.pdf` alongside it — edit the lists below, then run
> `node docs/render-pdfs.mjs` to rebuild the PDF.
>
> **Last updated:** 2026-12-24 · Codename: Genesis 🧬

---

## Live & working

- **New masthead — mobile & desktop** — Full-bleed bar with the brand badge (logo + MZANSI MONEY MATTERS + cyan tagline), menu on the left, ✉ Subscribe on the right. Same design language across phone and laptop.
- **Site-wide search (desktop)** — Finds the site's pages, every published article and Substack posts.
- **Substack integration** — Ntokozo's latest 3 posts pull from `ntokozocele.substack.com/feed` (via a Vercel serverless function) and show as a "Ntokozo's take" section on the News page, brand-styled, click-through to Substack. Substack posts also appear in site-wide search tagged "SUBSTACK".
- **Newsletter signup via Substack** — The ✉ Subscribe button on both mobile and desktop links straight to Ntokozo's Substack signup. One list, one place to write from, one place to send campaigns.
- **Socials + contact** — Instagram, X and Facebook icons in the footer + mobile burger menu, plus the `info@mzansimoneymatters.co.za` email as an orange button. Handles live in one file (`src/lib/socials.jsx`) so adding TikTok / LinkedIn / YouTube / WhatsApp later is a one-line edit.
- **Real market data** — TradingView widgets for the S&P 500, Nasdaq 100, rand, gold, Brent oil, big US shares, US gainers and losers, and South African companies that trade in New York. No JSE share prices: TradingView doesn't allow them on other websites.
- **Live crypto data** — CoinGecko powers the Crypto page — no key needed, generous free tier.
- **JSE page** — `/jse` says whether the JSE is open (from the clock and SA public holidays), links to free Top 40, All Share and share prices, shows live rand and South African fund charts, and answers seven common searches with sources. The page and the HTML Google reads share one file (`src/lib/jseContent.js`).
- **Economic Calendar** — Real upcoming releases for SA, the US, the eurozone, the UK, China and Japan, from TradingView.
- **Home: the morning brief** — The rand, S&P 500, gold, oil and bitcoin, each in one plain sentence built from the real price; three stories to know; guides; the rand's month; what's coming up. Prices come from Yahoo Finance (free but unofficial), then Twelve Data, then the European Central Bank for the rand. TradingView fills any gap.
- **Headlines** — From Moneyweb, The Citizen, TechCentral, Bloomberg, MarketWatch and CoinDesk, linking to the original. Share tips, adverts and advice columns are left out, and a story two outlets carry shows once.
- **Prediction Markets page** — `/predictions` renders live Polymarket odds on politics, crypto and business events. Server-side filters to those three categories with a keyword blocklist that keeps sports/celebrity/tasteless markets out. Each card shows the leading outcome as a colour-graded probability, the full YES/NO (or top-3 for multi-outcome) split, 24h volume, and a click-out to Polymarket. Same compliance framing as `/sectors` — educational-only banner + "market pricing" language, never "buy/sell". Fills the slot vacated by Soccer Betting.
- **Analytics & Speed Insights** — Vercel Web Analytics + Speed Insights wired into the app root. Cookie-less, POPIA-friendly, no consent banner needed. Owner sees page views / top pages / referrers / real-world Core Web Vitals in the Vercel dashboard.
- **Legal & Compliance page** — `/legal` covers the Financial Disclaimer (not a licensed FSP, data may be delayed/wrong, third-party embeds carry own terms), Terms of Use (permitted/prohibited use, IP, SA governing law), and Privacy Policy (POPIA-aligned — what we collect, what we don't, your rights). Footer's bottom row links to each section. Boilerplate-quality; owner should have a lawyer review before big paid-traffic push.
- **Crypto detail panel** — Tapping a coin opens its price, chart and stats. Starred coins are remembered on the reader's device.
- **Blog (from MMM BLADE SEO)** — `/blog` and `/blog/<article>` show articles published in MMM BLADE SEO, in the "briefing with side rail" layout (key takeaways, contents and related articles beside the text; above it on phones). Each article is sent as real HTML with its own title, description, canonical link and Article + breadcrumb structured data, so Google reads it without running JavaScript. Articles are read from the feed address in the Vercel variable `MMM_BLOG_FEED`; without it the blog says "No articles yet". Footer links to it.
- **SEO foundation** — `/sitemap.xml` (now built live: the fixed pages plus every published blog article), `public/robots.txt`, Organization + WebSite JSON-LD in `index.html`, per-page `<PageMeta>` with Open Graph + Twitter cards + canonical URLs. Submitted to Google Search Console.
- **Promo videos (marketing)** — Three vertical 9:16 motion graphics shipped: 15s brand intro, 30s "Genesis" cut with messaging on investment decision-making + the Mthandeni SK — Gucci ft. MaWhoo track, and a 45s "Kasi to the world" promo for the sibling site `mmm.mzansimoneymatters.online`. Rendered via Playwright + ffmpeg from self-contained HTML templates in `scratchpad/`.
- **Auto-deploy on Vercel** — Every push to main goes live at www.mzansimoneymatters.co.za within a minute.

## Not there yet

- **Blog switch-on** — Set `MMM_BLOG_FEED` in Vercel (Production + Preview) to the feed address shown on an article in MMM BLADE SEO, then publish an article. Blog isn't in the top menu yet (footer only).
- **Deep links from search results** — Search jumps to the right page but doesn't scroll to or highlight the exact item. Needs anchor IDs + scrollIntoView.
- **Search on mobile** — Removed to keep the header clean; desktop only for now. A phone-friendly version (icon in the burger menu?) is on the list.
- **Bundle size** — >500kb single JS chunk (build warns). Code-splitting per route will speed up first paint on 3G.
- **Error tracking** — We have traffic analytics now (Vercel), but no error / crash tracking (Sentry-style). Not urgent while traffic is small.
- **Lawyer review of /legal** — The legal page is a reasonable-standard template; a real SA attorney should review before any big paid-traffic push (~R1,500–R3,000 for 30 min).
- **AI Analyst (off the site)** — The Anthropic API account had no credit on 24 December, so every request failed. `/analyst` redirects home. Files kept: `src/pages/Analyst.jsx`, `api/analyst.js`. The endpoint is switched off too, so nobody can spend the credit: set `ANALYST_ENABLED=true` in Vercel to bring it back, and limit calls per visitor first.
- **Sector Health (off the site)** — The weekly reports stopped on 31 August. `/sectors` redirects to `/jse`. Files kept: `src/pages/Sectors.jsx`, `api/sectors.js`.
- **News robot** — Runs daily but can't draft without API credit. It refuses to run unless `CRON_SECRET` is set in Vercel. It also doesn't run the llm-council step yet.

## Next up (my picks)

- **Distribution, not features** — Last traffic read was 33 visitors / 7 days with 82% bounce. SEO foundation is in; the site now needs *consumption*. Weekly Substack post + 2–3 promo clips per week (we've got the Playwright-rendered video pipeline) landing on Facebook & X will do more for growth than any new page.
- **Strategy layer** — a lightweight "Ntokozo's rating" per JSE ticker (Watch / Avoid / etc + one-line reason), stored simply and displayed as a branded card next to the TradingView chart on each stock. Ties into Substack articles. This is the real editorial differentiation — the thing nobody else can copy.
- Deep-link search results to the exact item (article / ticker / event).

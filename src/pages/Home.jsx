import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";
import { briefRows, briefStamp, briefTitle } from "../lib/brief.js";
import { loadBlogList, longDate } from "../lib/blog.js";
import { credit, loadHeadlines } from "../lib/headlines.js";
import { jseStatus } from "../lib/jseHours.js";
import { BRIEF_FALLBACK } from "../lib/symbols.js";
import "./Home.css";

// The morning brief: five numbers in plain sentences, three stories, then the background.
// The sentences are built in ../lib/brief.js.

async function loadBrief() {
  const r = await fetch("/api/brief");
  if (!r.ok) throw new Error("brief");
  return r.json();
}

async function loadBitcoin() {
  const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true");
  const b = (await r.json())?.bitcoin;
  return b?.usd ? { price: b.usd, prev: b.usd / (1 + b.usd_24h_change / 100), time: b.last_updated_at } : null;
}

function RandChart({ days }) {
  const W = 360, H = 150;
  const prices = days.map((d) => d[1]);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const pts = prices.map((p, i) => `${((i / (prices.length - 1)) * W).toFixed(1)},${(H - 6 - ((p - lo) / (hi - lo || 1)) * (H - 12)).toFixed(1)}`).join(" ");
  const r = (n) => `R${n.toFixed(2)}`;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Line chart: one US dollar cost ${r(prices[0])} a month ago and ${r(prices.at(-1))} now.`}>
        <polygon points={`0,${H} ${pts} ${W},${H}`} />
        <polyline points={pts} />
      </svg>
      <figcaption>From {r(prices[0])} to {r(prices.at(-1))}. A rising line means a weaker rand.</figcaption>
    </figure>
  );
}

export default function Home() {
  const [now] = useState(() => new Date());
  const [brief, setBrief] = useState(null);       // null while loading
  const [btc, setBtc] = useState(null);
  const [headlines, setHeadlines] = useState([]);
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    loadBrief().then(setBrief).catch(() => setBrief({ quotes: {}, randMonth: [] }));
    loadBitcoin().then(setBtc).catch(() => {});
    loadHeadlines().then(setHeadlines);
    loadBlogList().then(setArticles).catch(() => {});
  }, []);

  const quotes = { ...brief?.quotes, btc };
  const rows = briefRows(quotes);
  const missing = Object.keys(BRIEF_FALLBACK).filter((k) => !brief?.quotes?.[k]);
  const jse = jseStatus(now);
  const [latest, ...older] = articles;
  const guides = older.filter((a) => /south african markets|money basics/i.test(a.topic || "")).slice(0, 3);

  return (
    <div>
      <PageMeta title="Today's Market Brief" description="The rand, US shares, gold, oil and bitcoin in plain sentences, the three business stories to know, and what's coming up." path="/" />
      <Nav />
      <main className="brief">
        <div className="brief-top">
          <section aria-labelledby="brief-h1">
            <p className="brief-meta">{briefStamp(quotes, now)}</p>
            <h1 id="brief-h1">{briefTitle(now)}</h1>
            {!brief && <p className="brief-meta brief-wait">Loading prices…</p>}
            {brief && rows.length > 0 && (
              <ul className="brief-rows">
                {rows.map((r) => (
                  <li key={r.key}>
                    <div><strong>{r.value}</strong><span className="brief-meta">{r.name}</span></div>
                    <p>{r.text}</p>
                    <em className={r.dir > 0 ? "is-up" : r.dir < 0 ? "is-down" : ""}>{r.tag}</em>
                  </li>
                ))}
              </ul>
            )}
            {brief && missing.length > 0 && (
              <TradingViewWidget kind="market-quotes" height={86 + missing.length * 36}
                config={{ symbolsGroups: [{ name: "Prices", symbols: missing.map((k) => BRIEF_FALLBACK[k]) }], showSymbolLogo: true }} />
            )}
            <p className="brief-jse"><Link to="/jse"><strong>{jse.title}.</strong> {jse.detail}</Link></p>
          </section>

          <div>
            {headlines.length > 0 && (
              <section>
                <h2>Three stories to know</h2>
                <ul className="brief-list">
                  {headlines.slice(0, 3).map((h) => (
                    <li key={h.url}>
                      <a href={h.url} target="_blank" rel="noopener noreferrer">
                        <h3>{h.title}</h3>
                        <span className="brief-meta">{credit(h)}{h.also.length > 0 && <> · <b>also reported by {h.also.join(" and ")}</b></>}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <Link to="/news" className="brief-more">All of today&apos;s headlines →</Link>
              </section>
            )}
            {latest && (
              <Link to={`/blog/${latest.slug}`} className="brief-latest">
                <span>Our latest</span>
                <h2>{latest.title}</h2>
                <span>{longDate(latest.publishedAt)} · {latest.readMinutes} min read</span>
              </Link>
            )}
          </div>
        </div>

        <div className="brief-back">
          {guides.length > 0 && (
            <section>
              <h2>Understand it</h2>
              <ul className="brief-list">
                {guides.map((a) => (
                  <li key={a.slug}><Link to={`/blog/${a.slug}`}><h3>{a.title}</h3><span className="brief-meta">{a.topic} · {a.readMinutes} min read</span></Link></li>
                ))}
              </ul>
              <Link to="/blog" className="brief-more">All guides →</Link>
            </section>
          )}
          {brief?.randMonth?.length > 5 && (
            <section>
              <h2>Rand to the dollar, one month</h2>
              <RandChart days={brief.randMonth} />
            </section>
          )}
          <section>
            <h2>Coming up</h2>
            <TradingViewWidget kind="events" height={330} config={{ countryFilter: "za,us,eu,gb,cn,jp", importanceFilter: "1" }} />
            <Link to="/calendar" className="brief-more">Full calendar →</Link>
          </section>
        </div>
      </main>
      <Footer note="Prices via Yahoo Finance, Twelve Data, ECB, TradingView and CoinGecko, may be delayed" />
    </div>
  );
}

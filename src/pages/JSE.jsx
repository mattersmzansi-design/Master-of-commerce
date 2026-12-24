import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";
import { jseStatus, nextClosures } from "../lib/jseHours";
import { CHECK, GUIDES, HOURS_NOTE, INTRO, LINKS, LIVE, META, NOTE, QUESTIONS, SHARES, splitFact } from "../lib/jseContent";
import "./JSE.css";

// "Market today": is the JSE open, is it up or down, and answers to what people search for.
// The words live in ../lib/jseContent.js, shared with the HTML Google reads (prerender.mjs).

function Out({ href, children, className }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}

/** A sentence with its source linked beside it. */
function Fact({ text, src }) {
  if (!src) return text;
  const [words, stop] = splitFact(text);
  return <>{words} (<Out href={src[1]}>{src[0]}</Out>){stop}</>;
}

function TradingDay() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(t);
  }, []);
  const s = jseStatus(now);
  const pct = s.progress === null ? 0 : s.progress * 100;
  return (
    <div className="jse-day">
      <div className="jse-w">
        <div className="jse-state" role="status">
          <strong>{s.title}</strong>
          <span>{s.detail}</span>
        </div>
        <div className={`jse-line${s.state === "open" ? " is-open" : ""}`} aria-hidden="true">
          {s.state === "open" && <>
            <i style={{ width: `${pct}%` }} />
            {/* Keep the time on the screen in the first and last minutes of the day. */}
            <b className="jse-num" style={{ left: `clamp(22px, ${pct}%, calc(100% - 22px))` }}>{s.clock}</b>
          </>}
        </div>
        <div className="jse-ends jse-num">
          <span>09:00 opens</span>
          <span>{s.shortDay ? "closes early" : "17:00 closes"}</span>
        </div>
        {s.shortDay && <p className="jse-sm" style={{ marginBottom: 6 }}><Out href={LINKS.jse}>Check today&apos;s closing time on the JSE&apos;s website ↗</Out></p>}
        <p className="jse-sm"><Fact {...HOURS_NOTE} /></p>
      </div>
    </div>
  );
}

export default function JSEPage() {
  const [closures] = useState(() => nextClosures());
  return (
    <div>
      <PageMeta title={META.title} description={META.description} path="/jse" />
      <Nav />
      <main className="jse">
        <div className="jse-top">
          <div className="jse-w">
            <h1>{INTRO.h1}</h1>
            <p className="jse-lead">{INTRO.lead}</p>
          </div>
        </div>
        <TradingDay />

        <div className="jse-w">
          <section className="jse-sec">
            <h2>{CHECK.h2}</h2>
            <p className="jse-mu" style={{ marginTop: 6 }}><Fact {...CHECK.lead} /></p>
            <div className="jse-card">
              {CHECK.items.map((it, i) => (
                <div key={it.h3}>
                  <h3>{it.h3}</h3>
                  <p><Fact {...it} /></p>
                  <Out href={it.url} className={`jse-btn${i ? " is-plain" : ""}`}>{it.button} ↗</Out>
                </div>
              ))}
            </div>
          </section>

          <section className="jse-sec">
            <h2>{LIVE.h2}</h2>
            <p className="jse-mu" style={{ marginTop: 6 }}>{LIVE.lead}</p>
            <div className="jse-live">
              {LIVE.items.map((it) => (
                <div key={it.symbol}>
                  <div className="jse-tv">
                    <TradingViewWidget kind="mini-symbol-overview" height={210}
                      config={{ symbol: it.symbol, autosize: false, width: "100%", height: 210, dateRange: "3M", trendLineColor: "#0B7C93",
                        underLineColor: "rgba(0, 210, 240, 0.18)", underLineBottomColor: "rgba(0, 210, 240, 0)" }} />
                  </div>
                  <p className="jse-sm jse-mu"><strong>{it.name}.</strong> <Fact {...it} /></p>
                </div>
              ))}
            </div>
          </section>

          <div className="jse-two">
            <section className="jse-sec">
              <h2>Big names on the JSE</h2>
              <ul className="jse-shares">
                {SHARES.map((s) => (
                  <li key={s.code}>
                    <div><strong>{s.name}</strong><span className="jse-sm jse-mu"><span className="jse-num">{s.code}</span> · {s.sector}</span></div>
                    <Out href={s.url}>See price<span className="mc-sr"> of {s.name}</span> ↗</Out>
                  </li>
                ))}
              </ul>
            </section>
            <div>
              <section className="jse-sec">
                <h2>Understand what you&apos;re seeing</h2>
                <div className="jse-guides">
                  {GUIDES.map((g) => <Link key={g.path} to={g.path}>{g.title}<span>{g.text}</span></Link>)}
                </div>
              </section>
              <section className="jse-sec" style={{ paddingTop: 34 }}>
                <h2>Coming up: JSE holidays and short days</h2>
                <ul className="jse-closed" style={{ marginTop: 6 }}>
                  {closures.map((c) => <li key={c.date}><strong>{c.label}</strong><span className="jse-mu">{c.short ? "Closes early" : c.name}</span></li>)}
                </ul>
              </section>
            </div>
          </div>
        </div>

        <section className="jse-qs">
          <div className="jse-w">
            <h2>The JSE, answered simply</h2>
            <nav className="jse-tabs" aria-label="Questions">
              {QUESTIONS.map((x) => <a key={x.id} href={`#${x.id}`}>{x.tab}</a>)}
            </nav>
            {QUESTIONS.map((x) => (
              <article key={x.id} id={x.id} className="jse-q">
                <h3 style={{ fontSize: 21 }}>{x.q}</h3>
                <div>
                  <p className="jse-short">{x.short}</p>
                  {x.table && (
                    <table className="jse-table">
                      <thead><tr>{x.table[0].map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
                      <tbody>{x.table.slice(1).map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
                    </table>
                  )}
                  {x.more.map((m) => <p key={m.text}><Fact {...m} /></p>)}
                  <p className="jse-read"><Link to={x.read.path}>Read: {x.read.title}</Link></p>
                </div>
              </article>
            ))}
            <p className="jse-sm jse-mu" style={{ marginTop: 8 }}>{NOTE}</p>
          </div>
        </section>
      </main>
      <Footer note="Rand and fund prices via TradingView" />
    </div>
  );
}

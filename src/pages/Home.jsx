import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { C, SERIF, MONO, SANS } from "../theme";
import { fetchLiveNews } from "../lib/marketaux";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";
import { loadBlogList, longDate } from "../lib/blog.js";
import { HEADLINE_SYMBOLS, SA_IN_NEW_YORK, US_SHARES } from "../lib/symbols.js";

const chgLabel = n => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;

// Our articles and wire headlines share one shape so the same cards can show either.
const SITE = "Mzansi Money Matters";
const fromBlog = a => ({ id:a.slug, cat:a.topic || "Guide", title:a.title, dek:a.metaDescription, src:SITE, time:longDate(a.publishedAt), to:`/blog/${a.slug}` });

function StoryLink({ story, style, children }) {
  const st = { display:"block", color:"inherit", textDecoration:"none", ...style };
  return story.to
    ? <Link to={story.to} style={st}>{children}</Link>
    : <a href={story.url} target="_blank" rel="noopener noreferrer" style={st}>{children}</a>;
}

export default function Home() {
  const [crypto, setCrypto] = useState([]);
  const [wire, setWire]     = useState([]);
  const [own, setOwn]       = useState([]);

  useEffect(() => {
    fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=6&page=1&sparkline=false&price_change_percentage=24h")
      .then(r => r.json()).then(d => Array.isArray(d) && setCrypto(d)).catch(() => {});
  }, []);
  useEffect(() => { fetchLiveNews(3).then(setWire); }, []);
  useEffect(() => { loadBlogList().then(a => setOwn(a.map(fromBlog))).catch(() => {}); }, []);

  const lead   = own[0] || wire[0];
  const side   = (wire.length ? wire : own.slice(1,4)).filter(a => a !== lead);
  const bottom = own.filter(a => a !== lead && !side.includes(a)).slice(0,3);

  return (
    <div style={{ background:C.bg }}>
      <PageMeta title="Today's Brief" description="Your daily brief for South African & global markets — our latest article, business headlines, live prices and the week's economic releases." path="/" />
      <Nav />

      {/* ── Market strip ── */}
      <div style={{ background:C.ink }}>
        <TradingViewWidget kind="ticker-tape" height={46} background={C.ink}
          config={{ symbols:HEADLINE_SYMBOLS, showSymbolLogo:false, colorTheme:"dark", isTransparent:true, displayMode:"adaptive" }} />
      </div>

      {/* ── Hero / Lead section ── */}
      <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"44px 28px 0", borderBottom:`1px solid ${C.rule}` }}>
        <div className="mc-collapse" style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:36, alignItems:"start" }}>

          {/* Lead story */}
          {lead && (
            <StoryLink story={lead} style={{ paddingRight:36, borderRight:`1px solid ${C.rule}` }}>
              <div style={{ fontFamily:MONO, fontSize:10, color:C.red, textTransform:"uppercase", letterSpacing:".1em", fontWeight:600, marginBottom:12 }}>{lead.cat}</div>
              <h1 style={{ fontFamily:SERIF, fontSize:"clamp(26px,2.8vw,40px)", fontWeight:700, lineHeight:1.12, color:C.ink, marginBottom:14, letterSpacing:"-.01em" }}>{lead.title}</h1>
              <p style={{ fontFamily:SERIF, fontSize:17, lineHeight:1.65, color:C.muted, marginBottom:18 }}>{lead.dek}</p>
              <div style={{ display:"flex", alignItems:"center", gap:12, paddingTop:14, borderTop:`1px solid ${C.rule}`, fontFamily:SANS, fontSize:12, color:C.muted }}>
                <span>{lead.src} · {lead.time}</span>
                <span style={{ marginLeft:"auto", fontWeight:600, color:C.blue }}>Read more →</span>
              </div>
            </StoryLink>
          )}

          {/* Side stories */}
          <div>
            {side.length > 0 && <div style={{ fontFamily:SANS, fontSize:13, color:C.ink, fontWeight:700, marginBottom:14, paddingBottom:8, borderBottom:`1px solid ${C.rule}` }}>{wire.length ? "Latest headlines" : "More from us"}</div>}
            {side.map((a,i) => (
              <StoryLink key={a.id} story={a} style={{ paddingBottom:14, marginBottom:14, borderBottom: i<side.length-1 ? `1px solid ${C.rule2}` : "none" }}>
                <h3 style={{ fontFamily:SERIF, fontSize:16, fontWeight:600, lineHeight:1.35, color:C.ink, marginBottom:5 }}>{a.title}</h3>
                <div style={{ fontFamily:SANS, fontSize:12, color:C.muted }}>{a.src} · {a.time}</div>
              </StoryLink>
            ))}
            <Link to="/news" style={{ fontFamily:SANS, fontSize:12, fontWeight:600, color:C.blue }}>All news →</Link>
          </div>
        </div>

        {/* bottom article row */}
        {bottom.length > 0 && (
          <div className="mc-collapse" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:24, paddingTop:28, paddingBottom:28, marginTop:12, borderTop:`1px solid ${C.rule}` }}>
            {bottom.map(a => (
              <StoryLink key={a.id} story={a}>
                <div style={{ fontFamily:SANS, fontSize:12, color:C.muted, marginBottom:6 }}>{a.cat} · {a.time}</div>
                <h3 style={{ fontFamily:SERIF, fontSize:16, fontWeight:600, lineHeight:1.35, color:C.ink }}>{a.title}</h3>
              </StoryLink>
            ))}
          </div>
        )}
      </section>

      {/* ── Markets + calendar ── */}
      <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"36px 28px", borderBottom:`1px solid ${C.rule}` }}>
        <div className="mc-collapse" style={{ display:"grid", gridTemplateColumns:"1.4fr 1fr", gap:28, alignItems:"start" }}>
          <div style={{ minWidth:0 }}>
            <SectionHead title="Shares to watch" link="/nyse" />
            <TradingViewWidget kind="market-quotes" height={560}
              config={{ symbolsGroups:[{ name:"SA companies in New York (US$)", symbols:SA_IN_NEW_YORK }, { name:"US shares (US$)", symbols:US_SHARES.slice(0,6) }], showSymbolLogo:true }} />
          </div>
          <div style={{ minWidth:0 }}>
            <SectionHead title="Coming up" link="/calendar" />
            <TradingViewWidget kind="events" height={560} config={{ countryFilter:"za,us,eu,gb,cn,jp", importanceFilter:"1" }} />
          </div>
        </div>
      </section>

      {/* ── Crypto snapshot ── */}
      {crypto.length > 0 && (
        <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"36px 28px", borderBottom:`1px solid ${C.rule}` }}>
          <SectionHead title="Crypto" link="/crypto" />
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:1, background:C.rule }}>
            {crypto.slice(0,6).map(c => {
              const up = (c.price_change_percentage_24h??0) >= 0;
              return (
                <Link to="/crypto" key={c.id} style={{ background:C.paper, padding:"14px 16px", display:"block" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                    <img src={c.image} alt={c.name} style={{ width:22, height:22, borderRadius:"50%" }} />
                    <span style={{ fontFamily:MONO, fontSize:11, fontWeight:700, color:C.ink }}>{c.symbol.toUpperCase()}</span>
                  </div>
                  <div style={{ fontFamily:MONO, fontSize:14, fontWeight:600, color:C.ink, marginBottom:3 }}>
                    ${c.current_price.toLocaleString("en-US",{maximumFractionDigits:2})}
                  </div>
                  <div style={{ fontFamily:MONO, fontSize:11, fontWeight:700, color: up?C.green:C.red }}>
                    {chgLabel(c.price_change_percentage_24h??0)}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}

function SectionHead({ title, link }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:14 }}>
      <h2 style={{ fontFamily:SERIF, fontSize:24, fontWeight:700, color:C.ink, letterSpacing:"-.01em" }}>{title}</h2>
      <Link to={link} style={{ fontFamily:SANS, fontSize:12, fontWeight:600, color:C.blue }}>View all →</Link>
    </div>
  );
}

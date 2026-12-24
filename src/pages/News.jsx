import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { C, SERIF, MONO, SANS } from "../theme";
import { credit, loadHeadlines } from "../lib/headlines.js";
import { fetchSubstackPosts, SUBSTACK_URL } from "../lib/substack.js";
import { loadBlogList, longDate } from "../lib/blog.js";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";

const SUBSTACK_FRESH_DAYS = 60; // older posts don't belong on a news page

const H2 = { fontFamily:SERIF, fontSize:22, fontWeight:700, color:C.ink, letterSpacing:"-.005em" };
const MORE = { marginTop:20, fontFamily:SANS, fontSize:13, fontWeight:600, border:`1px solid ${C.rule}`, padding:"12px 28px", color:C.ink, background:C.paper };
const META = { fontFamily:SANS, fontSize:12, color:C.muted };

export default function NewsPage() {
  const [wire,  setWire]  = useState([]);
  const [own,   setOwn]   = useState([]);
  const [posts, setPosts] = useState([]);
  const [coins, setCoins] = useState([]);
  const [ready, setReady] = useState(false);
  const [topic, setTopic] = useState("All");
  const [visible, setVisible] = useState(8);
  const [allWire, setAllWire] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      loadHeadlines().then(setWire),
      loadBlogList().then(setOwn),
    ]).then(() => setReady(true));
    fetchSubstackPosts().then(all => setPosts(all.filter(p => Date.now() - new Date(p.date) < SUBSTACK_FRESH_DAYS * 86400000)));
    fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=4&page=1&sparkline=false&price_change_percentage=24h")
      .then(r => r.json()).then(d => Array.isArray(d) && setCoins(d)).catch(() => {});
  }, []);

  const topics = ["All", ...new Set(own.map(a => a.topic).filter(Boolean))];
  const shown  = topic === "All" ? own : own.filter(a => a.topic === topic);

  return (
    <div style={{ background:C.bg }}>
      <PageMeta title="News" description="Business headlines from South African and global outlets, and our own plain-English articles on South African and global markets." path="/news" />
      <Nav/>

      <div className="mc-pad" style={{ background:C.paper, borderBottom:`2px solid ${C.ink}`, padding:"22px 28px 18px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <h1 style={{ fontFamily:SERIF, fontSize:"clamp(24px,3.5vw,38px)", fontWeight:700, color:C.ink, letterSpacing:"-.01em" }}>News</h1>
        </div>
      </div>

      <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"32px 28px 60px" }}>
        <div className="mc-collapse" style={{ display:"grid", gridTemplateColumns:"minmax(0,1fr) 300px", gap:40, alignItems:"start" }}>
          <div>
            {wire.length > 0 && (
              <div style={{ marginBottom:36 }}>
                <h2 style={{ ...H2, borderBottom:`1px solid ${C.rule}`, paddingBottom:8 }}>Latest headlines</h2>
                {wire.slice(0, allWire ? 30 : 10).map(a => (
                  <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" style={{ display:"block", padding:"16px 0", borderBottom:`1px solid ${C.rule2}` }}>
                    <h3 style={{ fontFamily:SERIF, fontSize:18, fontWeight:600, color:C.ink, lineHeight:1.3, marginBottom:6 }}>{a.title}</h3>
                    <div style={META}>{credit(a)}{a.also.length > 0 && ` · also reported by ${a.also.join(" and ")}`}</div>
                  </a>
                ))}
                {!allWire && wire.length > 10 && <button onClick={() => setAllWire(true)} style={MORE}>Show more headlines</button>}
              </div>
            )}

            {posts.length > 0 && (
              <div style={{ marginBottom:36 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", borderBottom:`1px solid ${C.rule}`, paddingBottom:8 }}>
                  <h2 style={H2}>From our newsletter</h2>
                  <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer" style={{ ...META, fontWeight:600, color:C.blue }}>All posts on Substack →</a>
                </div>
                {posts.slice(0,3).map(p => (
                  <a key={p.link} href={p.link} target="_blank" rel="noopener noreferrer" style={{ display:"block", padding:"16px 0", borderBottom:`1px solid ${C.rule2}` }}>
                    <h3 style={{ fontFamily:SERIF, fontSize:18, fontWeight:600, color:C.ink, lineHeight:1.3, marginBottom:6 }}>{p.title}</h3>
                    <div style={META}>Substack · {longDate(p.date)}</div>
                  </a>
                ))}
              </div>
            )}

            {own.length > 0 && (
              <div>
                <h2 style={H2}>From Mzansi Money Matters</h2>
                <div style={{ display:"flex", overflowX:"auto", borderBottom:`1px solid ${C.rule}`, marginTop:6 }}>
                  {topics.map(t => (
                    <button key={t} aria-pressed={topic===t} onClick={() => { setTopic(t); setVisible(8); }}
                      style={{ fontFamily:SANS, fontSize:13, fontWeight:topic===t?700:500, color:topic===t?C.ink:C.muted, padding:"12px 14px 12px 0", marginRight:10, whiteSpace:"nowrap", borderBottom:`2px solid ${topic===t?C.ink:"transparent"}` }}>
                      {t}
                    </button>
                  ))}
                </div>
                {shown.slice(0,visible).map(a => (
                  <Link key={a.slug} to={`/blog/${a.slug}`} style={{ display:"block", padding:"18px 0", borderBottom:`1px solid ${C.rule2}` }}>
                    <h3 style={{ fontFamily:SERIF, fontSize:18, fontWeight:600, color:C.ink, lineHeight:1.3, marginBottom:6 }}>{a.title}</h3>
                    <p style={{ fontFamily:SANS, fontSize:14, color:C.muted, lineHeight:1.6, marginBottom:6 }}>{a.metaDescription}</p>
                    <div style={META}>{a.topic} · {longDate(a.publishedAt)} · {a.readMinutes} min read</div>
                  </Link>
                ))}
                {visible < shown.length && (
                  <button onClick={() => setVisible(v => v + 8)} style={MORE}>
                    Show more articles
                  </button>
                )}
              </div>
            )}

            {ready && !wire.length && !own.length && (
              <p style={{ fontFamily:SANS, fontSize:14, color:C.muted }}>News can't load right now. Try again in a few minutes.</p>
            )}
          </div>

          {coins.length > 0 && (
            <aside style={{ border:`1px solid ${C.rule}`, background:C.paper }}>
              <h2 style={{ fontFamily:SERIF, fontSize:16, fontWeight:700, color:C.ink, padding:"12px 16px", borderBottom:`1px solid ${C.rule}` }}>Crypto prices</h2>
              {coins.map(c => {
                const chg = c.price_change_percentage_24h ?? 0;
                return (
                  <div key={c.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 16px", borderBottom:`1px solid ${C.rule2}` }}>
                    <span style={{ display:"flex", alignItems:"center", gap:8, fontFamily:SANS, fontSize:13, fontWeight:600, color:C.ink }}>
                      <img src={c.image} alt="" style={{ width:18, height:18, borderRadius:"50%" }}/>{c.name}
                    </span>
                    <span style={{ textAlign:"right", fontFamily:MONO, fontSize:12, color:C.ink }}>
                      ${c.current_price.toLocaleString("en-US", { maximumFractionDigits: c.current_price >= 1000 ? 0 : 2 })}
                      <span style={{ display:"block", fontWeight:700, color:chg>=0?C.green:C.red }}>{chg>=0?"+":""}{chg.toFixed(2)}%</span>
                    </span>
                  </div>
                );
              })}
              <Link to="/crypto" style={{ display:"block", padding:"12px 16px", fontFamily:SANS, fontSize:12, fontWeight:600, color:C.blue }}>All crypto prices →</Link>
            </aside>
          )}
        </div>
      </section>
      <Footer note="Headlines link to the original reports · Crypto via CoinGecko" />
    </div>
  );
}

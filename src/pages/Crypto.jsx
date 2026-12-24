import { useState, useEffect, useMemo, useCallback } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { C, SERIF, MONO, SANS } from "../theme";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";

// ─── helpers ────────────────────────────────────────────────────────────────
function formatPrice(n) {
  if (n == null) return "—";
  if (n >= 1000) return `$${n.toLocaleString("en-US",{maximumFractionDigits:0})}`;
  if (n >= 1)    return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}
function compactNum(n) {
  if (n == null) return "—";
  if (n >= 1e12) return `$${(n/1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `$${(n/1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `$${(n/1e6).toFixed(2)}M`;
  return `$${n.toLocaleString("en-US",{maximumFractionDigits:2})}`;
}
function pct(n) { return n == null ? "—" : `${n>=0?"+":""}${n.toFixed(2)}%`; }
function fmtDate(d) { return d ? new Date(d).toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"}) : "—"; }

const chgColor = n => n >= 0 ? C.green : C.red;

const LIST_OPTIONS = {
  market_cap:  { label:"By Market Cap",           category:null, metric:"market_cap" },
  trending:    { label:"Trending — Biggest Move",  category:null, metric:"price_change_percentage_24h" },
  stablecoins: { label:"Stablecoins",              category:"stablecoins", metric:"market_cap" },
  defi:        { label:"DeFi",                     category:"decentralized-finance-defi", metric:"market_cap" },
  layer1:      { label:"Layer 1",                  category:"layer-1", metric:"market_cap" },
  privacy:     { label:"Privacy Coins",            category:"privacy-coins", metric:"market_cap" },
};

// ─── Sparkline (inline svg) ─────────────────────────────────────────────────
function Spark({ data, positive, w=90, h=26 }) {
  if (!data || data.length < 2) return <svg width={w} height={h}/>;
  const mn=Math.min(...data), mx=Math.max(...data), rng=mx-mn||1;
  const sx=w/(data.length-1);
  const pts=data.map((d,i)=>`${(i*sx).toFixed(1)},${(h-((d-mn)/rng)*h).toFixed(1)}`).join(" ");
  return <svg width={w} height={h} style={{display:"block"}}><polyline points={pts} fill="none" stroke={positive?C.green:C.red} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}

// ─── Tooltip ────────────────────────────────────────────────────────────────
function ChartTip({ active, payload }) {
  if (!active||!payload?.length) return null;
  return <div style={{background:C.paper,border:`1px solid ${C.rule}`,padding:"6px 10px",fontFamily:MONO,fontSize:12,color:C.ink}}>{formatPrice(payload[0].value)}</div>;
}

const WATCH_KEY = "mmm-crypto-watchlist";
function loadWatchlist() {
  try { return new Set(JSON.parse(localStorage.getItem(WATCH_KEY)) || []); } catch { return new Set(); }
}

// ─── main page ──────────────────────────────────────────────────────────────
export default function CryptoPage() {
  const [coins,  setCoins]      = useState([]);
  const [global, setGlobal]     = useState(null);
  const [loading,setLoading]    = useState(true);
  const [failed, setFailed]     = useState(false);
  const [lastUp, setLastUp]     = useState(null);
  const [tick,   setTick]       = useState(Date.now());
  const [search, setSearch]     = useState("");
  const [listBy, setListBy]     = useState("market_cap");
  const [sortDir,setSortDir]    = useState("desc");
  const [visible,setVisible]    = useState(10);
  const [watchlist,setWatchlist]= useState(loadWatchlist);
  const [watchOnly,setWatchOnly]= useState(false);
  const [catCache,setCatCache]  = useState({});
  const [catLoad, setCatLoad]   = useState(false);
  const [selected,setSelected]  = useState(null);
  const [range,   setRange]     = useState("7D");
  const [rdCache, setRdCache]   = useState({});
  const [rdLoad,  setRdLoad]    = useState(false);

  const openCoin = (c) => { setSelected(c.id); setRange("7D"); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes,gRes] = await Promise.all([
        fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h"),
        fetch("https://api.coingecko.com/api/v3/global"),
      ]);
      const mJson=await mRes.json(), gJson=await gRes.json();
      if (Array.isArray(mJson)&&mJson.length) setCoins(mJson);
      else throw new Error("no prices");
      if (gJson?.data) setGlobal(gJson.data);
      setLastUp(Date.now()); setFailed(false);
    } catch { setFailed(true); }
    setLoading(false);
  },[]);

  useEffect(()=>{ try { localStorage.setItem(WATCH_KEY, JSON.stringify([...watchlist])); } catch { /* storage blocked: list lasts for this visit */ } },[watchlist]);
  useEffect(()=>{ fetchData(); const id=setInterval(fetchData,45000); return ()=>clearInterval(id); },[fetchData]);
  useEffect(()=>{ const id=setInterval(()=>setTick(Date.now()),1000); return ()=>clearInterval(id); },[]);
  useEffect(()=>{ document.body.style.overflow=selected?"hidden":""; return ()=>{document.body.style.overflow=""}; },[selected]);

  const fetchCat = useCallback(async(slug)=>{
    setCatLoad(true);
    try {
      const r=await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&category=${slug}&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=24h`);
      const j=await r.json();
      setCatCache(p=>({...p,[slug]:Array.isArray(j)&&j.length?j:p[slug]||[]}));
    } catch { } setCatLoad(false);
  },[]);

  useEffect(()=>{ const opt=LIST_OPTIONS[listBy]; if(opt.category&&!catCache[opt.category]) fetchCat(opt.category); },[listBy,catCache,fetchCat]);

  const fetchRange = useCallback(async(coinId,r)=>{
    const key=`${coinId}_${r}`; if(rdCache[key]) return;
    setRdLoad(true);
    try {
      const days=r==="24H"?1:30;
      const res=await fetch(`https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`);
      const j=await res.json();
      setRdCache(p=>({...p,[key]:(j.prices||[]).map(p=>p[1])}));
    } catch {} setRdLoad(false);
  },[rdCache]);

  const secs = lastUp ? Math.max(0,Math.floor((tick-lastUp)/1000)) : null;

  const filtered = useMemo(()=>{
    const opt=LIST_OPTIONS[listBy];
    let base = opt.category ? (catCache[opt.category]||[]) : coins;
    if (watchOnly) base=base.filter(c=>watchlist.has(c.id));
    if (search.trim()) { const q=search.toLowerCase(); base=base.filter(c=>c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q)); }
    return [...base].sort((a,b)=>{ const ak=a[opt.metric]??-Infinity, bk=b[opt.metric]??-Infinity; return sortDir==="asc"?ak-bk:bk-ak; });
  },[coins,catCache,listBy,watchOnly,watchlist,search,sortDir]);

  const allCoins = useMemo(()=>[...coins,...Object.values(catCache).flat()],[coins,catCache]);
  const sel = selected ? allCoins.find(c=>c.id===selected) : null;

  const gainers = useMemo(()=>[...coins].sort((a,b)=>(b.price_change_percentage_24h??-999)-(a.price_change_percentage_24h??-999)).slice(0,3),[coins]);
  const losers  = useMemo(()=>[...coins].sort((a,b)=>(a.price_change_percentage_24h??999)-(b.price_change_percentage_24h??999)).slice(0,3),[coins]);

  const chartPrices = sel
    ? (range==="7D" ? (sel.sparkline_in_7d?.price||[]) : (rdCache[`${sel.id}_${range}`]||[]))
    : [];
  const chartData = chartPrices.map((p,i)=>({i,price:p}));
  const chartUp   = chartPrices.length>1 && chartPrices[chartPrices.length-1]>=chartPrices[0];

  const globalCards = global ? [
    {label:"Total Market Cap",  value:compactNum(global.total_market_cap?.usd), chg:global.market_cap_change_percentage_24h},
    {label:"24H Volume",        value:compactNum(global.total_volume?.usd)},
    {label:"BTC Dominance",     value:`${(global.market_cap_percentage?.btc??0).toFixed(1)}%`},
    {label:"ETH Dominance",     value:`${(global.market_cap_percentage?.eth??0).toFixed(1)}%`},
    {label:"Active Coins",      value:(global.active_cryptocurrencies??0).toLocaleString()},
  ] : [];

  return (
    <div style={{background:C.bg}}>
      <PageMeta title="Cryptocurrency Markets" description="Live crypto prices, market caps and top movers via CoinGecko — plus a live BTC chart." path="/crypto" />
      <Nav/>

      {/* breadcrumb + header */}
      <div className="mc-pad" style={{background:C.paper, borderBottom:`1px solid ${C.rule}`, padding:"22px 28px"}}>
        <div style={{maxWidth:1200,margin:"0 auto"}}>
          <div style={{fontFamily:MONO,fontSize:10,color:C.muted,letterSpacing:".06em",marginBottom:8}}>Markets / <span style={{color:C.ink}}>Cryptocurrency</span></div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",flexWrap:"wrap",gap:12}}>
            <div>
              <h1 style={{fontFamily:SERIF,fontSize:"clamp(24px,3.5vw,38px)",fontWeight:700,color:C.ink,letterSpacing:"-.01em"}}>Cryptocurrency Markets</h1>
              <div style={{display:"flex",alignItems:"center",gap:10,marginTop:6}}>
                <span style={{width:6,height:6,borderRadius:"50%",background:failed?C.red:C.green,display:"inline-block",animation:failed?"none":"pulse 2s infinite"}}/>
                <span style={{fontFamily:MONO,fontSize:10,color:C.muted}}>{failed ? "CoinGecko isn't responding. Retrying every 45 seconds." : `Live via CoinGecko${secs!=null?` · Updated ${secs}s ago`:""}`}</span>
                <button onClick={fetchData} disabled={loading} style={{fontFamily:SANS,fontSize:11,fontWeight:600,color:C.blue,opacity:loading?.5:1}}>↻ Refresh</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* global stats */}
      {globalCards.length>0 && (
        <div style={{borderBottom:`1px solid ${C.rule}`,background:C.paper}}>
          <div className="mc-pad" style={{maxWidth:1200,margin:"0 auto",padding:"0 28px",display:"flex",gap:0,overflowX:"auto"}}>
            {globalCards.map(g=>(
              <div key={g.label} style={{padding:"12px 20px 12px 0",marginRight:20,borderRight:`1px solid ${C.rule}`,flexShrink:0}}>
                <div style={{fontFamily:MONO,fontSize:9,color:C.muted,textTransform:"uppercase",letterSpacing:".07em",marginBottom:4}}>{g.label}</div>
                <div style={{display:"flex",alignItems:"baseline",gap:8}}>
                  <span style={{fontFamily:MONO,fontSize:13,fontWeight:600,color:C.ink}}>{g.value}</span>
                  {g.chg!=null&&<span style={{fontFamily:MONO,fontSize:11,fontWeight:700,color:chgColor(g.chg)}}>{pct(g.chg)}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* live TradingView hero — BTC chart */}
      <section className="mc-pad" style={{maxWidth:1200,margin:"0 auto",padding:"28px 28px 0"}}>
        <div style={{marginBottom:28}}>
          <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",marginBottom:12}}>
            <div>
              <div style={{fontFamily:MONO,fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:".1em",color:C.orange,marginBottom:4}}>Benchmark</div>
              <h2 style={{fontFamily:SERIF,fontSize:"clamp(20px,2.5vw,28px)",fontWeight:700,color:C.ink,letterSpacing:"-.005em"}}>Bitcoin · Live</h2>
            </div>
          </div>
          <TradingViewWidget
            kind="advanced-chart"
            height={440}
            config={{
              symbol: "COINBASE:BTCUSD",
              interval: "60",
              timezone: "Africa/Johannesburg",
              style: "3",
              hide_top_toolbar: false,
              allow_symbol_change: true,
              details: true,
              save_image: false,
            }}
          />
        </div>
      </section>

      {/* top movers */}
      {coins.length>0 && (
        <section className="mc-pad" style={{maxWidth:1200,margin:"0 auto",padding:"0 28px 0"}}>
          <div className="mc-collapse-sm" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24,marginBottom:28}}>
            {[{label:"Top Gainers",list:gainers,color:C.green},{label:"Top Losers",list:losers,color:C.red}].map(({label,list,color})=>(
              <div key={label} style={{border:`1px solid ${C.rule}`,background:C.paper}}>
                <div style={{fontFamily:MONO,fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:".1em",color,padding:"10px 14px",borderBottom:`1px solid ${C.rule}`}}>{label} · 24H</div>
                {list.map(c=>(
                  <div key={c.id} onClick={()=>openCoin(c)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 14px",borderBottom:`1px solid ${C.rule2}`,cursor:"pointer"}}
                    onMouseEnter={e=>e.currentTarget.style.background="#FFF3E5"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <img src={c.image} alt={c.name} style={{width:20,height:20,borderRadius:"50%"}}/>
                      <span style={{fontFamily:SANS,fontSize:13,fontWeight:600,color:C.ink}}>{c.name}</span>
                      <span style={{fontFamily:MONO,fontSize:10,color:C.muted}}>{c.symbol.toUpperCase()}</span>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontFamily:MONO,fontSize:12,color:C.ink}}>{formatPrice(c.current_price)}</div>
                      <div style={{fontFamily:MONO,fontSize:11,fontWeight:700,color}}>{pct(c.price_change_percentage_24h)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* main table */}
      <section className="mc-pad" style={{maxWidth:1200,margin:"0 auto",padding:"0 28px 60px"}}>
        {/* toolbar */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12,marginBottom:14}}>
          <input value={search} onChange={e=>{setSearch(e.target.value);setVisible(10);}}
            placeholder="Search by name or symbol…"
            style={{fontFamily:SANS,fontSize:13,background:C.paper,border:`1px solid ${C.rule}`,padding:"8px 14px",color:C.ink,width:230,outline:"none"}}/>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
            <select value={listBy} onChange={e=>{setListBy(e.target.value);setSortDir("desc");setVisible(10);}}
              style={{fontFamily:SANS,fontSize:12,background:C.paper,border:`1px solid ${C.rule}`,padding:"8px 12px",color:C.ink,outline:"none"}}>
              <optgroup label="Sort"><option value="market_cap">Market Cap</option><option value="trending">Trending (Biggest % Move)</option></optgroup>
              <optgroup label="Category"><option value="stablecoins">Stablecoins</option><option value="defi">DeFi</option><option value="layer1">Layer 1</option><option value="privacy">Privacy Coins</option></optgroup>
            </select>
            <button onClick={()=>setSortDir(d=>d==="asc"?"desc":"asc")} style={{fontFamily:SANS,fontSize:12,fontWeight:600,border:`1px solid ${C.rule}`,padding:"8px 14px",color:C.ink,background:C.paper}}>
              {sortDir==="desc"?"High → Low":"Low → High"}
            </button>
            <button onClick={()=>{setWatchOnly(w=>!w);setVisible(10);}} style={{fontFamily:SANS,fontSize:12,fontWeight:600,border:`1px solid ${watchOnly?C.ink:C.rule}`,padding:"8px 14px",color:watchOnly?C.bg:C.muted,background:watchOnly?C.ink:C.paper}}>
              ★ Watchlist{watchlist.size>0?` (${watchlist.size})`:""}
            </button>
          </div>
        </div>
        {catLoad&&<div style={{fontFamily:MONO,fontSize:11,color:C.muted,marginBottom:8}}>Loading category…</div>}

        {/* ledger table */}
        <div className="mc-scroll" style={{border:`1px solid ${C.rule}`,background:C.paper}}>
          <table style={{width:"100%",minWidth:660}}>
            <thead>
              <tr style={{borderBottom:`2px solid ${C.ink}`}}>
                {["#","Coin","Price","24H %","7D Chart","Market Cap","Volume (24H)",""].map(h=>(
                  <th key={h} style={{fontFamily:MONO,fontSize:9,color:C.muted,textTransform:"uppercase",letterSpacing:".08em",padding:"10px 14px",textAlign:"left",fontWeight:600,background:C.paper}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0,visible).map((c,i)=>{
                const up=(c.price_change_percentage_24h??0)>=0;
                const spark=(c.sparkline_in_7d?.price||[]).filter((_,idx)=>idx%4===0);
                return (
                  <tr key={c.id} onClick={()=>openCoin(c)} style={{borderBottom:`1px solid ${C.rule2}`,cursor:"pointer"}}
                    onMouseEnter={e=>e.currentTarget.style.background="#FFF3E5"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={{fontFamily:MONO,fontSize:12,color:C.muted,padding:"12px 14px"}}>{c.market_cap_rank||"—"}</td>
                    <td style={{padding:"12px 14px"}}>
                      <div style={{display:"flex",alignItems:"center",gap:9}}>
                        <img src={c.image} alt={c.name} style={{width:22,height:22,borderRadius:"50%"}}/>
                        <span style={{fontFamily:SANS,fontSize:13,fontWeight:600,color:C.ink}}>{c.name}</span>
                        <span style={{fontFamily:MONO,fontSize:10,color:C.muted}}>{c.symbol.toUpperCase()}</span>
                      </div>
                    </td>
                    <td style={{fontFamily:MONO,fontSize:13,fontWeight:600,color:C.ink,padding:"12px 14px"}}>{formatPrice(c.current_price)}</td>
                    <td style={{fontFamily:MONO,fontSize:13,fontWeight:700,color:chgColor(c.price_change_percentage_24h),padding:"12px 14px"}}>{pct(c.price_change_percentage_24h)}</td>
                    <td style={{padding:"12px 14px"}}><Spark data={spark} positive={up}/></td>
                    <td style={{fontFamily:MONO,fontSize:12,color:C.muted,padding:"12px 14px"}}>{compactNum(c.market_cap)}</td>
                    <td style={{fontFamily:MONO,fontSize:12,color:C.muted,padding:"12px 14px"}}>{compactNum(c.total_volume)}</td>
                    <td style={{padding:"12px 14px"}}>
                      <button onClick={e=>{e.stopPropagation();setWatchlist(w=>{const n=new Set(w);n.has(c.id)?n.delete(c.id):n.add(c.id);return n;})}}
                        style={{fontSize:16,color:watchlist.has(c.id)?C.amber:C.dim}}>{watchlist.has(c.id)?"★":"☆"}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length===0&&<div style={{textAlign:"center",padding:40,fontFamily:MONO,fontSize:13,color:C.muted}}>{coins.length ? "No coins match your filter." : failed ? "Prices can't load right now. They'll appear here as soon as CoinGecko responds." : "Loading prices…"}</div>}
        </div>
        {visible<filtered.length&&(
          <div style={{textAlign:"center",marginTop:18}}>
            <button onClick={()=>setVisible(v=>v+10)} style={{fontFamily:SANS,fontSize:13,fontWeight:600,border:`1px solid ${C.rule}`,padding:"10px 28px",color:C.ink,background:C.paper}}>
              Show 10 more
            </button>
          </div>
        )}
      </section>

      <Footer />

      {/* detail panel */}
      {sel && (
        <div style={{position:"fixed",inset:0,zIndex:200,display:"flex",justifyContent:"flex-end"}}>
          <div onClick={()=>setSelected(null)} style={{position:"absolute",inset:0,background:"rgba(26,42,58,0.55)"}}/>
          <div style={{position:"relative",width:420,maxWidth:"92vw",height:"100%",background:C.paper,borderLeft:`2px solid ${C.ink}`,overflowY:"auto",padding:"28px 26px",animation:"slideIn .22s ease-out"}}>
            <button onClick={()=>setSelected(null)} style={{position:"absolute",top:20,right:22,fontSize:18,color:C.muted,fontFamily:MONO}}>✕</button>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
              <img src={sel.image} alt={sel.name} style={{width:40,height:40,borderRadius:"50%"}}/>
              <div>
                <div style={{fontFamily:SERIF,fontSize:20,fontWeight:700,color:C.ink}}>{sel.name} <span style={{fontFamily:MONO,fontSize:12,color:C.muted,fontWeight:400}}>{sel.symbol.toUpperCase()}</span></div>
                <div style={{fontFamily:MONO,fontSize:10,color:C.muted}}>Rank #{sel.market_cap_rank||"—"}</div>
              </div>
              <button onClick={()=>setWatchlist(w=>{const n=new Set(w);n.has(sel.id)?n.delete(sel.id):n.add(sel.id);return n;})} style={{marginLeft:"auto",fontSize:22,color:watchlist.has(sel.id)?C.amber:C.dim}}>{watchlist.has(sel.id)?"★":"☆"}</button>
            </div>
            <div style={{fontFamily:MONO,fontSize:28,fontWeight:700,color:C.ink,marginBottom:4}}>{formatPrice(sel.current_price)}</div>
            <div style={{fontFamily:MONO,fontSize:13,fontWeight:700,color:chgColor(sel.price_change_percentage_24h??0),marginBottom:18}}>{pct(sel.price_change_percentage_24h)} · 24H</div>

            {/* range tabs */}
            <div style={{display:"flex",gap:6,marginBottom:12,borderBottom:`1px solid ${C.rule}`,paddingBottom:12}}>
              {["24H","7D","30D"].map(r=>(
                <button key={r} onClick={()=>{setRange(r);if(r!=="7D")fetchRange(sel.id,r);}}
                  style={{fontFamily:MONO,fontSize:11,fontWeight:700,border:`1px solid ${range===r?C.ink:C.rule}`,padding:"5px 14px",background:range===r?C.ink:"transparent",color:range===r?C.bg:C.muted}}>
                  {r}
                </button>
              ))}
            </div>

            {/* chart */}
            <div style={{height:180,marginBottom:22}}>
              {rdLoad ? <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",fontFamily:MONO,fontSize:11,color:C.muted}}>Loading…</div>
              : chartData.length>1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{top:6,right:4,left:0,bottom:0}}>
                    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartUp?C.green:C.red} stopOpacity={.25}/>
                      <stop offset="100%" stopColor={chartUp?C.green:C.red} stopOpacity={0}/>
                    </linearGradient></defs>
                    <XAxis dataKey="i" hide/>
                    <YAxis domain={["auto","auto"]} tick={{fill:C.muted,fontSize:10}} tickFormatter={formatPrice} width={60} axisLine={false} tickLine={false}/>
                    <Tooltip content={<ChartTip/>}/>
                    <Area type="monotone" dataKey="price" stroke={chartUp?C.green:C.red} strokeWidth={1.5} fill="url(#g)"/>
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",fontFamily:MONO,fontSize:11,color:C.muted}}>No data</div>}
            </div>

            {/* stats grid */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,background:C.rule,border:`1px solid ${C.rule}`,marginBottom:18}}>
              {[
                ["Market Cap",compactNum(sel.market_cap)],
                ["24H Volume",compactNum(sel.total_volume)],
                ["24H High",formatPrice(sel.high_24h)],
                ["24H Low",formatPrice(sel.low_24h)],
                ["Circulating Supply",sel.circulating_supply?`${(sel.circulating_supply/1e6).toFixed(2)}M ${sel.symbol.toUpperCase()}`:"—"],
                ["Max Supply",sel.max_supply?`${(sel.max_supply/1e6).toFixed(2)}M ${sel.symbol.toUpperCase()}`:"Not listed"],
              ].map(([l,v])=>(
                <div key={l} style={{background:C.paper,padding:"12px 14px"}}>
                  <div style={{fontFamily:MONO,fontSize:9,color:C.muted,textTransform:"uppercase",letterSpacing:".06em",marginBottom:4}}>{l}</div>
                  <div style={{fontFamily:MONO,fontSize:13,fontWeight:600,color:C.ink}}>{v}</div>
                </div>
              ))}
            </div>

            {/* ATH / ATL */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:1,background:C.rule,border:`1px solid ${C.rule}`}}>
              {[["All-Time High",sel.ath,sel.ath_change_percentage,sel.ath_date],["All-Time Low",sel.atl,sel.atl_change_percentage,sel.atl_date]].map(([l,val,chg,dt])=>(
                <div key={l} style={{background:C.paper,padding:"12px 14px"}}>
                  <div style={{fontFamily:MONO,fontSize:9,color:C.muted,textTransform:"uppercase",letterSpacing:".06em",marginBottom:6}}>{l}</div>
                  <div style={{fontFamily:MONO,fontSize:14,fontWeight:700,color:C.ink}}>{formatPrice(val)}</div>
                  <div style={{fontFamily:MONO,fontSize:11,fontWeight:700,color:chgColor(chg??0),marginTop:2}}>{pct(chg)}</div>
                  <div style={{fontFamily:MONO,fontSize:10,color:C.muted,marginTop:2}}>{fmtDate(dt)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

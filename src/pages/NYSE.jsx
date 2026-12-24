import { C, SERIF, MONO, SANS } from "../theme";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";
import { SA_IN_NEW_YORK, US_SHARES } from "../lib/symbols.js";

// New York trades 09:30–16:00 local time. That is 15:30–22:00 in South Africa during US
// summer time and 16:30–23:00 in winter, so work it out from today's New York clock.
function usHoursInSAST() {
  const now = new Date();
  const hourIn = tz => new Date(now.toLocaleString("en-US", { timeZone: tz }));
  const gap = Math.round((hourIn("Africa/Johannesburg") - hourIn("America/New_York")) / 3600000);
  return `${9 + gap}:30–${16 + gap}:00`;
}

export default function NYSEPage() {
  return (
    <div style={{ background:C.bg }}>
      <PageMeta title="US Markets" description="S&P 500 chart, prices for the biggest US shares, and today's top gainers and losers on the NYSE and Nasdaq, with US trading hours in SA time." path="/nyse" />
      <Nav/>

      <div className="mc-pad" style={{ background:C.paper, borderBottom:`2px solid ${C.ink}`, padding:"22px 28px 18px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, letterSpacing:".06em", marginBottom:10 }}>
            Markets / <span style={{ color:C.ink }}>NYSE &amp; Nasdaq</span>
          </div>
          <h1 style={{ fontFamily:SERIF, fontSize:"clamp(24px,3.5vw,38px)", fontWeight:700, color:C.ink, letterSpacing:"-.01em", marginBottom:6 }}>US Markets</h1>
          <p style={{ fontFamily:SANS, fontSize:14, color:C.muted, maxWidth:680, lineHeight:1.6 }}>Regular trading hours: <strong style={{ color:C.ink }}>{usHoursInSAST()} SAST</strong>, Monday to Friday. Closed on US public holidays.</p>
        </div>
      </div>

      <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"32px 28px 60px" }}>
        <div style={{ marginBottom:36 }}>
          <h2 style={{ fontFamily:SERIF, fontSize:"clamp(20px,2.5vw,26px)", fontWeight:700, color:C.ink, letterSpacing:"-.005em", marginBottom:6 }}>S&amp;P 500</h2>
          <p style={{ fontFamily:SANS, fontSize:13, color:C.muted, lineHeight:1.6, marginBottom:12 }}>An indicative price that follows the index and can differ slightly from the official level.</p>
          <TradingViewWidget kind="advanced-chart" height={440}
            config={{ symbol:"FOREXCOM:SPXUSD", interval:"D", timezone:"Africa/Johannesburg", style:"3", allow_symbol_change:false, save_image:false }} />
        </div>

        <div className="mc-collapse" style={{ display:"grid", gridTemplateColumns:"1.5fr 1fr", gap:28, alignItems:"start" }}>
          <div style={{ minWidth:0 }}>
            <h2 style={{ fontFamily:SERIF, fontSize:"clamp(20px,2.5vw,26px)", fontWeight:700, color:C.ink, letterSpacing:"-.005em", marginBottom:12 }}>Share prices</h2>
            <TradingViewWidget kind="market-quotes" height={640}
              config={{ symbolsGroups:[{ name:"Biggest US shares (US$)", symbols:US_SHARES }, { name:"South African companies in New York (US$)", symbols:SA_IN_NEW_YORK }], showSymbolLogo:true }} />
          </div>
          <div style={{ minWidth:0 }}>
            <h2 style={{ fontFamily:SERIF, fontSize:"clamp(20px,2.5vw,26px)", fontWeight:700, color:C.ink, letterSpacing:"-.005em", marginBottom:12 }}>Today's movers</h2>
            <TradingViewWidget kind="hotlists" height={420} config={{ exchange:"US", dateRange:"1D", showChart:false }} />
          </div>
        </div>
      </section>

      <Footer note="US market data via TradingView, may be delayed" />
    </div>
  );
}

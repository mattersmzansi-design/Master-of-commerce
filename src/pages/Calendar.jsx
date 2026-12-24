import { C, SERIF, MONO, SANS } from "../theme";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import PageMeta from "../components/PageMeta";
import TradingViewWidget from "../components/TradingViewWidget";

export default function CalendarPage() {
  return (
    <div style={{ background:C.bg }}>
      <PageMeta title="Economic Calendar" description="Upcoming inflation, interest rate, jobs and GDP releases for South Africa, the US, the eurozone, the UK, China and Japan." path="/calendar" />
      <Nav/>

      <div className="mc-pad" style={{ background:C.paper, borderBottom:`2px solid ${C.ink}`, padding:"22px 28px 18px" }}>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, letterSpacing:".06em", marginBottom:10 }}>
            Markets / <span style={{ color:C.ink }}>Economic Calendar</span>
          </div>
          <h1 style={{ fontFamily:SERIF, fontSize:"clamp(24px,3.5vw,38px)", fontWeight:700, color:C.ink, letterSpacing:"-.01em", marginBottom:6 }}>Economic Calendar</h1>
          <p style={{ fontFamily:SANS, fontSize:14, color:C.muted, maxWidth:680, lineHeight:1.6 }}>Upcoming releases for South Africa, the US, the eurozone, the UK, China and Japan. Times follow your device's clock.</p>
        </div>
      </div>

      <section className="mc-pad" style={{ maxWidth:1200, margin:"0 auto", padding:"32px 28px 60px" }}>
        <TradingViewWidget kind="events" height={760} config={{ countryFilter:"za,us,eu,gb,cn,jp", importanceFilter:"0,1" }} />
      </section>

      <Footer note="Calendar via TradingView" />
    </div>
  );
}

// The words on /jse. The page (src/pages/JSE.jsx) and the HTML Google reads (prerender.mjs) both
// use this file, so what people see and what's indexed can't drift apart.
// Every fact here comes from one of our checked JSE articles or the source linked beside it.
//
// NO JSE PRICES: TradingView refuses JSE symbols on other websites ("This symbol is only available
// on TradingView"), so the old page showed error boxes. Link to free prices; don't embed them.

export const META = {
  title: "JSE Stock Market Today: Top 40, All Share and Hours",
  description: "Is the JSE open right now? See today's trading hours, check the Top 40 and All Share, look up share prices for free and get plain answers for beginners.",
};

export const INTRO = {
  h1: "JSE stock market today",
  lead: "See whether Johannesburg is open, how to check the Top 40 and All Share, and where to find any JSE share price for free.",
};

export const LINKS = {
  top40: "https://finance.yahoo.com/quote/%5EJ200.JO/",
  allShare: "https://finance.yahoo.com/quote/%5EJ203.JO/",
  // The front page on purpose: the JSE moved its calendar page and the old address became "Page not found".
  jse: "https://www.jse.co.za/",
};

const SRC = {
  hours: ["EasyEquities", "https://www.easyequities.co.za/support/solutions/articles/5000622232"],
  holidays: ["South African Government", "https://www.gov.za/about-sa/public-holidays"],
  delay: ["Yahoo Help", "https://help.yahoo.com/kb/finance-for-web/sln2310.html"],
  allShare: ["JSE", "https://jse.co.za/all-share-j203"],
  top40: ["FNB", "https://www.fnb.co.za/share-investing/trading-jargon.html"],
  fund: ["BlackRock", "https://www.blackrock.com/us/individual/products/239680/ishares-msci-south-africa-etf"],
  sens: ["Baker McKenzie", "https://resourcehub.bakermckenzie.com/en/resources/cross-border-listings-guide/europe-middle-east--africa/johannesburg-jse-limited/topics/continuing-obligationsperiodic-reporting"],
  losers: ["Simply Wall St", "https://simplywall.st/stocks/za/biggest-losers"],
  dividend: ["BusinessDay", "https://www.businessday.co.za/markets/2026-04-16-stock-highlight-paying-dividends/"],
  chart: ["IG", "https://www.ig.com/uk/learn/trading/candlestick-basics-how-to-read-a-candlestick-chart"],
  cents: ["Profile's ShareData", "https://www.sharedata.co.za/sharepedia/abbreviations.htm"],
};

/** Splits a fact so its source sits before the full stop: "… 15 minutes late (Yahoo Help)." */
export function splitFact(text) {
  return text.endsWith(".") ? [text.slice(0, -1), "."] : [text, ""];
}

export const HOURS_NOTE = { text: "Monday to Friday, 09:00 to 17:00 South African time. Closed on public holidays.", src: SRC.hours };

export const CHECK = {
  h2: "Is the market up or down?",
  lead: { text: "Read the percentage, not the points. Free prices run about 15 minutes late.", src: SRC.delay },
  items: [
    { h3: "JSE Top 40", text: "The 40 biggest companies on the JSE. A quick read on the market's largest shares.", src: SRC.top40, button: "See the Top 40 now", url: LINKS.top40 },
    { h3: "JSE All Share", text: "Covers 99% of the value of eligible companies on the main board, so it shows almost the whole market.", src: SRC.allShare, button: "See the All Share now", url: LINKS.allShare },
  ],
};

export const LIVE = {
  h2: "Live prices for South Africa",
  lead: "The rand, and a South African share fund. Both update on this page.",
  items: [
    { symbol: "FX_IDC:USDZAR", name: "US dollar to rand", text: "How many rands one US dollar costs. When the line rises, the rand is weaker." },
    { symbol: "AMEX:EZA", name: "iShares MSCI South Africa ETF", text: "A US fund that tracks South African shares, priced in dollars. It trades in New York, so it can still move after the JSE closes.", src: SRC.fund },
  ],
};

// Codes are the JSE's own. BHP trades as BHG here. Anglo American plans a new name and code once its
// merger with Teck completes (its notice of 1 Sep 2026): change AGL when the JSE announces it.
export const SHARES = [
  ["Naspers", "NPN", "Technology"],
  ["Prosus", "PRX", "Technology"],
  ["MTN Group", "MTN", "Mobile networks"],
  ["Standard Bank", "SBK", "Banks"],
  ["FirstRand", "FSR", "Banks"],
  ["Anglo American", "AGL", "Mining"],
  ["Glencore", "GLN", "Mining"],
  ["BHP", "BHG", "Mining"],
  ["Shoprite", "SHP", "Supermarkets"],
].map(([name, code, sector]) => ({ name, code, sector, url: `https://www.google.com/finance/quote/${code}:JSE` }));

export const GUIDES = [
  ["JSE winners and losers", "Where to see today's list and how to read it", "jse-winners-and-losers-how-to-read-the-list"],
  ["JSE stock market news", "What SENS is and why it moves shares", "jse-stock-market-news-sens-explained"],
  ["How to read a share chart", "Candles, time ranges and volume", "how-to-read-a-share-chart"],
  ["How to read the JSE", "Share codes, and why prices are in cents", "how-to-read-the-jse-stock-market"],
  ["The JSE explained", "All Share, Top 40 and who runs it", "jse-explained-all-share-top-40"],
].map(([title, text, slug]) => ({ title, text, path: `/blog/${slug}` }));

const guide = (i) => GUIDES[i];

export const QUESTIONS = [
  {
    id: "top-40-or-all-share", tab: "Top 40 or All Share?",
    q: "What's the difference between the Top 40 and the All Share?",
    short: "The Top 40 follows the 40 biggest companies. The All Share follows almost the whole market.",
    table: [
      ["", "Top 40", "All Share"],
      ["Tracks", "40 largest companies", "99% of the value of eligible main-board companies"],
      ["Code", "J200", "J203"],
      ["Measured in", "Points, not rands", "Points, not rands"],
    ],
    more: [{ text: "Both are indices: a score that tracks a group of shares.", src: SRC.allShare }],
    read: guide(4),
  },
  {
    id: "indicators", tab: "Indicators",
    q: "What are JSE stock market indicators?",
    short: "People usually mean the numbers that sum up the market for the day.",
    more: [{ text: "The two to know are the indices: the Top 40 and the All Share. Many people also watch the rand against the dollar. None of them tells you what happens next." }],
    read: { title: "JSE today: how to check the market", path: "/blog/jse-today-how-to-check-the-market" },
  },
  {
    id: "news", tab: "News",
    q: "Where does JSE stock market news come from?",
    short: "From SENS, the JSE's own news service, where listed companies publish their announcements.",
    more: [{ text: "A trading statement, for example, means profit per share is expected to be at least 20% higher or lower than a year earlier.", src: SRC.sens }],
    read: guide(1),
  },
  {
    id: "winners-and-losers", tab: "Winners and losers",
    q: "Which JSE shares went up or down the most?",
    short: "A winners and losers list shows the biggest moves since the previous trading day.",
    more: [
      { text: "Some lists rank by rand value instead of percentage, so check which one you're reading.", src: SRC.losers },
      { text: "A share can also land on the losers list simply because it started trading without its dividend.", src: SRC.dividend },
    ],
    read: guide(0),
  },
  {
    id: "graphs", tab: "Graphs",
    q: "How do I read a South African stock market graph?",
    short: "Time runs along the bottom and price runs up the side. Check the time range first.",
    more: [
      { text: "On a candlestick graph, each candle shows four prices: open, high, low and close.", src: SRC.chart },
      { text: "The same graph can show a rise or a fall depending only on the start date you pick. Our guide has a worked example." },
    ],
    read: guide(2),
  },
  {
    id: "weekends", tab: "Weekends",
    q: "Is the JSE open on Saturdays or public holidays?",
    short: "No. The JSE trades on weekdays only, and not on public holidays.",
    more: [
      { text: "When a public holiday falls on a Sunday, the Monday after it is a public holiday too.", src: SRC.holidays },
      { text: "Your own app may have shorter hours than the JSE.", src: SRC.hours },
    ],
    read: { title: "US stock market hours in South African time", path: "/blog/us-stock-market-hours-south-african-time" },
  },
  {
    id: "cents", tab: "Prices in cents",
    q: "Why do JSE share prices look so high?",
    short: "They're usually shown in cents, not rands. Divide by 100.",
    more: [{ text: "A price of 25 000 means R250. Some sites mark cents as ZAc or ZARc.", src: SRC.cents }],
    read: guide(3),
  },
];

export const NOTE = "Educational only, not financial advice. We don't show JSE prices on this page: the links open them on Yahoo Finance and Google Finance.";

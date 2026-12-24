// TradingView symbols that are allowed on outside websites. JSE share prices (JSE:*)
// and the official index symbols (SP:SPX) are not: their widgets show an error instead.

export const HEADLINE_SYMBOLS = [
  { proName:"FOREXCOM:SPXUSD",  title:"S&P 500" },
  { proName:"FOREXCOM:NSXUSD",  title:"Nasdaq 100" },
  { proName:"FX_IDC:USDZAR",    title:"USD / ZAR" },
  { proName:"OANDA:XAUUSD",     title:"Gold" },
  { proName:"TVC:UKOIL",        title:"Brent oil" },
  { proName:"COINBASE:BTCUSD",  title:"Bitcoin" },
  { proName:"COINBASE:ETHUSD",  title:"Ethereum" },
];

export const US_SHARES = [
  { name:"NASDAQ:AAPL",  displayName:"Apple" },
  { name:"NASDAQ:MSFT",  displayName:"Microsoft" },
  { name:"NASDAQ:NVDA",  displayName:"Nvidia" },
  { name:"NASDAQ:GOOGL", displayName:"Alphabet" },
  { name:"NASDAQ:AMZN",  displayName:"Amazon" },
  { name:"NASDAQ:META",  displayName:"Meta" },
  { name:"NASDAQ:TSLA",  displayName:"Tesla" },
  { name:"NYSE:JPM",     displayName:"JPMorgan" },
];

export const SA_IN_NEW_YORK = [
  { name:"NYSE:GFI",  displayName:"Gold Fields" },
  { name:"NYSE:AU",   displayName:"AngloGold Ashanti" },
  { name:"NYSE:HMY",  displayName:"Harmony Gold" },
  { name:"NYSE:SBSW", displayName:"Sibanye-Stillwater" },
  { name:"NYSE:SSL",  displayName:"Sasol" },
  { name:"NYSE:DRD",  displayName:"DRDGOLD" },
];

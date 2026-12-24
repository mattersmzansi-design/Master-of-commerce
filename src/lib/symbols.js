// TradingView symbols that are allowed on outside websites. JSE share prices (JSE:*)
// and the official index symbols (SP:SPX) are not: their widgets show an error instead.

// The home page brief shows these when its own price feed has no answer.
export const BRIEF_FALLBACK = {
  zar:  { name:"FX_IDC:USDZAR",   displayName:"US dollar in rand" },
  spx:  { name:"FOREXCOM:SPXUSD", displayName:"S&P 500" },
  gold: { name:"OANDA:XAUUSD",    displayName:"Gold" },
  oil:  { name:"TVC:UKOIL",       displayName:"Brent oil" },
};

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

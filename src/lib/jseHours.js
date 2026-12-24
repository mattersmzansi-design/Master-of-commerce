// Is the JSE open? Worked out from the clock and South Africa's public holidays, so it needs no
// price feed and no yearly update.
//
// Hours: 09:00 to 17:00 South African time on weekdays, closed on public holidays (EasyEquities, FNB).
// Holidays: the Public Holidays Act's list; one that falls on a Sunday moves to the Monday (gov.za).
// 24 and 31 December are shorter days, but we have no reliable source for the closing time, so on
// those days the page says "shorter day" and sends people to the JSE's calendar. Never guess a time.

export const OPEN_MIN = 9 * 60;
export const CLOSE_MIN = 17 * 60;

// Holidays declared once, e.g. an election day: "YYYY-MM-DD": "name". Add them when they're gazetted.
const DECLARED = {};

const DAY = 86_400_000;
const pad = (n) => String(n).padStart(2, "0");
const key = (d) => d.toISOString().slice(0, 10);

/** Easter Sunday (Gregorian calendar, Anonymous algorithm), as a UTC date. */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const month = Math.floor((h + l - 7 * m + 90) / 25), day = (h + l - 7 * m + 33 * month + 19) % 32;
  return new Date(Date.UTC(y, month - 1, day));
}

/** A year's public holidays: { "YYYY-MM-DD": "name" }. */
export function publicHolidays(year) {
  const sunday = easter(year);
  const out = {
    [key(new Date(sunday.getTime() - 2 * DAY))]: "Good Friday",
    [key(new Date(sunday.getTime() + DAY))]: "Family Day",
  };
  const fixed = [
    ["01-01", "New Year's Day"], ["03-21", "Human Rights Day"], ["04-27", "Freedom Day"], ["05-01", "Workers' Day"],
    ["06-16", "Youth Day"], ["08-09", "National Women's Day"], ["09-24", "Heritage Day"],
    ["12-16", "Day of Reconciliation"], ["12-25", "Christmas Day"], ["12-26", "Day of Goodwill"],
  ];
  for (const [md, name] of fixed) {
    const d = new Date(`${year}-${md}T00:00:00Z`);
    out[key(d)] = name;
    if (d.getUTCDay() === 0) out[key(new Date(d.getTime() + DAY))] ??= `${name} (observed)`;
  }
  return out;
}

const holidayOn = (ymd) => DECLARED[ymd] ?? publicHolidays(Number(ymd.slice(0, 4)))[ymd] ?? null;
const weekend = (ymd) => [0, 6].includes(new Date(`${ymd}T00:00:00Z`).getUTCDay());
const trades = (ymd) => !weekend(ymd) && !holidayOn(ymd);
const isShort = (ymd) => /-12-(24|31)$/.test(ymd) && trades(ymd);
const addDays = (ymd, n) => key(new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY));

/** "Fri 1 January 2027": built by hand because en-ZA writes "01". */
function longDate(ymd, withYear = true) {
  const d = new Date(`${ymd}T00:00:00Z`);
  const part = (o) => d.toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  return `${part({ weekday: withYear ? "short" : "long" })} ${d.getUTCDate()} ${part({ month: "long" })}${withYear ? ` ${d.getUTCFullYear()}` : ""}`;
}

function dayName(ymd, today) {
  if (ymd === addDays(today, 1)) return "tomorrow";
  const long = Date.parse(ymd) - Date.parse(today) > 6 * DAY;
  return `on ${long ? longDate(ymd, false) : longDate(ymd, false).split(" ")[0]}`;
}

function howLong(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return [h ? `${h} h` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ");
}

/**
 * What to show now. `progress` is how far through the trading day we are (0 to 1), or null when
 * there's nothing true to draw.
 */
export function jseStatus(now = new Date()) {
  const local = new Date(now.getTime() + 2 * 3_600_000); // South Africa is UTC+2 all year
  const today = key(local);
  const min = local.getUTCHours() * 60 + local.getUTCMinutes();
  const clock = `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
  const base = { clock, today };

  if (trades(today) && min < OPEN_MIN) {
    return { ...base, state: "closed", title: "The JSE is closed", detail: `Opens today at 09:00, in ${howLong(OPEN_MIN - min)}`, progress: null, shortDay: isShort(today) };
  }
  if (isShort(today) && min < CLOSE_MIN) {
    return { ...base, state: "short", title: "The JSE closes early today", detail: `${Number(today.slice(8))} December is a shorter trading day`, progress: null, shortDay: true };
  }
  if (trades(today) && min < CLOSE_MIN) {
    return { ...base, state: "open", title: "The JSE is open", detail: `Closes in ${howLong(CLOSE_MIN - min)}`, progress: (min - OPEN_MIN) / (CLOSE_MIN - OPEN_MIN), shortDay: false };
  }
  let next = addDays(today, 1);
  while (!trades(next)) next = addDays(next, 1);
  const why = holidayOn(today);
  return { ...base, state: "closed", title: "The JSE is closed", detail: `${why ? `${why}. ` : ""}Opens ${dayName(next, today)} at 09:00`, progress: null, shortDay: false };
}

/** The next weekdays without normal trading: public holidays, and the shorter days in December. */
export function nextClosures(now = new Date(), count = 4) {
  let d = key(new Date(now.getTime() + 2 * 3_600_000));
  const out = [];
  for (let i = 0; i < 400 && out.length < count; i++, d = addDays(d, 1)) {
    if (weekend(d)) continue;
    const name = holidayOn(d);
    if (name || isShort(d)) {
      out.push({
        date: d,
        label: longDate(d),
        name: name ?? "Shorter day",
        short: !name,
      });
    }
  }
  return out;
}

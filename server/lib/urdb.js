// Residential electricity rate plans from the OpenEI Utility Rate Database
// (URDB), looked up by EIA utility number, which is the utilityId we store.
// Needs a free key in OPENEI_API_KEY: https://openei.org/services/api/signup/
const BASE_URL = "https://api.openei.org/utility_rates";
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
const CACHE_MS = 24 * 60 * 60 * 1000;

const cache = new Map(); // eiaId -> { at, plans }

// Thrown when we can't reach the rate database or have no key for it.
export class RatesUnavailableError extends Error {}

const isSchedule = (s) =>
  Array.isArray(s) &&
  s.length === 12 &&
  s.every((month) => Array.isArray(month) && month.length === 24);

// A plan we can draw: it has a month-by-hour schedule, every period it uses
// has a plain per-kWh price, and it is in effect today.
function isUsable(plan, nowSec) {
  if (!plan.label || !plan.name) return false;
  if (!Array.isArray(plan.energyratestructure)) return false;
  if (!isSchedule(plan.energyweekdayschedule)) return false;
  if (!isSchedule(plan.energyweekendschedule)) return false;
  if (plan.startdate && plan.startdate > nowSec) return false;
  if (plan.enddate && plan.enddate < nowSec) return false;
  const used = new Set([
    ...plan.energyweekdayschedule.flat(),
    ...plan.energyweekendschedule.flat(),
  ]);
  return [...used].every((i) => {
    const tier = plan.energyratestructure[i]?.[0];
    return (
      tier &&
      Number.isFinite(tier.rate) &&
      !String(tier.unit ?? "").includes("/")
    );
  });
}

async function fetchPage(eiaId, offset, apiKey, nowSec) {
  const params = new URLSearchParams({
    version: "latest",
    format: "json",
    api_key: apiKey,
    eia: String(eiaId),
    sector: "Residential",
    detail: "full",
    approved: "true",
    effective_on_date: String(nowSec),
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });
  let response;
  try {
    response = await fetch(`${BASE_URL}?${params}`, {
      // Stay well inside the hosting platform's time limit for one request.
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new RatesUnavailableError(
      "The rate database didn't respond. Try again in a moment."
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) {
    const code = data?.error?.code;
    const reason = data?.error?.message ?? data?.error ?? "no details";
    // Shown in the server logs (and Vercel's Logs) so the cause can be found.
    // The API key itself is never logged.
    console.error(
      `OpenEI rate request failed: HTTP ${response.status}, ${code ?? ""} ${
        typeof reason === "string" ? reason : JSON.stringify(reason)
      }`
    );
    if (response.status === 429 || code === "OVER_RATE_LIMIT") {
      throw new RatesUnavailableError(
        "The rate database is busy right now. Try again in a minute."
      );
    }
    if (
      response.status === 401 ||
      response.status === 403 ||
      String(code ?? "").startsWith("API_KEY")
    ) {
      throw new RatesUnavailableError(
        "The rate database turned down the API key. Check OPENEI_API_KEY."
      );
    }
    throw new RatesUnavailableError(
      "The rate database couldn't answer right now. Try again later."
    );
  }
  return Array.isArray(data.items) ? data.items : [];
}

// The usable residential plans for one utility, sorted by name (cached a day).
export async function residentialPlans(eiaId) {
  const cached = cache.get(eiaId);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.plans;

  const apiKey = process.env.OPENEI_API_KEY;
  if (!apiKey) {
    throw new RatesUnavailableError(
      "Rate plans aren't set up yet: add OPENEI_API_KEY to .env."
    );
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const all = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const items = await fetchPage(eiaId, page * PAGE_SIZE, apiKey, nowSec);
    all.push(...items);
    if (items.length < PAGE_SIZE) break;
  }
  const seen = new Set();
  const plans = all
    .filter((p) => {
      if (!isUsable(p, nowSec) || seen.has(p.label)) return false;
      seen.add(p.label);
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  cache.set(eiaId, { at: Date.now(), plans });
  return plans;
}

// Price per kWh in dollars for each hour of the day (index 0 is midnight) in
// one month, on weekdays and on weekends. A plan with several usage tiers is
// priced at its first tier, and `tiered` says so.
export function hourlyPrices(plan, monthIndex) {
  let tiered = false;
  const price = (periodIndex) => {
    const tiers = plan.energyratestructure[periodIndex];
    if (tiers.length > 1) tiered = true;
    const { rate, adj } = tiers[0];
    const total = rate + (Number.isFinite(adj) ? adj : 0);
    return Math.round(total * 10000) / 10000;
  };
  const weekday = plan.energyweekdayschedule[monthIndex].map(price);
  const weekend = plan.energyweekendschedule[monthIndex].map(price);
  return { weekday, weekend, tiered };
}

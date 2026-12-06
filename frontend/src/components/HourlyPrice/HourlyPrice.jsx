import PropTypes from "prop-types";
import { useMemo, useState } from "react";
import { saveRatePlan } from "../../lib/api.js";
import { useApiData } from "../../lib/useApiData.js";
import TrendChart from "../TrendChart/TrendChart.jsx";
import "./HourlyPrice.css";

const WEEKDAY_COLOR = "#0072b2";
const WEEKEND_COLOR = "#d55e00";
const formatPrice = (n) => `$${n.toFixed(3)}`;
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;

// "2026-12" -> "December 2026"
function monthName(month) {
  const [year, m] = month.split("-").map(Number);
  return `${new Date(year, m - 1, 1).toLocaleString("en-US", { month: "long" })} ${year}`;
}

const PEAK_SHADE = "#f5b87a";
const LOW_SHADE = "#9cc3e6";

// The stretches of hours at a day's highest (or lowest) price, as
// { start, end } hours, e.g. 16 to 20 for "4 pm to 9 pm".
function extremeRanges(prices, pick = Math.max) {
  const top = pick(...prices);
  const hours = prices.flatMap((p, h) => (p === top ? [h] : []));
  const ranges = [];
  for (const h of hours) {
    const last = ranges[ranges.length - 1];
    if (last && last.end === h - 1) last.end = h;
    else ranges.push({ start: h, end: h });
  }
  return ranges;
}

const describeRanges = (ranges) =>
  ranges
    .map((r) => `${hourLabel(r.start)} to ${hourLabel((r.end + 1) % 24)}`)
    .join(", ");

// Price per kWh for every hour of this month under the household's rate plan.
// The plan comes from the rate database (OpenEI) and is picked from a
// dropdown; the choice is saved on the household, so every member sees it.
export default function HourlyPrice({ household, onChange }) {
  const hasUtility = household.utilityId !== null;
  const plans = useApiData(hasUtility ? "/api/household/rates" : null);
  // The plan in the query only makes the data reload when the plan changes.
  const hourly = useApiData(
    hasUtility && household.rateLabel
      ? `/api/household/rate/hourly?plan=${encodeURIComponent(household.rateLabel)}`
      : null
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handlePick(e) {
    setError("");
    setSaving(true);
    try {
      const { household: saved } = await saveRatePlan(e.target.value || null);
      onChange(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const data = hourly.data?.plan ? hourly.data : null;
  const series = useMemo(() => {
    if (!data) return [];
    const points = (prices) => prices.map((y, x) => ({ x, y }));
    const same = data.weekday.every((p, h) => p === data.weekend[h]);
    return same
      ? [
          {
            id: "all",
            label: "Every day",
            color: WEEKDAY_COLOR,
            points: points(data.weekday),
          },
        ]
      : [
          {
            id: "weekday",
            label: "Weekdays",
            color: WEEKDAY_COLOR,
            points: points(data.weekday),
          },
          {
            id: "weekend",
            label: "Weekends",
            color: WEEKEND_COLOR,
            points: points(data.weekend),
          },
        ];
  }, [data]);

  const prices = data ? [...data.weekday, ...data.weekend] : [];
  const varies =
    prices.length > 0 && Math.min(...prices) !== Math.max(...prices);
  // Whichever day type has the higher top price (memoized so the chart's
  // shading only changes when the data does).
  const peakDay = useMemo(() => {
    if (!data) return null;
    return Math.max(...data.weekday) >= Math.max(...data.weekend)
      ? { name: "weekdays", prices: data.weekday }
      : { name: "weekends", prices: data.weekend };
  }, [data]);

  // Shade the hours at the highest price (orange) and lowest price (blue).
  const dayVaries =
    peakDay && Math.min(...peakDay.prices) !== Math.max(...peakDay.prices);
  const shading = useMemo(() => {
    if (!varies || !peakDay || !dayVaries) return [];
    const shade = (ranges, color) =>
      ranges.map((r) => ({ from: r.start, to: r.end + 1, color }));
    return [
      ...shade(extremeRanges(peakDay.prices), PEAK_SHADE),
      ...shade(extremeRanges(peakDay.prices, Math.min), LOW_SHADE),
    ];
  }, [varies, peakDay, dayVaries]);

  let body;
  if (!hasUtility) {
    body = <p>Choose your utility to see its rate plans.</p>;
  } else {
    body = (
      <>
        <div className="hourly-controls">
          <label htmlFor="rate-plan">Rate plan</label>
          <select
            id="rate-plan"
            value={household.rateLabel ?? ""}
            onChange={handlePick}
            disabled={saving || plans.loading || !plans.data}
          >
            <option value="">
              {plans.loading ? "Loading plans…" : "Select your plan"}
            </option>
            {(plans.data?.items ?? []).map((p) => (
              <option key={p.label} value={p.label}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        {plans.error && <p role="alert">{plans.error.message}</p>}
        {error && <p role="alert">{error}</p>}
        {plans.data && plans.data.items.length === 0 && (
          <p>We couldn&rsquo;t find residential rate plans for your utility.</p>
        )}
        {household.rateLabel && hourly.loading && (
          <p role="status">Loading prices…</p>
        )}
        {hourly.error && <p role="alert">{hourly.error.message}</p>}
        {data && (
          <>
            {varies && dayVaries && (
              <p className="hourly-hours">
                <span
                  className="hours-swatch"
                  style={{ background: LOW_SHADE }}
                  aria-hidden="true"
                />
                <strong>Low hours:</strong>{" "}
                {describeRanges(extremeRanges(peakDay.prices, Math.min))}
                <span
                  className="hours-swatch"
                  style={{ background: PEAK_SHADE }}
                  aria-hidden="true"
                />
                <strong>High hours:</strong>{" "}
                {describeRanges(extremeRanges(peakDay.prices))}
                <span className="hourly-days"> ({peakDay.name})</span>
              </p>
            )}
            <TrendChart
              series={series}
              xType="hour"
              highlights={shading}
              showTable={false}
              yFormat={formatPrice}
              yZero
              label={`Price per kWh by hour of the day in ${monthName(data.month)}`}
            />
            <p className="hourly-note">
              {varies && dayVaries
                ? `On ${peakDay.name}, the highest price is ${formatPrice(Math.max(...peakDay.prices))} per kWh (orange) and the lowest is ${formatPrice(Math.min(...peakDay.prices))} (blue).`
                : varies
                  ? `Weekdays and weekends each have one price all day.`
                  : "This plan charges the same price at every hour."}
              {data.tiered &&
                " This plan has usage tiers; the first tier's price is shown."}
            </p>
          </>
        )}
      </>
    );
  }

  return (
    <section className="household-hourly">
      <h2>
        Price by Hour
        {data ? `, ${monthName(data.month)}` : ""}
      </h2>
      <div className="household-card">{body}</div>
    </section>
  );
}

HourlyPrice.propTypes = {
  household: PropTypes.shape({
    utilityId: PropTypes.number,
    rateLabel: PropTypes.string,
  }).isRequired,
  onChange: PropTypes.func.isRequired,
};

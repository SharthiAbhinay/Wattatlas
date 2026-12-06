import PropTypes from "prop-types";
import "./UsageSummary.css";

const kwhFormat = (n) => `${Math.round(n).toLocaleString("en-US")} kWh`;
const dollarFormat = (n) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const priceFormat = (n) => `$${n.toFixed(3)}`;

// "2026-12" -> "December 2026"
function monthName(month, withYear = true) {
  const [year, m] = month.split("-").map(Number);
  const name = new Date(year, m - 1, 1).toLocaleString("en-US", {
    month: "long",
  });
  return withYear ? `${name} ${year}` : name;
}

// Shift "2026-01" by a number of months (negative goes back).
function shiftMonth(month, by) {
  const [year, m] = month.split("-").map(Number);
  const d = new Date(year, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// How much `now` differs from `before`, as a line like "↑ 12% vs last month".
// Higher is flagged as "up" (orange) and lower as "down" (green); the arrow
// and words carry the meaning too, so colour is never the only cue.
function Change({ now, before, versus }) {
  if (before === null || before === undefined || before === 0) return null;
  const pct = ((now - before) / before) * 100;
  const rounded = Math.round(Math.abs(pct));
  const kind = rounded === 0 ? "flat" : pct > 0 ? "up" : "down";
  const text =
    kind === "flat" ? "→ same" : `${kind === "up" ? "↑" : "↓"} ${rounded}%`;
  return (
    <li>
      <span className={`change change--${kind}`}>{text}</span> {versus}
    </li>
  );
}

Change.propTypes = {
  now: PropTypes.number.isRequired,
  before: PropTypes.number,
  versus: PropTypes.string.isRequired,
};

// A tiny line of the last 12 months. Months with no bill leave gaps.
function Sparkline({ values }) {
  const width = 120;
  const height = 26;
  const real = values.filter((v) => v !== null);
  if (real.length < 2) return <span className="spark-empty" />;
  const low = Math.min(...real);
  const high = Math.max(...real);
  const span = high - low || 1;
  const px = (i) => 2 + (i * (width - 4)) / (values.length - 1);
  const py = (v) => height - 3 - ((v - low) / span) * (height - 6);
  let path = "";
  let pen = false;
  values.forEach((v, i) => {
    if (v === null) {
      pen = false;
      return;
    }
    path += `${pen ? "L" : "M"}${px(i).toFixed(1)},${py(v).toFixed(1)}`;
    pen = true;
  });
  const lastIndex = values.length - 1;
  return (
    <svg
      className="spark"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      <path d={path} />
      {values[lastIndex] !== null && (
        <circle cx={px(lastIndex)} cy={py(values[lastIndex])} r="2.5" />
      )}
    </svg>
  );
}

Sparkline.propTypes = { values: PropTypes.arrayOf(PropTypes.number) };

function Tile({ label, value, spark, children }) {
  return (
    <div className="usage-tile">
      <span className="usage-tile-label">{label}</span>
      <span className="usage-tile-value">{value}</span>
      <Sparkline values={spark} />
      <ul className="usage-tile-changes">{children}</ul>
    </div>
  );
}

Tile.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  spark: PropTypes.arrayOf(PropTypes.number).isRequired,
  children: PropTypes.node,
};

// "At a glance" tiles for the household's latest bill: power used, price paid
// and price per kWh, each with how it compares to last month, the same month
// last year and (where we have it) the average home on the household's
// utility. `bills` is every bill we have loaded, in any order.
export default function UsageSummary({ bills, latest, utilityAverage }) {
  if (!latest) {
    return (
      <p className="usage-empty">
        Add a monthly bill to see how your power use and cost compare.
      </p>
    );
  }
  const byMonth = new Map(
    bills.map((b) => [b.month, { kwh: Number(b.kwh), cost: Number(b.cost) }])
  );
  const now = byMonth.get(latest.month);
  const prev = byMonth.get(shiftMonth(latest.month, -1));
  const lastYear = byMonth.get(shiftMonth(latest.month, -12));
  const perKwh = (b) => (b && b.kwh > 0 ? b.cost / b.kwh : null);
  const nowPrice = perKwh(now);

  const months = Array.from({ length: 12 }, (_, i) =>
    shiftMonth(latest.month, i - 11)
  );
  const series = (pick) => months.map((m) => pick(byMonth.get(m)) ?? null);

  const avgKwh = utilityAverage?.kwhPerMonth ?? null;
  const avgPrice =
    utilityAverage?.centsPerKwh == null
      ? null
      : utilityAverage.centsPerKwh / 100;
  const yearName = monthName(shiftMonth(latest.month, -12));

  return (
    <div className="usage-summary">
      <p className="usage-summary-title">
        {monthName(latest.month)} at a glance
      </p>
      <div className="usage-tiles">
        <Tile
          label="Power used"
          value={kwhFormat(now.kwh)}
          spark={series((b) => b?.kwh)}
        >
          <Change now={now.kwh} before={prev?.kwh} versus="vs last month" />
          <Change
            now={now.kwh}
            before={lastYear?.kwh}
            versus={`vs ${yearName}`}
          />
          <Change
            now={now.kwh}
            before={avgKwh}
            versus={`vs the average home on your utility (${avgKwh === null ? "" : kwhFormat(avgKwh)})`}
          />
        </Tile>
        <Tile
          label="Price paid"
          value={dollarFormat(now.cost)}
          spark={series((b) => b?.cost)}
        >
          <Change now={now.cost} before={prev?.cost} versus="vs last month" />
          <Change
            now={now.cost}
            before={lastYear?.cost}
            versus={`vs ${yearName}`}
          />
        </Tile>
        <Tile
          label="Price per kWh"
          value={nowPrice === null ? "—" : priceFormat(nowPrice)}
          spark={series(perKwh)}
        >
          {nowPrice !== null && (
            <>
              <Change
                now={nowPrice}
                before={perKwh(prev)}
                versus="vs last month"
              />
              <Change
                now={nowPrice}
                before={avgPrice}
                versus={`vs your utility's average (${avgPrice === null ? "" : priceFormat(avgPrice)})`}
              />
            </>
          )}
        </Tile>
      </div>
    </div>
  );
}

UsageSummary.propTypes = {
  bills: PropTypes.arrayOf(
    PropTypes.shape({
      month: PropTypes.string.isRequired,
      kwh: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      cost: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    })
  ).isRequired,
  latest: PropTypes.shape({ month: PropTypes.string.isRequired }),
  utilityAverage: PropTypes.shape({
    kwhPerMonth: PropTypes.number,
    centsPerKwh: PropTypes.number,
  }),
};

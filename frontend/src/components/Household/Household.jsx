import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getBills, getHousehold, getYearBills } from "../../lib/api.js";
import { useApiData } from "../../lib/useApiData.js";
import BillForm from "../BillForm/BillForm.jsx";
import UsageSummary from "../UsageSummary/UsageSummary.jsx";
import HourlyPrice from "../HourlyPrice/HourlyPrice.jsx";
import HouseholdMembers from "../HouseholdMembers/HouseholdMembers.jsx";
import HouseholdSetup from "./HouseholdSetup.jsx";
import MonthlyBarChart from "../MonthlyBarChart/MonthlyBarChart.jsx";
import "./Household.css";

const KWH_COLOR = "#0072b2";
const COST_COLOR = "#d55e00";
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const formatKwh = (n) => `${Math.round(n).toLocaleString("en-US")} kWh`;
const formatDollars = (n) =>
  `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const compactKwh = (n) =>
  n >= 10000 ? `${n / 1000}K` : n.toLocaleString("en-US");
const compactDollars = (n) =>
  `$${n >= 10000 ? `${n / 1000}K` : n.toLocaleString("en-US")}`;

export default function Household() {
  const [bills, setBills] = useState([]);
  const [yearBills, setYearBills] = useState([]);
  const [prevYearBills, setPrevYearBills] = useState([]);
  const [currentBill, setCurrentBill] = useState(null);
  const [currentMonth, setCurrentMonth] = useState("");
  const [error, setError] = useState("");
  // undefined while loading, null when the user has no household yet.
  const [household, setHousehold] = useState(undefined);
  const [editingHousehold, setEditingHousehold] = useState(false);
  // Utilities that serve the household's county (waits until it's known).
  const utilities = useApiData(
    household?.county ? "/api/household/utilities" : null
  );
  // Bumped after joining another household so its bills load.
  const [billsKey, setBillsKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getHousehold(controller.signal)
      .then((data) => setHousehold(data.household))
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getBills(controller.signal)
      .then((data) => {
        setBills(data.items);
        setCurrentBill(data.current);
        setCurrentMonth(data.currentMonth);
        const thisYear = data.currentMonth.slice(0, 4);
        return Promise.all([
          getYearBills(thisYear, controller.signal),
          getYearBills(String(Number(thisYear) - 1), controller.signal),
        ]);
      })
      .then(([current, previous]) => {
        setYearBills(current.items);
        setPrevYearBills(previous.items);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      });
    return () => controller.abort();
  }, [billsKey]);

  // The user joined another household: show its info and bills instead.
  function handleJoined(joined) {
    setHousehold(joined);
    setEditingHousehold(false);
    setBillsKey((k) => k + 1);
    utilities.reload();
  }

  const year = currentMonth.slice(0, 4);
  // One entry per calendar month; null where the household has no bill.
  const kwhByMonth = Array(12).fill(null);
  const costByMonth = Array(12).fill(null);
  for (const b of yearBills) {
    const i = Number(b.month.slice(5, 7)) - 1;
    kwhByMonth[i] = Number(b.kwh);
    costByMonth[i] = Number(b.cost);
  }
  const totalKwh = kwhByMonth.reduce((sum, v) => sum + (v ?? 0), 0);
  const totalCost = costByMonth.reduce((sum, v) => sum + (v ?? 0), 0);
  // For the "at a glance" tiles: the newest bill, every bill we have loaded,
  // and the average home on the household's utility.
  const latestBill = currentBill ?? bills[0] ?? null;
  const allBills = [...bills, ...yearBills, ...prevYearBills];
  const utilityAverage =
    utilities.data?.items?.find((u) => u.utilityId === household?.utilityId) ??
    null;

  // A bill was saved (added or changed): keep every list in step with it.
  function handleBillSaved(bill) {
    const withBill = (list) => [...list.filter((b) => b.id !== bill.id), bill];
    setBills((list) =>
      withBill(list)
        .sort((a, b) => b.month.localeCompare(a.month))
        .slice(0, 5)
    );
    if (bill.month.startsWith(year)) setYearBills(withBill);
    else setPrevYearBills(withBill);
    if (bill.month === currentMonth) setCurrentBill(bill);
  }

  function handleBillRemoved(bill) {
    const without = (list) => list.filter((b) => b.id !== bill.id);
    setBills(without);
    setYearBills(without);
    setPrevYearBills(without);
    if (currentBill?.id === bill.id) setCurrentBill(null);
  }

  if (household === undefined) {
    return (
      <p className="page-status" role="status">
        {error || "Loading your household…"}
      </p>
    );
  }

  // New accounts (and households saved before counties existed) are asked
  // where they live before seeing the dashboard.
  if (!household?.county) {
    return (
      <HouseholdSetup
        initialState={household?.state ?? ""}
        onSaved={setHousehold}
        onJoined={handleJoined}
      />
    );
  }

  // Changing where the household lives (and its utility) later.
  if (editingHousehold) {
    return (
      <HouseholdSetup
        editing
        initialState={household.state}
        initialCounty={household.county}
        initialUtilityId={household.utilityId ?? undefined}
        onSaved={(saved) => {
          setHousehold(saved);
          setEditingHousehold(false);
          utilities.reload();
        }}
        onCancel={() => setEditingHousehold(false)}
      />
    );
  }

  return (
    <div className="household">
      <h1 className="household-title">Your Household</h1>
      <HouseholdMembers onJoined={handleJoined} />
      <section className="household-summary-section">
        <div className="household-summary">
          <div className="summary-item">
            <span className="summary-label">County</span>
            <span className="summary-value">
              {household.county}, {household.state}
            </span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Utility</span>
            <span className="summary-value">
              {household.utilityName ?? "Not chosen"}
            </span>
          </div>
          <button
            type="button"
            className="button"
            onClick={() => setEditingHousehold(true)}
          >
            Edit location and utility
          </button>
        </div>
      </section>
      <section>
        <h2>Power Usage</h2>
        <div className="household-card">
          <UsageSummary
            bills={allBills}
            latest={latestBill}
            utilityAverage={utilityAverage}
          />
          <details className="usage-details">
            <summary>Monthly charts and table</summary>
            <p>
              {year} total: {formatKwh(totalKwh)} &middot;{" "}
              {formatDollars(totalCost)}
            </p>
            <h3 className="chart-title">Power used (kWh)</h3>
            <MonthlyBarChart
              values={kwhByMonth}
              color={KWH_COLOR}
              label={`Power used per month in ${year}, in kilowatt-hours`}
              valueFormat={formatKwh}
              tickFormat={compactKwh}
            />
            <h3 className="chart-title">Price paid ($)</h3>
            <MonthlyBarChart
              values={costByMonth}
              color={COST_COLOR}
              label={`Amount paid per month in ${year}, in dollars`}
              valueFormat={formatDollars}
              tickFormat={compactDollars}
            />
            <details className="chart-table">
              <summary>View as table</summary>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col">kWh</th>
                    <th scope="col">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {MONTH_NAMES.map((name, i) => (
                    <tr key={name}>
                      <th scope="row">{name}</th>
                      <td>
                        {kwhByMonth[i] == null ? "—" : formatKwh(kwhByMonth[i])}
                      </td>
                      <td>
                        {costByMonth[i] == null
                          ? "—"
                          : formatDollars(costByMonth[i])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </details>
        </div>
      </section>
      <section className="household-bills">
        <h2>Input Bill</h2>
        <div className="household-card">
          <BillForm
            bills={allBills}
            currentMonth={currentMonth}
            onSaved={handleBillSaved}
            onRemoved={handleBillRemoved}
          />
          {error && <p role="alert">{error}</p>}
        </div>
      </section>

      <HourlyPrice household={household} onChange={setHousehold} />

      <section className="household-utilities">
        <div className="utilities-header">
          <h2>
            Utilities serving {household.county}, {household.state}
          </h2>
          <Link to="/utility-comparisons/new" className="compare-utilities-btn">
            Compare utilities
          </Link>
        </div>
        {utilities.loading && <p role="status">Loading utilities…</p>}
        {utilities.error && <p role="alert">{utilities.error.message}</p>}
        {utilities.data && utilities.data.items.length === 0 && (
          <p>We don&rsquo;t have utility data for this county.</p>
        )}
        {utilities.data && utilities.data.items.length > 0 && (
          <ul className="utility-list">
            {[...utilities.data.items]
              .sort(
                (a, b) =>
                  (b.utilityId === household.utilityId) -
                  (a.utilityId === household.utilityId)
              )
              .map((u) => {
                const yours = u.utilityId === household.utilityId;
                return (
                  <li
                    key={u.utilityId}
                    className={`utility-name${yours ? " utility-name--yours" : ""}`}
                  >
                    {u.name}
                    {yours && <span className="sr-only"> (your utility)</span>}
                  </li>
                );
              })}
          </ul>
        )}
      </section>
    </div>
  );
}

Household.propTypes = {};

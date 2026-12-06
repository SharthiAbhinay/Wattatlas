import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { addBill, deleteBill } from "../../lib/api.js";
import "./BillForm.css";

// "2026-12" -> "December 2026"
function monthName(month) {
  const [year, m] = month.split("-").map(Number);
  const name = new Date(year, m - 1, 1).toLocaleString("en-US", {
    month: "long",
  });
  return `${name} ${year}`;
}

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString("en-US", { month: "long" })
);
const monthKey = (year, month) => `${year}-${String(month).padStart(2, "0")}`;

// One small form for the household's monthly bill. Pick a month (this month
// to start with); if that month already has a bill, its numbers are filled
// in, and saving replaces them. `bills` is every bill the page has loaded.
export default function BillForm({ bills, currentMonth, onSaved, onRemoved }) {
  const [month, setMonth] = useState(currentMonth);
  const [kwh, setKwh] = useState("");
  const [cost, setCost] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const existing = bills.find((b) => b.month === month) ?? null;
  const savedMonths = new Set(bills.map((b) => b.month));

  // Fill in the saved figures whenever the month (or its bill) changes.
  const existingKwh = existing?.kwh;
  const existingCost = existing?.cost;
  useEffect(() => {
    setKwh(existingKwh === undefined ? "" : String(existingKwh));
    setCost(existingCost === undefined ? "" : String(existingCost));
  }, [month, existingKwh, existingCost]);

  // Bills can be entered from last January up to the current month.
  const [thisYear, thisMonth] = currentMonth.split("-").map(Number);
  const [pickedYear, pickedMonth] = month.split("-").map(Number);
  const lastMonthOf = (y) => (y === thisYear ? thisMonth : 12);

  function pickMonth(e) {
    setMonth(monthKey(pickedYear, Number(e.target.value)));
    setMessage("");
    setError("");
  }

  function pickYear(e) {
    const y = Number(e.target.value);
    setMonth(monthKey(y, Math.min(pickedMonth, lastMonthOf(y))));
    setMessage("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const { bill } = await addBill({ month, kwh, cost });
      onSaved(bill);
      setMessage(`Saved ${monthName(month)}: ${bill.kwh} kWh, $${bill.cost}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (
      !window.confirm(
        `Remove the ${monthName(month)} bill? This can't be undone.`
      )
    ) {
      return;
    }
    setMessage("");
    setError("");
    setBusy(true);
    try {
      await deleteBill(existing.id);
      onRemoved(existing);
      setMessage(`Removed the ${monthName(month)} bill.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!currentMonth) return null;

  return (
    <form className="bill-form" onSubmit={handleSubmit}>
      <div className="bill-date-row">
        <div className="bill-date-field">
          <label htmlFor="bill-month">Month</label>
          <select id="bill-month" value={pickedMonth} onChange={pickMonth}>
            {MONTH_NAMES.slice(0, lastMonthOf(pickedYear)).map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
                {savedMonths.has(monthKey(pickedYear, i + 1)) ? " (saved)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="bill-date-field">
          <label htmlFor="bill-year">Year</label>
          <select id="bill-year" value={pickedYear} onChange={pickYear}>
            {[thisYear, thisYear - 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label htmlFor="bill-kwh">Power used (kWh)</label>
      <input
        id="bill-kwh"
        name="kwh"
        type="number"
        min="0"
        step="any"
        value={kwh}
        onChange={(e) => setKwh(e.target.value)}
        required
      />
      <label htmlFor="bill-cost">Amount paid ($)</label>
      <input
        id="bill-cost"
        name="cost"
        type="number"
        min="0"
        step="0.01"
        value={cost}
        onChange={(e) => setCost(e.target.value)}
        required
      />
      <button type="submit" className="button button-primary" disabled={busy}>
        {busy ? "Saving…" : existing ? "Update bill" : "Save bill"}
      </button>
      {existing && (
        <button
          type="button"
          className="bill-remove"
          onClick={handleRemove}
          disabled={busy}
        >
          Remove this month&rsquo;s bill
        </button>
      )}
      {message && (
        <p className="bill-message" role="status">
          {message}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

BillForm.propTypes = {
  bills: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      month: PropTypes.string.isRequired,
      kwh: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      cost: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    })
  ).isRequired,
  currentMonth: PropTypes.string.isRequired,
  onSaved: PropTypes.func.isRequired,
  onRemoved: PropTypes.func.isRequired,
};

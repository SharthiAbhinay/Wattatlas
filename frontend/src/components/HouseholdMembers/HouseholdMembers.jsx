import PropTypes from "prop-types";
import { useState } from "react";
import { createHouseholdInvite, joinHousehold } from "../../lib/api.js";
import { useApiData } from "../../lib/useApiData.js";
import "./HouseholdMembers.css";

const REPLACE_WARNING =
  "Joining another household replaces your current one: its location, " +
  "utility and bills will be deleted. Continue?";

// Asks for a one-time code and joins the household that issued it.
// `confirmReplace` asks first when the user has a household set up already.
export function JoinHouseholdForm({ confirmReplace, onJoined, onCancel }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (confirmReplace && !window.confirm(REPLACE_WARNING)) return;
    setError("");
    setBusy(true);
    try {
      const { household } = await joinHousehold(code);
      onJoined(household);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="join-form" onSubmit={handleSubmit}>
      <label htmlFor="join-code" className="sr-only">
        One-time code
      </label>
      <input
        id="join-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Enter one-time code"
        maxLength={12}
        autoComplete="off"
        required
      />
      <button type="submit" className="button button-primary" disabled={busy}>
        {busy ? "Joining…" : "Join"}
      </button>
      {onCancel && (
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      )}
      {error && <span role="alert">{error}</span>}
    </form>
  );
}

JoinHouseholdForm.propTypes = {
  confirmReplace: PropTypes.bool,
  onJoined: PropTypes.func.isRequired,
  onCancel: PropTypes.func,
};

const expiryText = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// A short strip under the household summary: who is in the household, plus
// the buttons to add a person (generate a one-time code) or join another one.
export default function HouseholdMembers({ onJoined }) {
  const members = useApiData("/api/household/members");
  const [invite, setInvite] = useState(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleAdd() {
    setError("");
    setCopied(false);
    setJoining(false);
    try {
      setInvite(await createHouseholdInvite());
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(invite.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const items = members.data?.items ?? [];

  return (
    <section className="household-members" aria-label="Household members">
      <div className="members-row">
        <span className="members-label">Members</span>
        <ul className="members-list">
          {members.loading && <li role="status">Loading…</li>}
          {items.map((m) => (
            <li key={m.id} className="member-chip">
              {m.username}
              {m.isYou && <span className="member-you"> (you)</span>}
            </li>
          ))}
        </ul>
        <div className="members-actions">
          <button
            type="button"
            className="button button-primary"
            onClick={handleAdd}
          >
            Add member
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setInvite(null);
              setJoining((open) => !open);
            }}
          >
            Join a household
          </button>
        </div>
      </div>
      {members.error && <p role="alert">{members.error.message}</p>}
      {error && <p role="alert">{error}</p>}
      {invite && (
        <p className="members-note">
          Give this code to the new member:{" "}
          <strong className="invite-code">{invite.code}</strong>. It works once
          and expires {expiryText(invite.expiresAt)}.{" "}
          <button type="button" className="button" onClick={handleCopy}>
            {copied ? "Copied" : "Copy"}
          </button>{" "}
          <button
            type="button"
            className="button"
            onClick={() => setInvite(null)}
          >
            Done
          </button>
        </p>
      )}
      {joining && (
        <JoinHouseholdForm
          confirmReplace
          onJoined={(household) => {
            setJoining(false);
            onJoined(household);
          }}
          onCancel={() => setJoining(false)}
        />
      )}
    </section>
  );
}

HouseholdMembers.propTypes = {
  onJoined: PropTypes.func.isRequired,
};

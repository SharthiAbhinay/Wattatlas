import { randomInt } from "node:crypto";
import { getDb } from "../config/db.js";

const households = () => getDb().collection("households");
const invites = () => getDb().collection("householdInvites");

// Each household has its own _id and a memberIds array of user ObjectIds.
// A user belongs to at most one household (unique index on memberIds).

export function findHousehold(userId) {
  return households().findOne({ memberIds: userId });
}

// Bills belong to a household, so a user who hasn't set one up yet gets an
// empty one (no state or county) the first time they need it.
export async function ensureHousehold(userId) {
  const existing = await findHousehold(userId);
  if (existing) return existing;
  const now = new Date();
  const doc = {
    state: null,
    county: null,
    countyFips: null,
    utilityId: null,
    utilityName: null,
    memberIds: [userId],
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await households().insertOne(doc);
  return { ...doc, _id: insertedId };
}

export async function saveHousehold(
  userId,
  { state, county, countyFips, utilityId = null, utilityName = null }
) {
  const existing = await findHousehold(userId);
  if (existing) {
    // A rate plan belongs to one utility, so changing utility clears it.
    const planGone =
      existing.utilityId === utilityId
        ? {}
        : { rateLabel: null, rateName: null };
    return households().findOneAndUpdate(
      { _id: existing._id },
      {
        $set: {
          state,
          county,
          countyFips,
          utilityId,
          utilityName,
          ...planGone,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );
  }
  const now = new Date();
  const doc = {
    state,
    county,
    countyFips,
    utilityId,
    utilityName,
    memberIds: [userId],
    createdAt: now,
    updatedAt: now,
  };
  const { insertedId } = await households().insertOne(doc);
  return { ...doc, _id: insertedId };
}

// ---- Joining a household with a one-time code ----------------------------

export const INVITE_TTL_MS = 24 * 60 * 60 * 1000;
// No 0/O, 1/I/L, so a code is easy to read out and type.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

function makeCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

// "abcd-efgh" and "ABCDEFGH" are the same code.
export function normalizeCode(input) {
  return String(input ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

// "ABCDEFGH" -> "ABCD-EFGH" for showing to people.
export const formatCode = (code) =>
  `${code.slice(0, CODE_LENGTH / 2)}-${code.slice(CODE_LENGTH / 2)}`;

// A new single-use code that lets one person join this household.
export async function createInvite(householdId, createdBy) {
  const now = new Date();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const doc = {
      code: makeCode(),
      householdId,
      createdBy,
      createdAt: now,
      expiresAt: new Date(now.getTime() + INVITE_TTL_MS),
      usedAt: null,
      usedBy: null,
    };
    try {
      await invites().insertOne(doc);
      return doc;
    } catch (err) {
      if (err.code !== 11000) throw err; // code already taken: try another
    }
  }
  throw new Error("Couldn't generate a code. Try again.");
}

// Uses a code to put the user into that household. Returns { household } or
// { error, status }. The code is claimed atomically, so it only ever works once.
// A user with a household of their own (nobody else in it) leaves it behind:
// that household and its bills are deleted, because a user belongs to one
// household at a time.
export async function joinWithInvite(userId, rawCode) {
  const code = normalizeCode(rawCode);
  const bad = { error: "That code isn't valid or has expired.", status: 400 };
  if (code.length !== CODE_LENGTH) return bad;

  const now = new Date();
  const open = { code, usedAt: null, expiresAt: { $gt: now } };
  const invite = await invites().findOne(open);
  if (!invite) return bad;

  const target = await households().findOne({ _id: invite.householdId });
  if (!target) return bad;

  const current = await findHousehold(userId);
  if (current && current._id.equals(target._id)) {
    return { error: "You're already in this household.", status: 409 };
  }
  if (current && current.memberIds.length > 1) {
    return {
      error: "You already share a household with other people.",
      status: 409,
    };
  }

  const claimed = await invites().findOneAndUpdate(
    open,
    { $set: { usedAt: now, usedBy: userId } },
    { returnDocument: "before" }
  );
  if (!claimed) return bad; // someone else used it a moment ago

  if (current) {
    await getDb().collection("bills").deleteMany({ householdId: current._id });
    await households().deleteOne({ _id: current._id });
  }
  const household = await households().findOneAndUpdate(
    { _id: target._id },
    { $addToSet: { memberIds: userId }, $set: { updatedAt: now } },
    { returnDocument: "after" }
  );
  return { household };
}

// The rate plan the household is on (or nulls to clear it).
export function setHouseholdRate(householdId, { rateLabel, rateName }) {
  return households().findOneAndUpdate(
    { _id: householdId },
    { $set: { rateLabel, rateName, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

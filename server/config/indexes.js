import { getDb } from "./db.js";

// createIndex does nothing when the index already exists, so this runs on
// every server start and at the end of each seed script. A database created
// before households could have several members needs one run of
// `npm run migrate:households` first.
export async function ensureIndexes() {
  const db = getDb();
  await Promise.all([
    db.collection("users").createIndex({ usernameLower: 1 }, { unique: true }),
    db.collection("households").createIndex({ memberIds: 1 }, { unique: true }),
    db
      .collection("householdInvites")
      .createIndex({ code: 1 }, { unique: true }),
    // Expired codes are cleaned up automatically.
    db
      .collection("householdInvites")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("bills").createIndex(
      { householdId: 1, month: -1 },
      // Skip any leftover bills that never got a household.
      {
        unique: true,
        partialFilterExpression: { householdId: { $exists: true } },
      }
    ),
    db.collection("comparisons").createIndex({ userId: 1, updatedAt: -1 }),
    db
      .collection("utilityComparisons")
      .createIndex({ userId: 1, updatedAt: -1 }),
    db
      .collection("stateSales")
      .createIndex(
        { state: 1, sector: 1, year: 1, month: 1 },
        { unique: true }
      ),
    db.collection("stateSales").createIndex({ year: 1, sector: 1 }),
    db.collection("places").createIndex({ type: 1, state: 1, total: -1 }),
    db.collection("utilities").createIndex({ utilityId: 1 }, { unique: true }),
    db.collection("utilities").createIndex({ states: 1, name: 1 }),
    db
      .collection("utilityStats")
      .createIndex({ utilityId: 1, state: 1, year: -1 }),
    db.collection("utilityStats").createIndex({ state: 1, year: -1 }),
    db
      .collection("utilityTerritories")
      .createIndex({ state: 1, county: 1, year: -1 }),
    db
      .collection("utilityTerritories")
      .createIndex({ countyFips: 1, year: -1 }),
    db.collection("utilityTerritories").createIndex({ utilityId: 1, year: -1 }),
  ]);
}

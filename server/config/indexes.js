import { getDb } from "./db.js";

// Dropping an index that isn't there (or from a collection that doesn't exist
// yet, as on a fresh database) is fine. Any other error is real, so rethrow it.
function ignoreMissing(err) {
  if (
    err?.codeName === "IndexNotFound" ||
    err?.codeName === "NamespaceNotFound"
  ) {
    return null;
  }
  throw err;
}

// Households used to be keyed by a single userId. Convert those documents to
// memberIds: [userId] and drop the old unique userId index, which would
// reject new households that have no userId.
async function migrateHouseholds(db) {
  const households = db.collection("households");
  // Drop the old index first: once userId is removed from several households,
  // they would all count as null on that unique index and clash.
  await households.dropIndex("userId_1").catch(ignoreMissing);
  await households.updateMany({ userId: { $exists: true } }, [
    { $set: { memberIds: ["$userId"] } },
    { $unset: "userId" },
  ]);

  // Bills used to be keyed by userId. Give each one its household and author.
  const bills = db.collection("bills");
  await bills.dropIndex("userId_1_month_-1").catch(ignoreMissing);

  // An earlier version of the household index had no partialFilterExpression.
  // createIndex can't change an existing index's options, so drop that one
  // (only that one) and let ensureIndexes recreate it.
  const existing = await bills
    .indexes()
    .catch((err) => ignoreMissing(err) ?? []);
  const stale = existing.find(
    (i) => i.name === "householdId_1_month_-1" && !i.partialFilterExpression
  );
  if (stale) await bills.dropIndex(stale.name);
  const legacy = await bills.find({ userId: { $exists: true } }).toArray();
  for (const bill of legacy) {
    const household = await households.findOne({ memberIds: bill.userId });
    if (!household) continue;
    try {
      await bills.updateOne(
        { _id: bill._id },
        {
          $set: { householdId: household._id, authorId: bill.userId },
          $unset: { userId: "" },
        }
      );
    } catch (err) {
      // Two members of one household billed the same month: keep the first.
      if (err.code !== 11000) throw err;
    }
  }
}

// createIndex does nothing when the index already exists, so this runs on
// every server start and at the end of each seed script.
export async function ensureIndexes() {
  const db = getDb();
  await migrateHouseholds(db);
  await Promise.all([
    db.collection("users").createIndex({ usernameLower: 1 }, { unique: true }),
    db.collection("households").createIndex({ memberIds: 1 }, { unique: true }),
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

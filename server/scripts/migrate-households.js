// One-time upgrade for databases created before households could have several
// members. Earlier versions ran this on every server start; now it runs only
// when asked. It is safe to run again: data already converted is skipped.
//
//   npm run migrate:households
//
// Needs MONGODB_URI in .env, like the seed scripts.
import dotenv from "dotenv";
import { closeDb, connectDb } from "../config/db.js";
import { ensureIndexes } from "../config/indexes.js";

dotenv.config({ quiet: true });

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
// memberIds: [userId], and give each old bill its household and author.
async function migrateHouseholds(db) {
  const households = db.collection("households");
  // Drop the old unique userId index first: once userId is removed from
  // several households, they would all count as null on it and clash.
  await households.dropIndex("userId_1").catch(ignoreMissing);
  const converted = await households.updateMany({ userId: { $exists: true } }, [
    { $set: { memberIds: ["$userId"] } },
    { $unset: "userId" },
  ]);

  // Bills used to be keyed by userId.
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

  let moved = 0;
  let duplicates = 0;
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
      moved += 1;
    } catch (err) {
      // Two members of one household billed the same month: keep the first.
      if (err.code !== 11000) throw err;
      duplicates += 1;
    }
  }
  return { households: converted.modifiedCount, bills: moved, duplicates };
}

async function main() {
  const db = await connectDb();
  const result = await migrateHouseholds(db);
  // Recreate any index the migration dropped, with its current options.
  await ensureIndexes();
  console.log(
    `Households converted: ${result.households}. ` +
      `Bills moved to their household: ${result.bills}` +
      (result.duplicates
        ? ` (${result.duplicates} duplicate months kept as they were).`
        : ".") +
      " Indexes are up to date."
  );
}

try {
  await main();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closeDb();
}

import Contact from "../models/ContactSchema.js";

/**
 * One-time, idempotent migration run at startup.
 *
 * The old {ownerId, email} sparse unique index blocked every second contact
 * without an email (a sparse COMPOUND index still indexes docs that have
 * ownerId). Replace it with the partial index defined in ContactSchema.
 */
export async function fixContactEmailIndex() {
  try {
    const indexes = await Contact.collection.indexes().catch(() => []);

    // Blank emails were stored as "" – turn them into "no email".
    // Raw collection on purpose: the schema's email setter would rewrite
    // the "" in this filter and match nothing.
    await Contact.collection.updateMany(
      { email: { $in: ["", null] } },
      { $unset: { email: "" } },
    );

    if (indexes.some((i) => i.name === "ownerId_1_email_1")) {
      await Contact.collection.dropIndex("ownerId_1_email_1");
      console.log("Dropped old contact email index");
    }
    await Contact.createIndexes();
  } catch (err) {
    console.error("Contact email index migration failed:", err.message);
  }
}

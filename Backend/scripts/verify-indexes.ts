/**
 * Verifies the indexes the public catalogue queries rely on.
 *
 * Usage (from `Backend/`):
 *   npm run verify:indexes
 *
 * Reads `DB_URL` from the local `.env`, compares `Model.schema.indexes()` with
 * the live index list in MongoDB, and exits non-zero when an expected index is
 * missing or not unique. It never prints the connection string.
 */
import "dotenv/config";
import mongoose from "mongoose";
import { Collection } from "../src/app/modules/collection/collection.model";
import { Product } from "../src/app/modules/product/product.model";
import { Review } from "../src/app/modules/review/review.model";

type IndexFields = Record<string, 1 | -1>;
type SchemaIndex = [IndexFields, { unique?: boolean; name?: string }?];

interface ExpectedIndex {
  name: string;
  unique: boolean;
  fields: string;
}

interface ActualIndex {
  name: string;
  unique: boolean;
  fields: string;
}

const describeFields = (fields: IndexFields): string =>
  Object.entries(fields)
    .map(([field, direction]) => `${field}:${direction}`)
    .join(", ");

const defaultIndexName = (fields: IndexFields): string =>
  Object.entries(fields)
    .map(([field, direction]) => `${field}_${direction}`)
    .join("_");

const readExpected = (indexes: SchemaIndex[]): ExpectedIndex[] =>
  indexes.map(([fields, options]) => ({
    name: options?.name ?? defaultIndexName(fields),
    unique: Boolean(options?.unique),
    fields: describeFields(fields),
  }));

const readActual = async (
  collection: mongoose.Collection,
): Promise<ActualIndex[]> => {
  const indexes = await collection.indexes();
  return indexes
    .filter((index) => index.name !== "_id_")
    .map((index) => ({
      name: index.name ?? "",
      unique: Boolean(index.unique),
      fields: Object.entries(index.key as IndexFields)
        .map(([field, direction]) => `${field}:${direction}`)
        .join(", "),
    }));
};

interface ExplainResult {
  queryPlanner?: { winningPlan?: unknown };
  executionStats?: { executionTimeMillis?: number; totalDocsExamined?: number; nReturned?: number };
}

interface PlanSummary {
  stages: string[];
  indexes: string[];
  collscan: boolean;
  executionTimeMillis?: number;
  docsExamined?: number;
  returned?: number;
}

const summarisePlan = (plan: unknown): PlanSummary => {
  const stages: string[] = [];
  const indexes: string[] = [];

  const visit = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    if (typeof record.stage === "string") stages.push(record.stage);
    if (typeof record.indexName === "string") indexes.push(record.indexName);
    visit(record.inputStage);
    if (Array.isArray(record.inputStages)) {
      record.inputStages.forEach(visit);
    }
  };

  visit(plan);
  return { stages, indexes, collscan: stages.includes("COLLSCAN") };
};

const checkExplain = async (
  label: string,
  run: () => unknown,
): Promise<boolean> => {
  const raw = (await run()) as ExplainResult;
  const summary = summarisePlan(raw.queryPlanner?.winningPlan);
  const stats = raw.executionStats;

  const indexLabel =
    summary.indexes.length > 0 ? summary.indexes.join(" + ") : "no index";
  const passed = !summary.collscan && summary.indexes.length > 0;

  console.log(
    `  ${passed ? "OK  " : "FAIL"}  ${label.padEnd(28)} ${summary.stages.join(" -> ")}` +
      `  [${indexLabel}]` +
      (stats?.executionTimeMillis !== undefined
        ? `  ${stats.executionTimeMillis}ms, docs ${stats.totalDocsExamined ?? "?"}/${stats.nReturned ?? "?"}`
        : ""),
  );

  return passed;
};

const REDACTED_URI = /(mongodb(?:\+srv)?:\/\/)[^@\s]*@/g;

const redact = (value: string): string => value.replace(REDACTED_URI, "$1***@");

const main = async (): Promise<void> => {
  const dbUrl = process.env.DB_URL;
  if (!dbUrl) {
    console.error("DB_URL is not set. Add it to Backend/.env first.");
    process.exit(1);
  }

  await mongoose.connect(dbUrl, { serverSelectionTimeoutMS: 10_000 });

  const models = [
    { label: "products", model: Product, collection: "products" },
    { label: "collections", model: Collection, collection: "collections" },
    { label: "reviews", model: Review, collection: "reviews" },
  ] as const;

  let failures = 0;

  console.log(`Database: ${mongoose.connection.name}`);

  for (const entry of models) {
    const expected = readExpected(
      entry.model.schema.indexes() as SchemaIndex[],
    );
    const actual = await readActual(entry.model.collection);
    const actualByName = new Map(actual.map((index) => [index.name, index]));
    const expectedNames = new Set(expected.map((index) => index.name));
    const documentCount = await entry.model.countDocuments();

    console.log(
      `\n${entry.label} (${documentCount} documents, ${actual.length} indexes)`,
    );

    for (const index of expected) {
      const live = actualByName.get(index.name);

      if (!live) {
        failures += 1;
        console.log(`  MISSING  ${index.name}  (${index.fields})`);
        continue;
      }

      if (index.unique && !live.unique) {
        failures += 1;
        console.log(
          `  NOT UNIQUE  ${index.name}  (${index.fields}) — expected unique`,
        );
        continue;
      }

      console.log(
        `  OK       ${index.name}${index.unique ? " [unique]" : ""}  (${index.fields})`,
      );
    }

    const extras = actual.filter((index) => !expectedNames.has(index.name));
    for (const index of extras) {
      console.log(
        `  EXTRA    ${index.name}  (${index.fields}) — not declared in the model`,
      );
    }
  }

  console.log("\nQuery plans (explain executionStats)");

  const sampleProduct = await Product.findOne({ status: "PUBLISHED" })
    .select("_id slug collections")
    .lean<{
      _id: mongoose.Types.ObjectId;
      slug: string;
      collections: mongoose.Types.ObjectId[];
    } | null>();

  if (!sampleProduct) {
    console.log("  Skipped product detail plans: no published product.");
  } else {
    const plans: Array<{ label: string; run: () => unknown }> = [
      {
        label: "products list",
        run: () =>
          Product.find({ status: "PUBLISHED" })
            .sort({ createdAt: -1 })
            .limit(12)
            .explain("executionStats"),
      },
      {
        label: "product by slug",
        run: () =>
          Product.findOne({
            slug: sampleProduct.slug,
            status: "PUBLISHED",
          }).explain("executionStats"),
      },
      {
        label: "related products",
        run: () =>
          Product.find({
            status: "PUBLISHED",
            collections: { $in: sampleProduct.collections },
          })
            .sort({ displayOrder: 1, createdAt: -1 })
            .limit(4)
            .explain("executionStats"),
      },
      {
        label: "product reviews",
        run: () =>
          Review.find({
            product: sampleProduct._id,
            isVisible: true,
          })
            .sort({ createdAt: -1 })
            .explain("executionStats"),
      },
      {
        label: "collections list",
        run: () =>
          Collection.find({ isActive: true })
            .sort({ displayOrder: 1, createdAt: 1 })
            .explain("executionStats"),
      },
    ];

    for (const plan of plans) {
      if (!(await checkExplain(plan.label, plan.run))) {
        failures += 1;
      }
    }
  }

  await mongoose.disconnect();

  if (failures > 0) {
    console.error(`\n${failures} expected index check(s) failed.`);
    process.exit(1);
  }

  console.log("\nAll expected indexes are present.");
};

main().catch(async (error: unknown) => {
  const message =
    error instanceof Error ? redact(error.message) : "Unknown index error";
  console.error(`Index verification failed: ${message}`);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});

/**
 * p50/p95 latency benchmark for the public read API.
 *
 * Usage (from `Backend/`):
 *   npm run dev                    # in another terminal
 *   npm run benchmark:public
 *
 * Optional environment variables:
 *   BENCH_BASE_URL   default http://localhost:5000/api/v1
 *   BENCH_ITERATIONS default 50
 *   BENCH_WARMUP     default 5
 *
 * No dependencies: uses the global `fetch` from Node 20+.
 */
const baseUrl = (process.env.BENCH_BASE_URL ?? "http://localhost:5000/api/v1")
  .replace(/\/+$/, "");

const iterations = Number(process.env.BENCH_ITERATIONS ?? "50");
const warmup = Number(process.env.BENCH_WARMUP ?? "5");

if (!Number.isInteger(iterations) || iterations < 1) {
  console.error("BENCH_ITERATIONS must be a positive integer.");
  process.exit(1);
}

if (!Number.isInteger(warmup) || warmup < 0) {
  console.error("BENCH_WARMUP must be a non-negative integer.");
  process.exit(1);
}

interface Sample {
  durationMs: number;
  status: number;
  bytes: number;
  encoding: string | null;
}

interface Result {
  label: string;
  url: string;
  targetMs: number;
  samples: Sample[];
}

const percentile = (values: number[], p: number): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = (p / 100) * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  const lowValue = sorted[low] ?? 0;
  const highValue = sorted[high] ?? lowValue;
  return lowValue + (highValue - lowValue) * (rank - low);
};

const round = (value: number): number => Math.round(value * 10) / 10;

const measure = async (label: string, path: string, targetMs: number): Promise<Result> => {
  const url = `${baseUrl}${path}`;
  const samples: Sample[] = [];

  for (let attempt = 0; attempt < warmup + iterations; attempt += 1) {
    const startedAt = performance.now();
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, br",
      },
    });
    const body = await response.arrayBuffer();
    const durationMs = performance.now() - startedAt;

    if (attempt >= warmup) {
      samples.push({
        durationMs,
        status: response.status,
        bytes: body.byteLength,
        encoding: response.headers.get("content-encoding"),
      });
    }
  }

  return { label, url, targetMs, samples };
};

const discoverSlug = async (): Promise<string | null> => {
  try {
    const response = await fetch(`${baseUrl}/products?limit=1`, {
      headers: { Accept: "application/json" },
    });
    const body = (await response.json()) as {
      data?: Array<{ slug?: string }>;
    };
    return body.data?.[0]?.slug ?? null;
  } catch {
    return null;
  }
};

const main = async (): Promise<void> => {
  const reachable = await fetch(`${baseUrl}/products?limit=1`, {
    headers: { Accept: "application/json" },
  })
    .then((response) => response.ok)
    .catch(() => false);

  if (!reachable) {
    console.error(`No API reachable at ${baseUrl}. Start it with \`npm run dev\`.`);
    process.exit(1);
  }

  const slug = await discoverSlug();

  const endpoints: Array<{ label: string; path: string; targetMs: number }> = [
    { label: "products list", path: "/products?limit=12&page=1", targetMs: 200 },
    { label: "products search", path: "/products?search=a&limit=12", targetMs: 200 },
    { label: "collections", path: "/collections", targetMs: 200 },
    { label: "homepage", path: "/homepage", targetMs: 200 },
    { label: "settings", path: "/settings", targetMs: 200 },
  ];

  if (slug) {
    endpoints.push({
      label: "product detail",
      path: `/products/${encodeURIComponent(slug)}`,
      targetMs: 100,
    });
    endpoints.push({
      label: "product reviews",
      path: `/products/${encodeURIComponent(slug)}/reviews`,
      targetMs: 100,
    });
  } else {
    console.warn("No published product found; skipping product detail/reviews.");
  }

  console.log(`Base URL: ${baseUrl}`);
  console.log(
    `Iterations: ${iterations} per endpoint (+${warmup} warmup)\n`,
  );

  const results: Result[] = [];
  for (const endpoint of endpoints) {
    results.push(await measure(endpoint.label, endpoint.path, endpoint.targetMs));
  }

  const header = [
    "endpoint".padEnd(18),
    "p50".padStart(8),
    "p95".padStart(8),
    "max".padStart(8),
    "req/s".padStart(8),
    "bytes".padStart(9),
    "encoding".padEnd(10),
    "target".padStart(9),
    "result",
  ].join(" ");
  console.log(header);
  console.log("-".repeat(header.length));

  let failures = 0;

  for (const result of results) {
    const durations = result.samples.map((sample) => sample.durationMs);
    const p50 = percentile(durations, 50);
    const p95 = percentile(durations, 95);
    const max = Math.max(...durations);
    const mean = durations.reduce((total, value) => total + value, 0) / durations.length;
    const throughput = mean > 0 ? 1000 / mean : 0;
    const statuses = [...new Set(result.samples.map((sample) => sample.status))];
    const totalBytes = result.samples.reduce(
      (total, sample) => total + sample.bytes,
      0,
    );
    const encoding =
      result.samples.find((sample) => sample.encoding)?.encoding ?? "identity";
    const ok = statuses.every((status) => status >= 200 && status < 300);
    const passed = ok && p95 <= result.targetMs;

    if (!passed) failures += 1;

    console.log(
      [
        result.label.padEnd(18),
        `${round(p50)}ms`.padStart(8),
        `${round(p95)}ms`.padStart(8),
        `${round(max)}ms`.padStart(8),
        round(throughput).toFixed(0).padStart(8),
        String(Math.round(totalBytes / result.samples.length)).padStart(9),
        encoding.padEnd(10),
        `<${result.targetMs}ms`.padStart(9),
        passed ? "PASS" : `FAIL${ok ? "" : ` (${statuses.join(",")})`}`,
      ].join(" "),
    );
  }

  console.log("");
  if (failures > 0) {
    console.error(`${failures} endpoint(s) missed the p95 target.`);
    process.exit(1);
  }

  console.log("All public endpoints met their p95 target.");
};

main().catch((error: unknown) => {
  console.error(
    "Benchmark failed:",
    error instanceof Error ? error.message : "unknown error",
  );
  process.exit(1);
});

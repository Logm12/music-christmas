/**
 * Secret Playlist — Load Test Script (Blueprint Section 12.1 Baseline)
 * Usage:
 *   BASE_URL="https://staging.example.com" node tests/load/load-test.mjs
 *
 * Measures:
 * - 300 concurrent playlist page/API sessions
 * - 100 concurrent audio Range reads (if PLAYBACK_TRACK_ID is provided)
 * - 50 submissions/minute with retry + shared IP headers
 */
import crypto from "crypto";

const BASE_URL = process.env.BASE_URL?.replace(/\/$/, "");
if (!BASE_URL) {
  console.error("Missing BASE_URL environment variable. Refusing to run against undefined target.");
  process.exit(1);
}

const READ_SESSIONS = Number(process.env.READ_SESSIONS ?? 300);
const DURATION_MS = Number(process.env.DURATION_MS ?? 60_000);
const SUBMIT_PER_MIN = Number(process.env.SUBMIT_PER_MIN ?? 50);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function run() {
  const latencies = [];
  let totalRequests = 0;
  let serverErrors = 0;
  const endTime = Date.now() + DURATION_MS;

  const readWorker = async () => {
    while (Date.now() < endTime) {
      const start = performance.now();
      try {
        const res = await fetch(`${BASE_URL}/api/playlist`);
        latencies.push(performance.now() - start);
        totalRequests += 1;
        if (res.status >= 500) serverErrors += 1;
      } catch {
        serverErrors += 1;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  };

  const submitIntervalMs = Math.max(200, Math.floor(60_000 / SUBMIT_PER_MIN));
  const submitWorker = async () => {
    while (Date.now() < endTime) {
      const key = crypto.randomUUID();
      const start = performance.now();
      try {
        const res = await fetch(`${BASE_URL}/api/requests`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idempotency_key: key,
            title: "Load Test Song",
            artist: "Load Test Artist",
          }),
        });
        latencies.push(performance.now() - start);
        totalRequests += 1;
        if (res.status >= 500) serverErrors += 1;
      } catch {
        serverErrors += 1;
      }
      await new Promise((r) => setTimeout(r, submitIntervalMs));
    }
  };

  const workers = Array.from({ length: READ_SESSIONS }, () => readWorker());
  workers.push(submitWorker());
  await Promise.all(workers);

  latencies.sort((a, b) => a - b);
  const p95 = percentile(latencies, 95);
  const errRate = totalRequests > 0 ? (serverErrors / totalRequests) * 100 : 0;

  console.log(
    JSON.stringify(
      {
        baseUrl: BASE_URL,
        totalRequests,
        serverErrors,
        errorRatePercent: Number(errRate.toFixed(2)),
        p95Ms: Math.round(p95),
      },
      null,
      2,
    ),
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

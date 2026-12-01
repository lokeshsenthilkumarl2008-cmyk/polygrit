import { executeCode } from "./api";
import type { ComparisonResult, ExecuteRequest } from "../types";

const REST_MIN_OVERHEAD_MS = 80;
const REST_MAX_OVERHEAD_MS = 160;

// MOCK: traditional REST microservice ka extra network hop simulate karta hai
// (alag container tak jana, serialization, wapas aana).
// Real backend ke saath bhi ye hissa mock hi rahega, jaisa PDF mein likha hai.
async function simulateRestOverhead(): Promise<number> {
  const overhead =
    REST_MIN_OVERHEAD_MS +
    Math.round(Math.random() * (REST_MAX_OVERHEAD_MS - REST_MIN_OVERHEAD_MS));
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, overhead));
  return Math.round(performance.now() - start);
}

export async function runComparison(
  req: ExecuteRequest
): Promise<Omit<ComparisonResult, "id">> {
  // Polyglot engine: backend ka executionTimeMs (mock mode mein fake number)
  const res = await executeCode(req);
  const polyglotMs = res.executionTimeMs;

  // Traditional REST: wahi execution time + network overhead
  const overheadMs = await simulateRestOverhead();
  const restMs = polyglotMs + overheadMs;

  const speedup = Math.round((restMs / Math.max(polyglotMs, 1)) * 10) / 10;

  return {
    language: req.language,
    status: res.status,
    polyglotMs,
    restMs,
    speedup,
    timestamp: Date.now(),
  };
}
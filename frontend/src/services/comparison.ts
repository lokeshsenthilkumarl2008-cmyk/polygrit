import { executeCode } from "./api";
import type { ComparisonResult, ExecuteRequest } from "../types";

export async function runComparison(
  req: ExecuteRequest
): Promise<Omit<ComparisonResult, "id">> {
  const startedAt = performance.now();
  const res = await executeCode(req);
  const requestMs = Math.round(performance.now() - startedAt);
  const overheadFactor = Math.round((requestMs / Math.max(res.executionTimeMs, 1)) * 10) / 10;

  return {
    language: req.language,
    status: res.status,
    engineMs: res.executionTimeMs,
    requestMs,
    overheadFactor,
    timestamp: Date.now(),
  };
}
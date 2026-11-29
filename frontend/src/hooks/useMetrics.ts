import { useEffect, useState } from "react";
import type { ExecutionStatus, Language, RunRecord } from "../types";
import {
  clearExecutionHistory,
  fetchExecutionHistory,
} from "../services/api";

let runId = 0;

export function useMetrics() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    setIsLoading(true);
    setLoadError(null);
    fetchExecutionHistory()
      .then((history) => {
        if (!active) return;
        const records = history
          .map((item, index): RunRecord => ({
            id: index + 1,
            language: item.language as Language,
            status:
              item.status === "COMPLETED"
                ? "SUCCESS"
                : item.status === "TIMEOUT"
                  ? "TIMEOUT"
                  : item.status === "MEMORY_EXCEEDED"
                    ? "MEMORY_EXCEEDED"
                    : "ERROR",
            executionTimeMs: item.executionTime,
            timestamp: Date.parse(item.createdAt) || Date.now(),
          }))
          .sort((a, b) => a.timestamp - b.timestamp);
        setRuns(records);
        setLoadError(null);
      })
      .catch((error) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Could not load metrics.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const retryLoad = () => setRefreshKey((key) => key + 1);

  const recordRun = (
    language: Language,
    status: ExecutionStatus,
    executionTimeMs: number
  ) => {
    setRuns((prev) => [
      ...prev,
      { id: ++runId, language, status, executionTimeMs, timestamp: Date.now() },
    ]);
  };

  const clearRuns = async () => {
    await clearExecutionHistory();
    setRuns([]);
  };

  return { runs, recordRun, clearRuns, isLoading, loadError, retryLoad };
}
import { useEffect, useState } from "react";
import type { RunRecord } from "../types";
import {
  clearExecutionHistory,
  fetchExecutionHistory,
} from "../services/api";

export function useMetrics() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    fetchExecutionHistory()
      .then((history) => {
        if (!active) return;
        const records = history
          .map((item, index): RunRecord => ({
            id: index + 1,
            historyId: item.id,
            language: item.language,
            status: item.status,
            executionTimeMs: item.executionTimeMs,
            timestamp: item.timestamp,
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

  const retryLoad = () => {
    setIsLoading(true);
    setLoadError(null);
    setRefreshKey((key) => key + 1);
  };

  const clearRuns = async () => {
    await clearExecutionHistory();
    setRuns([]);
  };

  return { runs, clearRuns, isLoading, loadError, retryLoad };
}
import { useState } from "react";
import ComparisonPanel from "./ComparisonPanel";
import Console from "./Console";
import MetricsPanel from "./MetricsPanel";
import type { MetricsStats } from "../utils/metrics";
import type { ComparisonResult, ConsoleLine, RunRecord } from "../types";

interface Props {
  lines: ConsoleLine[];
  onClearConsole: () => void;
  runs: RunRecord[];
  stats: MetricsStats;
  onClearMetrics: () => void;
  isLoading: boolean;
  loadError: string | null;
  onRetryMetrics: () => void;
  comparisons: ComparisonResult[];
  isComparing: boolean;
  onCompare: () => void;
  onClearComparisons: () => void;
  isRunning: boolean;
}

type PanelTab = "console" | "metrics" | "compare";

export default function BottomPanel({
  lines,
  onClearConsole,
  runs,
  stats,
  onClearMetrics,
  isLoading,
  loadError,
  onRetryMetrics,
  comparisons,
  isComparing,
  onCompare,
  onClearComparisons,
  isRunning,
}: Props) {
  const [active, setActive] = useState<PanelTab>("console");

  return (
    <div className="bottom-panel">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${active === "console" ? "active" : ""}`}
          onClick={() => setActive("console")}
        >
          Console
        </button>
        <button
          type="button"
          className={`panel-tab ${active === "metrics" ? "active" : ""}`}
          onClick={() => setActive("metrics")}
        >
          Metrics
          {isRunning && <span className="live-dot" title="Running..." />}
          {runs.length > 0 && <span className="panel-badge">{runs.length}</span>}
        </button>
        <button
          type="button"
          className={`panel-tab ${active === "compare" ? "active" : ""}`}
          onClick={() => setActive("compare")}
        >
          Compare
          {comparisons.length > 0 && <span className="panel-badge">{comparisons.length}</span>}
        </button>
      </div>
      <div className="panel-content">
        {active === "console" && <Console lines={lines} onClear={onClearConsole} />}
        {active === "metrics" && (
          <MetricsPanel
            runs={runs}
            stats={stats}
            onClear={onClearMetrics}
            isLoading={isLoading}
            loadError={loadError}
            onRetry={onRetryMetrics}
          />
        )}
        {active === "compare" && (
          <ComparisonPanel
            results={comparisons}
            isComparing={isComparing}
            onCompare={onCompare}
            onClear={onClearComparisons}
          />
        )}
      </div>
    </div>
  );
}
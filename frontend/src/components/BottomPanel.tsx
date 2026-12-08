import { useState } from "react";
import ComparisonPanel from "./ComparisonPanel";
import Console from "./Console";
import MetricsPanel from "./MetricsPanel";
import ScriptsPanel from "./ScriptsPanel";
import type { MetricsStats } from "../utils/metrics";
import type { ComparisonResult, ConsoleLine, RunRecord, SavedScript } from "../types";

interface Props {
  lines: ConsoleLine[];
  onClearConsole: () => void;
  runs: RunRecord[];
  stats: MetricsStats;
  onClearMetrics: () => void;
  isLoading: boolean;
  loadError: string | null;
  onRetryMetrics: () => void;
  onViewRun: (id: string) => void;
  onDeleteRun: (id: string) => void;
  comparisons: ComparisonResult[];
  isComparing: boolean;
  onCompare: () => void;
  onClearComparisons: () => void;
  isRunning: boolean;
  scripts: SavedScript[];
  scriptsLoading: boolean;
  scriptsError: string | null;
  activeScriptId: string | null;
  onOpenScript: (script: SavedScript) => void;
  onDeleteScript: (id: string) => void;
  onRefreshScripts: () => void;
}

type PanelTab = "console" | "metrics" | "compare" | "scripts";

export default function BottomPanel({
  lines,
  onClearConsole,
  runs,
  stats,
  onClearMetrics,
  isLoading,
  loadError,
  onRetryMetrics,
  onViewRun,
  onDeleteRun,
  comparisons,
  isComparing,
  onCompare,
  onClearComparisons,
  isRunning,
  scripts,
  scriptsLoading,
  scriptsError,
  activeScriptId,
  onOpenScript,
  onDeleteScript,
  onRefreshScripts,
}: Props) {
  const [active, setActive] = useState<PanelTab>("console");

  return (
    <div className="bottom-panel">
      <div className="panel-tabs">
        <button
          className={`panel-tab ${active === "console" ? "active" : ""}`}
          onClick={() => setActive("console")}
        >
          Console
        </button>
        <button
          className={`panel-tab ${active === "metrics" ? "active" : ""}`}
          onClick={() => setActive("metrics")}
        >
          Metrics
          {isRunning && <span className="live-dot" title="Running..." />}
          {runs.length > 0 && <span className="panel-badge">{runs.length}</span>}
        </button>
        <button
          className={`panel-tab ${active === "compare" ? "active" : ""}`}
          onClick={() => setActive("compare")}
        >
          Compare
          {comparisons.length > 0 && <span className="panel-badge">{comparisons.length}</span>}
        </button>
        <button
          className={`panel-tab ${active === "scripts" ? "active" : ""}`}
          onClick={() => setActive("scripts")}
        >
          Scripts
          {scripts.length > 0 && <span className="panel-badge">{scripts.length}</span>}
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
            onViewRun={onViewRun}
            onDeleteRun={onDeleteRun}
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
        {active === "scripts" && (
          <ScriptsPanel
            scripts={scripts}
            isLoading={scriptsLoading}
            error={scriptsError}
            activeScriptId={activeScriptId}
            onOpen={onOpenScript}
            onDelete={onDeleteScript}
            onRefresh={onRefreshScripts}
          />
        )}
      </div>
    </div>
  );
}
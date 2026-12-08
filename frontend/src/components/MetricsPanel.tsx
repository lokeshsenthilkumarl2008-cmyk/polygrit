import MetricCard from "./MetricCard";
import RunTrendChart from "./RunTrendChart";
import { computeByLanguage, type MetricsStats } from "../utils/metrics";
import { downloadFile, runsToCsv } from "../utils/exportCsv";
import type { RunRecord } from "../types";

interface Props {
  runs: RunRecord[];
  stats: MetricsStats;
  onClear: () => void;
  isLoading?: boolean;
  loadError?: string | null;
  onRetry?: () => void;
  onViewRun: (id: string) => void;
  onDeleteRun: (id: string) => void;
}

const ms = (value: number | null) => (value === null ? "-" : `${value} ms`);

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString("en-GB", { hour12: false });

export default function MetricsPanel({
  runs,
  stats,
  onClear,
  isLoading = false,
  loadError,
  onRetry,
  onViewRun,
  onDeleteRun,
}: Props) {
  if (isLoading) {
    return <div className="console-empty metrics-empty">Loading metrics from the backend...</div>;
  }

  if (loadError) {
    return (
      <div className="console-empty metrics-empty metrics-error" role="alert">
        <p>{loadError}</p>
        {onRetry && (
          <button type="button" className="clear-btn metrics-retry" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <div className="console-empty metrics-empty">
        No runs yet. Run some code (Ctrl+Enter) to see execution metrics here.
      </div>
    );
  }

  const successTone = stats.successRate >= 80 ? "good" : stats.successRate < 50 ? "bad" : "default";
  const recent = [...runs].reverse().slice(0, 5);
  const byLanguage = computeByLanguage(runs);

  const handleExport = () => {
    downloadFile("polyglotmesh-runs.csv", runsToCsv(runs));
  };

  return (
    <div className="metrics-panel">
      <div className="metrics-grid">
        <MetricCard label="Last run" value={ms(stats.lastMs)} />
        <MetricCard label="Average" value={ms(stats.avgMs)} />
        <MetricCard label="Fastest" value={ms(stats.fastestMs)} tone="good" />
        <MetricCard label="Slowest" value={ms(stats.slowestMs)} tone="bad" />
        <MetricCard label="Total runs" value={String(stats.totalRuns)} />
        <MetricCard label="Success rate" value={`${stats.successRate}%`} tone={successTone} />
      </div>

      <div className="metrics-recent-header">
        <span>EXECUTION TREND</span>
        <span className="metrics-actions">
          <button className="clear-btn" onClick={handleExport}>
            Export CSV
          </button>
          <button className="clear-btn" onClick={onClear}>
            Reset metrics
          </button>
        </span>
      </div>
      <RunTrendChart runs={runs} />

      <div className="metrics-recent-header">
        <span>BY LANGUAGE</span>
      </div>
      <table className="metrics-table">
        <thead>
          <tr>
            <th>Language</th>
            <th>Runs</th>
            <th>Avg time</th>
            <th>Success</th>
          </tr>
        </thead>
        <tbody>
          {byLanguage.map((row) => (
            <tr key={row.language}>
              <td>{row.language}</td>
              <td>{row.runs}</td>
              <td>{row.avgMs} ms</td>
              <td>{row.successRate}%</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="metrics-recent-header">
        <span>RECENT RUNS</span>
      </div>
      <table className="metrics-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Language</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((r) => (
            <tr key={r.id}>
              <td>{formatTime(r.timestamp)}</td>
              <td>{r.language}</td>
              <td className={`status-${r.status.toLowerCase()}`}>{r.status}</td>
              <td>{r.executionTimeMs} ms</td>
              <td>
                <span className="metrics-actions">
                  <button className="clear-btn" onClick={() => onViewRun(r.historyId)}>
                    View
                  </button>
                  <button className="clear-btn danger" onClick={() => onDeleteRun(r.historyId)}>
                    Delete
                  </button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
import ComparisonChart from "./ComparisonChart";
import MetricCard from "./MetricCard";
import type { ComparisonResult } from "../types";

interface Props {
  results: ComparisonResult[];
  isComparing: boolean;
  onCompare: () => void;
  onClear: () => void;
}

const average = (values: number[]) =>
  values.length === 0 ? 0 : Math.round(values.reduce((a, b) => a + b, 0) / values.length);

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString("en-GB", { hour12: false });

export default function ComparisonPanel({ results, isComparing, onCompare, onClear }: Props) {
  const latest = results[results.length - 1];
  const recent = [...results].reverse().slice(0, 5);

  const avgPolyglot = average(results.map((r) => r.polyglotMs));
  const avgRest = average(results.map((r) => r.restMs));
  const avgSpeedup = Math.round((avgRest / Math.max(avgPolyglot, 1)) * 10) / 10;

  return (
    <div className="metrics-panel">
      <div className="compare-toolbar">
        <button className="run-btn" onClick={onCompare} disabled={isComparing}>
          {isComparing ? "Comparing..." : "Run comparison"}
        </button>
        {results.length > 0 && (
          <button className="clear-btn" onClick={onClear}>
            Reset
          </button>
        )}
        <span className="compare-note">
          Runs the active tab's code. The REST time is simulated (mock) for comparison.
        </span>
      </div>

      {!latest ? (
        <div className="console-empty metrics-empty">
          No comparison yet. Click "Run comparison" to compare Polyglot vs a REST call.
        </div>
      ) : (
        <>
          <div className="compare-headline">
            Polyglot was <strong>{latest.speedup}x</strong> faster on the last run ({latest.language})
          </div>
          <ComparisonChart polyglotMs={latest.polyglotMs} restMs={latest.restMs} />

          <div className="metrics-grid compare-cards">
            <MetricCard label="Avg Polyglot" value={`${avgPolyglot} ms`} tone="good" />
            <MetricCard label="Avg REST (mock)" value={`${avgRest} ms`} tone="bad" />
            <MetricCard label="Avg speedup" value={`${avgSpeedup}x`} />
            <MetricCard label="Comparisons" value={String(results.length)} />
          </div>

          <div className="metrics-recent-header">
            <span>RECENT COMPARISONS</span>
          </div>
          <table className="metrics-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Language</th>
                <th>Polyglot</th>
                <th>REST (mock)</th>
                <th>Speedup</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>{formatTime(r.timestamp)}</td>
                  <td>{r.language}</td>
                  <td>{r.polyglotMs} ms</td>
                  <td>{r.restMs} ms</td>
                  <td>{r.speedup}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
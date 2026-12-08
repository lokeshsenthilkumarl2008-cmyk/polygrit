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

  const avgEngine = average(results.map((r) => r.engineMs));
  const avgRequest = average(results.map((r) => r.requestMs));
  const avgOverhead = Math.round((avgRequest / Math.max(avgEngine, 1)) * 10) / 10;

  return (
    <div className="metrics-panel">
      <div className="compare-toolbar">
        <button className="run-btn" onClick={onCompare} disabled={isComparing}>
          {isComparing ? "Measuring..." : "Measure execution"}
        </button>
        {results.length > 0 && (
          <button className="clear-btn" onClick={onClear}>
            Reset
          </button>
        )}
        <span className="compare-note">
          One backend run; compares engine time with measured end-to-end API response time.
        </span>
      </div>

      {!latest ? (
        <div className="console-empty metrics-empty">
          No measurements yet. Measure the active tab's code to compare engine time and API response time.
        </div>
      ) : (
        <>
          <div className="compare-headline">
            The full request took <strong>{latest.overheadFactor}x</strong> engine time ({latest.language})
          </div>
          <ComparisonChart engineMs={latest.engineMs} requestMs={latest.requestMs} />

          <div className="metrics-grid compare-cards">
            <MetricCard label="Avg engine time" value={`${avgEngine} ms`} tone="good" />
            <MetricCard label="Avg request time" value={`${avgRequest} ms`} tone="bad" />
            <MetricCard label="Avg overhead factor" value={`${avgOverhead}x`} />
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
                <th>Engine</th>
                <th>API request</th>
                <th>Overhead</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>{formatTime(r.timestamp)}</td>
                  <td>{r.language}</td>
                  <td>{r.engineMs} ms</td>
                  <td>{r.requestMs} ms</td>
                  <td>{r.overheadFactor}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
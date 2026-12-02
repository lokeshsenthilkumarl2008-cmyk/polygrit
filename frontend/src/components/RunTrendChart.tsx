import type { RunRecord } from "../types";

interface Props {
  runs: RunRecord[];
  maxBars?: number;
}

const CHART_HEIGHT = 60;

export default function RunTrendChart({ runs, maxBars = 20 }: Props) {
  const data = runs.slice(-maxBars);
  const max = Math.max(...data.map((r) => r.executionTimeMs), 1);
  const slot = 100 / maxBars;

  return (
    <div className="trend-wrapper">
      <svg
        className="trend-chart"
        viewBox={`0 0 100 ${CHART_HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Execution time of recent runs"
      >
        {data.map((r, i) => {
          const height = Math.max((r.executionTimeMs / max) * CHART_HEIGHT, 1.5);
          return (
            <rect
              key={r.id}
              x={i * slot + slot * 0.15}
              y={CHART_HEIGHT - height}
              width={slot * 0.7}
              height={height}
              className={`trend-bar fill-${r.status.toLowerCase()}`}
            >
              <title>{`#${r.id} ${r.language} - ${r.status} - ${r.executionTimeMs} ms`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="trend-caption">
        Last {data.length} run{data.length === 1 ? "" : "s"} | tallest bar = {max} ms
      </div>
    </div>
  );
}
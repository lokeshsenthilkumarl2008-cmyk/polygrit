interface Props {
  engineMs: number;
  requestMs: number;
}

export default function ComparisonChart({ engineMs, requestMs }: Props) {
  const max = Math.max(engineMs, requestMs, 1);
  // Bahut chhota bar bhi dikhe, isliye minimum 2% width
  const width = (value: number) => `${Math.max((value / max) * 100, 2)}%`;

  return (
    <div className="compare-chart">
      <div className="bar-row">
        <span className="bar-label">Engine execution</span>
        <div className="bar-track">
          <div className="bar polyglot" style={{ width: width(engineMs) }} />
        </div>
        <span className="bar-value">{engineMs} ms</span>
      </div>
      <div className="bar-row">
        <span className="bar-label">Full API request</span>
        <div className="bar-track">
          <div className="bar rest" style={{ width: width(requestMs) }} />
        </div>
        <span className="bar-value">{requestMs} ms</span>
      </div>
    </div>
  );
}
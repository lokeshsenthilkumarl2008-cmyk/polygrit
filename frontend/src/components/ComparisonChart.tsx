interface Props {
  polyglotMs: number;
  restMs: number;
}

export default function ComparisonChart({ polyglotMs, restMs }: Props) {
  const max = Math.max(polyglotMs, restMs, 1);
  // Bahut chhota bar bhi dikhe, isliye minimum 2% width
  const width = (value: number) => `${Math.max((value / max) * 100, 2)}%`;

  return (
    <div className="compare-chart">
      <div className="bar-row">
        <span className="bar-label">Polyglot (GraalVM)</span>
        <div className="bar-track">
          <div className="bar polyglot" style={{ width: width(polyglotMs) }} />
        </div>
        <span className="bar-value">{polyglotMs} ms</span>
      </div>
      <div className="bar-row">
        <span className="bar-label">REST call (mock)</span>
        <div className="bar-track">
          <div className="bar rest" style={{ width: width(restMs) }} />
        </div>
        <span className="bar-value">{restMs} ms</span>
      </div>
    </div>
  );
}
export default function MetricCard({ label, value, unit, hint }) {
  return (
    <article className="metric-card">
      <p className="label">{label}</p>
      <p className="metric-value">
        <span>{value}</span>
        {unit ? <span className="unit">{unit}</span> : null}
      </p>
      {hint ? <p className="hint">{hint}</p> : null}
    </article>
  );
}

export function TelemetryCard({
  icon: Icon,
  title,
  value,
  unit = '',
  context,
  badge = '',
  meterPercent = null,
  extra = null,
}) {
  const clampedPercent =
    Number.isFinite(meterPercent) ? Math.min(100, Math.max(0, meterPercent)) : null;

  return (
    <article className="card telemetry-card">
      <div className="telemetry-card-head">
        <span className="telemetry-label">
          {Icon ? <Icon size={16} strokeWidth={1.9} aria-hidden="true" /> : null}
          <span>{title}</span>
        </span>
        {badge ? <span className="telemetry-source-tag">{badge}</span> : null}
      </div>

      <div className="telemetry-value-row">
        <span className="telemetry-value">{value}</span>
        {unit ? <span className="telemetry-unit">{unit}</span> : null}
      </div>

      {extra}

      {clampedPercent !== null ? (
        <div className="telemetry-meter" aria-hidden="true">
          <div
            className="telemetry-meter-fill"
            style={{ width: `${clampedPercent}%` }}
          />
        </div>
      ) : null}

      {context ? <p className="telemetry-context">{context}</p> : null}
    </article>
  );
}

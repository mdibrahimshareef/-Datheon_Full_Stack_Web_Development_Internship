export function LoadingSkeleton() {
  return (
    <div
      className="dashboard-skeleton"
      role="status"
      aria-live="polite"
      aria-label="Loading weather telemetry"
    >
      <span className="visually-hidden">Loading weather telemetry...</span>

      <section className="card skeleton-hero" aria-hidden="true">
        <div className="skeleton-hero-left">
          <div className="skeleton-line skeleton-badge" />
          <div className="skeleton-line skeleton-title" />
          <div className="skeleton-line skeleton-subtitle" />
          <div className="skeleton-line skeleton-temp" />
          <div className="skeleton-line skeleton-meta" />
        </div>
        <div className="skeleton-circle" />
      </section>

      <section className="bento-grid" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="card skeleton-metric">
            <div className="skeleton-line skeleton-short" />
            <div className="skeleton-line skeleton-value" />
            <div className="skeleton-line skeleton-desc" />
          </div>
        ))}
      </section>

      <section className="card skeleton-chart" aria-hidden="true">
        <div className="skeleton-line skeleton-short" />
        <div className="skeleton-chart-area" />
      </section>

      <section className="forecast-grid-skeleton" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="card skeleton-forecast-card">
            <div className="skeleton-line skeleton-short" />
            <div className="skeleton-circle-sm" />
            <div className="skeleton-line skeleton-desc" />
          </div>
        ))}
      </section>
    </div>
  );
}

import { Activity, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';

function AqiBadgeIcon({ level }) {
  if (level === 1 || level === 2) {
    return <ShieldCheck size={15} aria-hidden="true" />;
  }
  if (level >= 4) {
    return <ShieldAlert size={15} aria-hidden="true" />;
  }
  return <Activity size={15} aria-hidden="true" />;
}

export function AirQualityCard() {
  const { airQuality, airQualityUnavailable } = useWeather();

  if (airQualityUnavailable || !airQuality) {
    return (
      <section className="card analytics-card" aria-labelledby="aqi-heading">
        <div className="section-header">
          <h2 id="aqi-heading" className="section-title">
            Air Quality
          </h2>
          <span className="section-meta">OpenWeather AQI (1–5 scale)</span>
        </div>
        <div className="aqi-unavailable" role="status">
          <Activity size={18} aria-hidden="true" />
          <p>Air quality data temporarily unavailable.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card analytics-card" aria-labelledby="aqi-heading">
      <div className="section-header">
        <h2 id="aqi-heading" className="section-title">
          Air Quality
        </h2>
        <span className="section-meta">OpenWeather AQI (1–5 scale)</span>
      </div>

      <div className="aqi-summary-row">
        <div className="aqi-score-block">
          <span className="aqi-score-value">{airQuality.aqi}</span>
          <span className="aqi-score-scale">/ 5</span>
        </div>

        <div className={`aqi-status-pill tone-${airQuality.tone}`}>
          <AqiBadgeIcon level={airQuality.level} />
          <span>{airQuality.label}</span>
        </div>
      </div>

      <div className="aqi-scale-bar" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`aqi-scale-segment tone-step-${step} ${
              step <= airQuality.aqi ? 'is-filled' : ''
            }`}
          />
        ))}
      </div>

      <p className="aqi-description">{airQuality.summary}</p>

      <dl className="pollutant-grid">
        {airQuality.pollutants.slice(0, 4).map((item) => (
          <div key={item.key} className="pollutant-item">
            <dt className="pollutant-label">{item.label}</dt>
            <dd className="pollutant-value">
              {item.value.toFixed(1)} <span>{item.unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

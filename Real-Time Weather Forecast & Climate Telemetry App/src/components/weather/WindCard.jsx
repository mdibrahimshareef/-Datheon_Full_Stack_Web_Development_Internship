import { Navigation, Wind } from 'lucide-react';
import { convertWindSpeed, getUnitLabels } from '../../utils/unitConverters.js';
import { degreesToCompass } from '../../utils/weatherHelpers.js';
import { TelemetryCard } from './TelemetryCard.jsx';

export function WindCard({ speedMs, deg, gustMs, units }) {
  const labels = getUnitLabels(units);
  const speed = convertWindSpeed(speedMs, units);
  const gust = Number.isFinite(gustMs) ? convertWindSpeed(gustMs, units) : null;
  const compass = degreesToCompass(deg);

  const contextParts = [];
  if (Number.isFinite(deg)) {
    contextParts.push(`Direction ${compass} (${Math.round(deg)}°)`);
  }
  if (gust !== null) {
    contextParts.push(`Gusts ${gust} ${labels.wind}`);
  }

  return (
    <TelemetryCard
      icon={Wind}
      title="Wind"
      value={speed !== null ? speed : '--'}
      unit={speed !== null ? labels.wind : ''}
      extra={
        Number.isFinite(deg) ? (
          <div className="wind-compass-row" aria-hidden="true">
            <span
              className="wind-arrow"
              style={{ transform: `rotate(${deg}deg)` }}
            >
              <Navigation size={14} strokeWidth={2} />
            </span>
            <span className="wind-compass-label">{compass}</span>
          </div>
        ) : null
      }
      context={
        contextParts.length > 0 ? contextParts.join(' · ') : 'Wind telemetry unavailable'
      }
    />
  );
}

import { Droplets, Wind } from 'lucide-react';
import {
  convertWindSpeed,
  formatTemperature,
  getUnitLabels,
} from '../../utils/unitConverters.js';
import { capitalizeWords } from '../../utils/weatherHelpers.js';
import { WeatherIcon } from '../weather/WeatherIcon.jsx';

export function ForecastDetails({ day, units }) {
  if (!day || !Array.isArray(day.entries) || day.entries.length === 0) {
    return null;
  }

  const unitLabels = getUnitLabels(units);

  return (
    <div
      className="forecast-details-panel"
      role="region"
      aria-label={`Three-hour breakdown for ${day.weekday}, ${day.shortDate}`}
    >
      <div className="forecast-details-head">
        <h3 className="forecast-details-title">
          {day.weekday}, {day.shortDate} — 3-Hour Breakdown
        </h3>
        <span className="forecast-details-count">
          {day.entries.length} {day.entries.length === 1 ? 'interval' : 'intervals'}
        </span>
      </div>

      <ul className="forecast-intervals-grid">
        {day.entries.map((slot) => (
          <li key={slot.dt} className="forecast-interval-item">
            <div className="interval-top">
              <span className="interval-time">{slot.timeLabel}</span>
              <WeatherIcon
                conditionId={slot.conditionId}
                icon={slot.icon}
                isDay={slot.isDay}
                size={26}
              />
            </div>

            <div className="interval-temp-row">
              <strong>{formatTemperature(slot.temp, units)}</strong>
              <span className="interval-feels">
                Feels {formatTemperature(slot.feelsLike, units)}
              </span>
            </div>

            <p className="interval-desc">
              {capitalizeWords(slot.conditionDescription)}
            </p>

            <div className="interval-meta">
              <span>
                <Droplets size={12} aria-hidden="true" />
                {slot.precipPercent}%
              </span>
              <span>
                <Wind size={12} aria-hidden="true" />
                {convertWindSpeed(slot.windSpeed, units)} {unitLabels.wind}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

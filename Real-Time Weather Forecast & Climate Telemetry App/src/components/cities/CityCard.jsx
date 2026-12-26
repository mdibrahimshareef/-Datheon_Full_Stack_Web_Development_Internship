import { X } from 'lucide-react';
import { formatTemperature } from '../../utils/unitConverters.js';
import { WeatherIcon } from '../weather/WeatherIcon.jsx';

export function CityCard({
  city,
  summary,
  units,
  isActive,
  onSelect,
  onUnpin,
}) {
  const region = [city.state, city.countryCode || city.country]
    .filter(Boolean)
    .join(', ');

  return (
    <div className={`city-card ${isActive ? 'is-active' : ''}`}>
      <button
        type="button"
        className="city-card-select"
        onClick={() => onSelect(city)}
        aria-current={isActive ? 'location' : undefined}
      >
        <div className="city-card-left">
          <span className="city-card-name">{city.name}</span>
          <span className="city-card-region">{region || 'Saved location'}</span>
        </div>

        <div className="city-card-right">
          {summary?.loading ? (
            <span className="city-card-loading">…</span>
          ) : summary?.error ? (
            <span className="city-card-unavailable">--</span>
          ) : summary ? (
            <>
              <WeatherIcon
                conditionId={summary.conditionId}
                icon={summary.icon}
                isDay={summary.isDay}
                size={26}
              />
              <strong className="city-card-temp">
                {formatTemperature(summary.temp, units)}
              </strong>
            </>
          ) : (
            <span className="city-card-unavailable">--</span>
          )}
        </div>
      </button>

      <button
        type="button"
        className="city-card-remove"
        onClick={() => onUnpin(city)}
        aria-label={`Remove ${city.name} from pinned cities`}
        title={`Unpin ${city.name}`}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

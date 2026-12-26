import { Suspense, lazy } from 'react';
import { Droplets } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { formatTemperature } from '../../utils/unitConverters.js';
import { WeatherIcon } from '../weather/WeatherIcon.jsx';

const HourlyChart = lazy(() =>
  import('./HourlyChart.jsx').then((mod) => ({ default: mod.HourlyChart })),
);

export function HourlyForecast() {
  const { hourlyForecast, units } = useWeather();

  if (!hourlyForecast || hourlyForecast.length === 0) return null;

  return (
    <section className="card hourly-section" aria-labelledby="hourly-heading">
      <div className="section-header">
        <h2 id="hourly-heading" className="section-title">
          24-Hour Trajectory
        </h2>
        <span className="section-meta">3-hour meteorological intervals</span>
      </div>

      <Suspense fallback={<div className="skeleton-chart-area" aria-hidden="true" />}>
        <HourlyChart entries={hourlyForecast} units={units} />
      </Suspense>

      <ul className="hourly-strip" aria-label="Upcoming 24-hour intervals">
        {hourlyForecast.map((slot) => (
          <li key={slot.dt} className="hourly-slot">
            <span className="hourly-slot-time">{slot.timeLabel}</span>
            <WeatherIcon
              conditionId={slot.conditionId}
              icon={slot.icon}
              isDay={slot.isDay}
              size={30}
            />
            <strong className="hourly-slot-temp">
              {formatTemperature(slot.temp, units)}
            </strong>
            <span className="hourly-slot-precip" title="Precipitation probability">
              <Droplets size={12} aria-hidden="true" />
              <span>{slot.precipPercent}%</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

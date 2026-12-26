import { ChevronDown, Droplets } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { formatTemperature } from '../../utils/unitConverters.js';
import { WeatherIcon } from '../weather/WeatherIcon.jsx';
import { ForecastDetails } from './ForecastDetails.jsx';

export function FiveDayForecast() {
  const {
    fiveDayForecast,
    units,
    expandedForecastDay,
    setExpandedForecastDay,
  } = useWeather();

  if (!fiveDayForecast || fiveDayForecast.length === 0) return null;

  const globalMin = Math.min(...fiveDayForecast.map((d) => d.minTemp));
  const globalMax = Math.max(...fiveDayForecast.map((d) => d.maxTemp));
  const span = Math.max(1, globalMax - globalMin);

  const selectedDay =
    fiveDayForecast.find((d) => d.dateKey === expandedForecastDay) || null;

  return (
    <section className="card forecast-section" aria-labelledby="five-day-heading">
      <div className="section-header">
        <h2 id="five-day-heading" className="section-title">
          Five-Day Outlook
        </h2>
        <span className="section-meta">Select any day to inspect 3-hour telemetry</span>
      </div>

      <ul className="five-day-grid" aria-label="Five-day forecast">
        {fiveDayForecast.map((day) => {
          const isExpanded = day.dateKey === expandedForecastDay;
          const leftPct = ((day.minTemp - globalMin) / span) * 100;
          const widthPct = Math.max(10, ((day.maxTemp - day.minTemp) / span) * 100);

          return (
            <li key={day.dateKey} className="five-day-item">
              <button
                type="button"
                className={`five-day-card-btn ${isExpanded ? 'is-expanded' : ''}`}
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedForecastDay(isExpanded ? null : day.dateKey)
                }
              >
                <div className="five-day-date-col">
                  <span className="five-day-weekday">{day.weekdayShort} </span>
                  <span className="five-day-date">{day.shortDate}</span>
                </div>

                <div className="five-day-icon-col">
                  <WeatherIcon
                    conditionId={day.conditionId}
                    icon={day.icon}
                    isDay={day.isDay}
                    size={34}
                  />
                  <span className="five-day-cond">{day.conditionMain}</span>
                </div>

                <div className="five-day-precip" title="Max precipitation probability">
                  <Droplets size={13} aria-hidden="true" />
                  <span>{day.precipPercent}%</span>
                </div>

                <div className="five-day-range-col">
                  <span className="five-day-min">
                    {formatTemperature(day.minTemp, units, { includeUnit: false })}
                  </span>
                  <div className="temp-range-track" aria-hidden="true">
                    <div
                      className="temp-range-fill"
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    />
                  </div>
                  <span className="five-day-max">
                    {formatTemperature(day.maxTemp, units, { includeUnit: false })}
                  </span>
                </div>

                <ChevronDown
                  size={16}
                  className={`five-day-chevron ${isExpanded ? 'is-rotated' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>

      {selectedDay ? <ForecastDetails day={selectedDay} units={units} /> : null}
    </section>
  );
}

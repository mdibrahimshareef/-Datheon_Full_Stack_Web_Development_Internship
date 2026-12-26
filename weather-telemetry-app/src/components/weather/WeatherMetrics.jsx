import { Cloud, Thermometer } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import {
  calculateDewPointCelsius,
  convertTemperature,
  getUnitLabels,
} from '../../utils/unitConverters.js';
import { describeCloudCover, describeDewPoint } from '../../utils/weatherHelpers.js';
import { HumidityCard } from './HumidityCard.jsx';
import { PressureCard } from './PressureCard.jsx';
import { TelemetryCard } from './TelemetryCard.jsx';
import { VisibilityCard } from './VisibilityCard.jsx';
import { WindCard } from './WindCard.jsx';

export function WeatherMetrics() {
  const { currentWeather, units } = useWeather();
  if (!currentWeather) return null;

  const labels = getUnitLabels(units);
  const tempCelsius = currentWeather.main?.temp;
  const humidity = currentWeather.main?.humidity;
  const clouds = currentWeather.clouds?.all;

  const dewPointCelsius = calculateDewPointCelsius(tempCelsius, humidity);
  const dewPointDisplay =
    dewPointCelsius !== null
      ? Math.round(convertTemperature(dewPointCelsius, units))
      : '--';

  return (
    <section aria-labelledby="telemetry-heading" className="telemetry-section">
      <div className="section-header">
        <h2 id="telemetry-heading" className="section-title">
          Atmospheric Telemetry
        </h2>
        <span className="section-meta">Live station readings & derived metrics</span>
      </div>

      <div className="bento-grid">
        <HumidityCard humidity={humidity} />
        <WindCard
          speedMs={currentWeather.wind?.speed}
          deg={currentWeather.wind?.deg}
          gustMs={currentWeather.wind?.gust}
          units={units}
        />
        <PressureCard pressureHpa={currentWeather.main?.pressure} units={units} />
        <VisibilityCard visibilityMeters={currentWeather.visibility} units={units} />
        <TelemetryCard
          icon={Cloud}
          title="Cloud Cover"
          value={Number.isFinite(clouds) ? Math.round(clouds) : '--'}
          unit={Number.isFinite(clouds) ? '%' : ''}
          meterPercent={Number.isFinite(clouds) ? clouds : null}
          context={Number.isFinite(clouds) ? describeCloudCover(clouds) : 'Unavailable'}
        />
        <TelemetryCard
          icon={Thermometer}
          title="Dew Point"
          badge="Calculated"
          value={dewPointDisplay}
          unit={dewPointCelsius !== null ? labels.temp : ''}
          context={
            dewPointCelsius !== null
              ? `${describeDewPoint(dewPointCelsius)} · Magnus formula`
              : 'Insufficient data'
          }
        />
      </div>
    </section>
  );
}

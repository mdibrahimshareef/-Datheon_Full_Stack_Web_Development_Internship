import { useWeather } from '../../hooks/useWeather.js';

export function UnitSwitcher() {
  const { units, setUnits } = useWeather();

  return (
    <div className="unit-switcher" role="group" aria-label="Measurement units">
      <button
        type="button"
        className={`segmented-btn ${units === 'metric' ? 'is-active' : ''}`}
        aria-pressed={units === 'metric'}
        onClick={() => setUnits('metric')}
        title="Metric (°C, km/h, hPa, km)"
      >
        °C
      </button>
      <button
        type="button"
        className={`segmented-btn ${units === 'imperial' ? 'is-active' : ''}`}
        aria-pressed={units === 'imperial'}
        onClick={() => setUnits('imperial')}
        title="Imperial (°F, mph, inHg, mi)"
      >
        °F
      </button>
    </div>
  );
}

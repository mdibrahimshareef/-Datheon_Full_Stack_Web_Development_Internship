import { MapPin, Pin, PinOff, RefreshCw } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { formatCityDateTime, formatUtcOffset } from '../../utils/dateHelpers.js';
import { formatTemperature } from '../../utils/unitConverters.js';
import { capitalizeWords, isDaytime } from '../../utils/weatherHelpers.js';
import { WeatherIcon } from './WeatherIcon.jsx';

export function HeroWeather() {
  const {
    selectedCity,
    currentWeather,
    todayRange,
    timezoneOffset,
    units,
    isFetching,
    isCityPinned,
    togglePinCity,
    pinnedCities,
    maxPinnedCities,
    refreshActiveCity,
  } = useWeather();

  if (!currentWeather) return null;

  const condition = currentWeather.weather?.[0] || {};
  const cityName = selectedCity?.name || currentWeather.name || 'Unknown';
  const regionParts = [
    selectedCity?.state,
    selectedCity?.country || currentWeather.sys?.country,
  ].filter(Boolean);

  const localDateTime = formatCityDateTime(currentWeather.dt, timezoneOffset);
  const utcLabel = formatUtcOffset(timezoneOffset);

  const currentTemp = formatTemperature(currentWeather.main?.temp, units);
  const feelsLike = formatTemperature(currentWeather.main?.feels_like, units);
  const highTemp = formatTemperature(todayRange?.max, units);
  const lowTemp = formatTemperature(todayRange?.min, units);

  const day = isDaytime({
    dt: currentWeather.dt,
    sunrise: currentWeather.sys?.sunrise,
    sunset: currentWeather.sys?.sunset,
    icon: condition.icon,
  });

  const pinTarget = selectedCity || {
    name: cityName,
    state: '',
    country: currentWeather.sys?.country || '',
    countryCode: currentWeather.sys?.country || '',
    lat: currentWeather.coord?.lat,
    lon: currentWeather.coord?.lon,
  };
  const pinned = isCityPinned(pinTarget);
  const pinLimitReached = !pinned && pinnedCities.length >= maxPinnedCities;

  return (
    <section
      className={`card hero-weather ${isFetching ? 'is-updating' : ''}`}
      aria-labelledby="hero-city-heading"
    >
      <div className="hero-top-row">
        <div className="hero-location-meta">
          <div className="hero-city-line">
            <MapPin size={17} className="hero-pin-icon" aria-hidden="true" />
            <h1 id="hero-city-heading" className="hero-city-name">
              {cityName}
            </h1>
            {selectedCity?.isGeolocation ? (
              <span className="pill-badge">GPS</span>
            ) : null}
          </div>
          <p className="hero-region-text">
            {regionParts.length > 0 ? regionParts.join(', ') : 'Coordinates verified'}
            <span aria-hidden="true"> · </span>
            <span>{localDateTime}</span>
            <span className="hero-utc-tag"> ({utcLabel})</span>
          </p>
        </div>

        <div className="hero-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={refreshActiveCity}
            disabled={isFetching}
            aria-label={`Refresh weather for ${cityName}`}
            title="Refresh live telemetry"
          >
            <RefreshCw
              size={15}
              className={isFetching ? 'spin-icon' : ''}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className={`btn-ghost ${pinned ? 'is-pinned' : ''}`}
            onClick={() => togglePinCity(pinTarget)}
            aria-pressed={pinned}
            disabled={pinLimitReached}
            title={
              pinLimitReached
                ? `Maximum of ${maxPinnedCities} pinned cities reached`
                : pinned
                  ? `Unpin ${cityName}`
                  : `Pin ${cityName}`
            }
          >
            {pinned ? (
              <PinOff size={15} aria-hidden="true" />
            ) : (
              <Pin size={15} aria-hidden="true" />
            )}
            <span>{pinned ? 'Pinned' : 'Pin city'}</span>
          </button>
        </div>
      </div>

      <div className="hero-main-grid">
        <div className="hero-temperature-block">
          <div className="hero-temp-readout">{currentTemp}</div>
          <div className="hero-condition-summary">
            <p className="hero-condition-title">
              {condition.main || 'Clear'}
              <span className="hero-condition-desc">
                {' '}
                — {capitalizeWords(condition.description || 'clear sky')}
              </span>
            </p>
            <div className="hero-temp-stats">
              <span>Feels like {feelsLike}</span>
              <span aria-hidden="true">·</span>
              <span>High {highTemp}</span>
              <span aria-hidden="true">·</span>
              <span>Low {lowTemp}</span>
            </div>
          </div>
        </div>

        <div className="hero-illustration">
          <WeatherIcon
            conditionId={condition.id}
            icon={condition.icon}
            isDay={day}
            size={112}
            label={`${condition.main || 'Weather'}: ${condition.description || ''}`}
          />
        </div>
      </div>
    </section>
  );
}

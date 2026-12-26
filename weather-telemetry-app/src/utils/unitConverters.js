/**
 * Unit conversion and meteorological calculation utilities.
 * All API payloads arrive in metric units (°C, m/s, hPa, meters).
 */

export function celsiusToFahrenheit(celsius) {
  if (!Number.isFinite(celsius)) return null;
  return (celsius * 9) / 5 + 32;
}

export function convertTemperature(celsius, unit = 'metric') {
  if (!Number.isFinite(celsius)) return null;
  return unit === 'imperial' ? celsiusToFahrenheit(celsius) : celsius;
}

export function formatTemperature(celsius, unit = 'metric', { includeUnit = true } = {}) {
  const value = convertTemperature(celsius, unit);
  if (value === null) return '--';
  const rounded = Math.round(value);
  return includeUnit ? `${rounded}°${unit === 'imperial' ? 'F' : 'C'}` : `${rounded}°`;
}

export function msToKmh(speedMs) {
  if (!Number.isFinite(speedMs)) return null;
  return speedMs * 3.6;
}

export function msToMph(speedMs) {
  if (!Number.isFinite(speedMs)) return null;
  return speedMs * 2.2369362920544;
}

export function convertWindSpeed(speedMs, unit = 'metric') {
  if (!Number.isFinite(speedMs)) return null;
  const converted = unit === 'imperial' ? msToMph(speedMs) : msToKmh(speedMs);
  return Math.round(converted);
}

export function hpaToInHg(pressureHpa) {
  if (!Number.isFinite(pressureHpa)) return null;
  return pressureHpa * 0.029529983071445;
}

export function convertPressure(pressureHpa, unit = 'metric') {
  if (!Number.isFinite(pressureHpa)) return null;
  if (unit === 'imperial') {
    return Number(hpaToInHg(pressureHpa).toFixed(2));
  }
  return Math.round(pressureHpa);
}

export function metersToKm(meters) {
  if (!Number.isFinite(meters)) return null;
  return meters / 1000;
}

export function kmToMiles(km) {
  if (!Number.isFinite(km)) return null;
  return km * 0.621371192;
}

export function metersToMiles(meters) {
  const km = metersToKm(meters);
  if (km === null) return null;
  return kmToMiles(km);
}

export function convertVisibility(meters, unit = 'metric') {
  if (!Number.isFinite(meters)) return null;
  const value = unit === 'imperial' ? metersToMiles(meters) : metersToKm(meters);
  return Number(value.toFixed(1));
}

/**
 * Calculate dew point (°C) from air temperature (°C) and relative humidity (%)
 * using the Magnus-Tetens approximation (Alduchov & Eskridge constants: a=17.625, b=243.04).
 *
 * Clearly marked as a derived calculation rather than a raw OpenWeatherMap field.
 */
export function calculateDewPointCelsius(tempCelsius, humidityPercent) {
  if (!Number.isFinite(tempCelsius) || !Number.isFinite(humidityPercent) || humidityPercent <= 0) {
    return null;
  }
  const rh = Math.min(100, Math.max(1, humidityPercent));
  const a = 17.625;
  const b = 243.04;
  const gamma = Math.log(rh / 100) + (a * tempCelsius) / (b + tempCelsius);
  const dewPoint = (b * gamma) / (a - gamma);
  return Number(dewPoint.toFixed(1));
}

export function getUnitLabels(unit = 'metric') {
  if (unit === 'imperial') {
    return {
      temp: '°F',
      wind: 'mph',
      pressure: 'inHg',
      visibility: 'mi',
    };
  }
  return {
    temp: '°C',
    wind: 'km/h',
    pressure: 'hPa',
    visibility: 'km',
  };
}

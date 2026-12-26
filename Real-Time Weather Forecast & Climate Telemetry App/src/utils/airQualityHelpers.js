/**
 * OpenWeatherMap Air Pollution API 1–5 AQI scale helpers.
 * Intentionally distinct from the US EPA 0–500 AQI index.
 */

const OWM_AQI_LEVELS = {
  1: {
    level: 1,
    label: 'Good',
    tone: 'good',
    summary: 'Air quality is satisfactory with minimal pollution risk.',
  },
  2: {
    level: 2,
    label: 'Fair',
    tone: 'fair',
    summary: 'Acceptable air quality; unusually sensitive individuals may notice trace particulates.',
  },
  3: {
    level: 3,
    label: 'Moderate',
    tone: 'moderate',
    summary: 'Moderate pollutant concentration; consider limiting prolonged outdoor exertion.',
  },
  4: {
    level: 4,
    label: 'Poor',
    tone: 'poor',
    summary: 'Elevated pollution levels; sensitive groups should reduce outdoor activity.',
  },
  5: {
    level: 5,
    label: 'Very Poor',
    tone: 'very-poor',
    summary: 'High pollutant concentration; avoid strenuous outdoor activity.',
  },
};

export function getAqiMeta(aqi) {
  return (
    OWM_AQI_LEVELS[aqi] || {
      level: null,
      label: 'Unavailable',
      tone: 'neutral',
      summary: 'Air quality telemetry unavailable.',
    }
  );
}

export function parseAirQualityResponse(payload) {
  const entry = payload?.list?.[0];
  if (!entry || !entry.main) return null;

  const components = entry.components || {};
  const meta = getAqiMeta(entry.main.aqi);

  return {
    aqi: entry.main.aqi,
    ...meta,
    dt: entry.dt,
    pollutants: [
      { key: 'pm2_5', label: 'PM2.5', value: components.pm2_5, unit: 'µg/m³' },
      { key: 'pm10', label: 'PM10', value: components.pm10, unit: 'µg/m³' },
      { key: 'no2', label: 'NO₂', value: components.no2, unit: 'µg/m³' },
      { key: 'o3', label: 'O₃', value: components.o3, unit: 'µg/m³' },
      { key: 'so2', label: 'SO₂', value: components.so2, unit: 'µg/m³' },
      { key: 'co', label: 'CO', value: components.co, unit: 'µg/m³' },
    ].filter((item) => Number.isFinite(item.value)),
  };
}

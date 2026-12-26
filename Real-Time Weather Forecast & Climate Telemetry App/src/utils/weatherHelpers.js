const COMPASS_DIRECTIONS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

export function degreesToCompass(degrees) {
  if (!Number.isFinite(degrees)) return '--';
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return COMPASS_DIRECTIONS[index];
}

export function describeHumidity(humidity) {
  if (!Number.isFinite(humidity)) return 'Unavailable';
  if (humidity < 30) return 'Dry air';
  if (humidity < 55) return 'Comfortable range';
  if (humidity < 75) return 'Moderately humid';
  return 'High moisture';
}

export function describePressure(pressureHpa) {
  if (!Number.isFinite(pressureHpa)) return 'Unavailable';
  if (pressureHpa < 1005) return 'Low pressure trough';
  if (pressureHpa <= 1020) return 'Steady baseline';
  return 'High pressure ridge';
}

export function describeVisibility(meters) {
  if (!Number.isFinite(meters)) return 'Unavailable';
  if (meters < 1000) return 'Dense restriction';
  if (meters < 4000) return 'Reduced visibility';
  if (meters < 8000) return 'Moderate clarity';
  return 'Clear horizontal view';
}

export function describeCloudCover(cloudsPercent) {
  if (!Number.isFinite(cloudsPercent)) return 'Unavailable';
  if (cloudsPercent <= 10) return 'Clear sky';
  if (cloudsPercent <= 35) return 'Light cloud cover';
  if (cloudsPercent <= 70) return 'Partly cloudy';
  return 'Overcast sky';
}

export function describeDewPoint(dewPointCelsius) {
  if (!Number.isFinite(dewPointCelsius)) return 'Calculated from temp & RH';
  if (dewPointCelsius < 10) return 'Crisp, dry feel';
  if (dewPointCelsius < 16) return 'Comfortable air';
  if (dewPointCelsius < 20) return 'Slightly muggy';
  return 'Humid, heavy air';
}

/**
 * Determine day/night state strictly from OpenWeatherMap timestamps (UTC seconds),
 * falling back to icon suffix only if sunrise/sunset are unavailable.
 */
export function isDaytime({ dt, sunrise, sunset, icon }) {
  if (Number.isFinite(dt) && Number.isFinite(sunrise) && Number.isFinite(sunset)) {
    return dt >= sunrise && dt < sunset;
  }
  if (typeof icon === 'string' && icon.length > 0) {
    return icon.endsWith('d');
  }
  return true;
}

export function getWeatherCategory(conditionId) {
  if (!Number.isFinite(conditionId)) return 'clear';
  if (conditionId >= 200 && conditionId < 300) return 'thunderstorm';
  if (conditionId >= 300 && conditionId < 400) return 'drizzle';
  if (conditionId >= 500 && conditionId < 600) return 'rain';
  if (conditionId >= 600 && conditionId < 700) return 'snow';
  if (conditionId >= 700 && conditionId < 800) return 'atmosphere';
  if (conditionId === 800) return 'clear';
  return 'clouds';
}

export function capitalizeWords(text) {
  if (!text) return '';
  return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

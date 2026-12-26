/**
 * City-local date & time helpers using UTC arithmetic shifted by OpenWeatherMap timezone offset (seconds).
 * Immune to host browser timezone and daylight saving differences.
 */

export function shiftToCityTime(utcSeconds, timezoneOffsetSeconds = 0) {
  return new Date((utcSeconds + timezoneOffsetSeconds) * 1000);
}

export function getCityDateKey(utcSeconds, timezoneOffsetSeconds = 0) {
  const shifted = shiftToCityTime(utcSeconds, timezoneOffsetSeconds);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCityHour(utcSeconds, timezoneOffsetSeconds = 0) {
  const shifted = shiftToCityTime(utcSeconds, timezoneOffsetSeconds);
  return shifted.getUTCHours() + shifted.getUTCMinutes() / 60;
}

export function formatCityTime(utcSeconds, timezoneOffsetSeconds = 0) {
  if (!Number.isFinite(utcSeconds)) return '--';
  const shifted = shiftToCityTime(utcSeconds, timezoneOffsetSeconds);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
  }).format(shifted);
}

export function formatCityHourShort(utcSeconds, timezoneOffsetSeconds = 0) {
  if (!Number.isFinite(utcSeconds)) return '--';
  const shifted = shiftToCityTime(utcSeconds, timezoneOffsetSeconds);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
  }).format(shifted);
}

export function formatCityDateTime(utcSeconds, timezoneOffsetSeconds = 0) {
  if (!Number.isFinite(utcSeconds)) return '--';
  const shifted = shiftToCityTime(utcSeconds, timezoneOffsetSeconds);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(shifted);
}

function parseDateKeyToUtcDate(dateKey) {
  const [year, month, day] = String(dateKey).split('-').map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function formatWeekday(dateKey, style = 'short') {
  if (!dateKey) return '--';
  const date = parseDateKeyToUtcDate(dateKey);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: style,
  }).format(date);
}

export function formatShortDate(dateKey) {
  if (!dateKey) return '--';
  const date = parseDateKeyToUtcDate(dateKey);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatUtcOffset(timezoneOffsetSeconds = 0) {
  if (!Number.isFinite(timezoneOffsetSeconds) || timezoneOffsetSeconds === 0) {
    return 'UTC';
  }
  const sign = timezoneOffsetSeconds >= 0 ? '+' : '-';
  const absMinutes = Math.round(Math.abs(timezoneOffsetSeconds) / 60);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  return minutes === 0
    ? `UTC${sign}${hours}`
    : `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}`;
}

export function formatDurationSeconds(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '--';
  const roundedMinutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(roundedMinutes / 60);
  const minutes = roundedMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function calculateDaylightDuration(sunriseSeconds, sunsetSeconds) {
  if (
    !Number.isFinite(sunriseSeconds) ||
    !Number.isFinite(sunsetSeconds) ||
    sunsetSeconds <= sunriseSeconds
  ) {
    return null;
  }
  const totalSeconds = sunsetSeconds - sunriseSeconds;
  return {
    totalSeconds,
    totalMinutes: Math.round(totalSeconds / 60),
    formatted: formatDurationSeconds(totalSeconds),
  };
}

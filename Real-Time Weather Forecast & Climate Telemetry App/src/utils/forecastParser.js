import {
  formatCityHourShort,
  formatCityTime,
  formatShortDate,
  formatWeekday,
  getCityDateKey,
  getCityHour,
} from './dateHelpers.js';
import { isDaytime } from './weatherHelpers.js';

function normalizeForecastEntry(entry, timezoneOffset) {
  const weather = entry.weather?.[0] || {};
  const pop = Number.isFinite(entry.pop) ? entry.pop : 0;

  return {
    dt: entry.dt,
    dateKey: getCityDateKey(entry.dt, timezoneOffset),
    localHour: getCityHour(entry.dt, timezoneOffset),
    timeLabel: formatCityTime(entry.dt, timezoneOffset),
    hourShortLabel: formatCityHourShort(entry.dt, timezoneOffset),
    temp: entry.main?.temp ?? null,
    feelsLike: entry.main?.feels_like ?? null,
    tempMin: entry.main?.temp_min ?? entry.main?.temp ?? null,
    tempMax: entry.main?.temp_max ?? entry.main?.temp ?? null,
    humidity: entry.main?.humidity ?? null,
    pressure: entry.main?.pressure ?? null,
    windSpeed: entry.wind?.speed ?? null,
    windDeg: entry.wind?.deg ?? null,
    windGust: entry.wind?.gust ?? null,
    clouds: entry.clouds?.all ?? null,
    pop,
    precipPercent: Math.round(pop * 100),
    conditionId: weather.id ?? 800,
    conditionMain: weather.main || 'Clear',
    conditionDescription: weather.description || 'clear sky',
    icon: weather.icon || '01d',
    isDay: isDaytime({ icon: weather.icon, dt: entry.dt }),
  };
}

/**
 * Pick the most representative daytime condition from a day's 3-hour entries.
 * Prioritizes entries closest to 13:30 city-local time, with fallback to closest daytime/midday slot.
 */
function selectRepresentativeEntry(entries) {
  if (!entries || entries.length === 0) return null;
  let best = entries[0];
  let bestDistance = Math.abs(entries[0].localHour - 13.5);

  for (let i = 1; i < entries.length; i += 1) {
    const candidate = entries[i];
    const distance = Math.abs(candidate.localHour - 13.5);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }

  return best;
}

/**
 * Transform OpenWeatherMap 5-day / 3-hour forecast payload into:
 * - hourly: next 24 hours (up to 8 three-hour slots)
 * - daily: up to 5 grouped local-calendar days with min/max temps, representative daytime condition,
 *          max precipitation probability, and preserved 3-hour entries
 * - todayRange: high/low observed+forecast temperature bounds for today's local date
 */
export function parseForecastResponse(forecastPayload, currentPayload = null) {
  const rawList = Array.isArray(forecastPayload?.list) ? forecastPayload.list : [];
  const timezoneOffset =
    forecastPayload?.city?.timezone ?? currentPayload?.timezone ?? 0;

  if (rawList.length === 0) {
    const fallbackTemp = currentPayload?.main?.temp ?? null;
    return {
      timezoneOffset,
      hourly: [],
      daily: [],
      todayRange: {
        min: currentPayload?.main?.temp_min ?? fallbackTemp,
        max: currentPayload?.main?.temp_max ?? fallbackTemp,
      },
    };
  }

  const normalizedEntries = rawList
    .filter((item) => Number.isFinite(item?.dt) && Number.isFinite(item?.main?.temp))
    .map((item) => normalizeForecastEntry(item, timezoneOffset));

  // Upcoming 24 hours: 8 consecutive 3-hour intervals
  const hourly = normalizedEntries.slice(0, 8);

  // Group entries by city-local calendar date
  const groupedByDate = new Map();
  for (const entry of normalizedEntries) {
    const bucket = groupedByDate.get(entry.dateKey);
    if (bucket) {
      bucket.push(entry);
    } else {
      groupedByDate.set(entry.dateKey, [entry]);
    }
  }

  const todayKey = Number.isFinite(currentPayload?.dt)
    ? getCityDateKey(currentPayload.dt, timezoneOffset)
    : normalizedEntries[0].dateKey;

  const aggregatedDays = [];
  for (const [dateKey, entries] of groupedByDate.entries()) {
    const minTemps = entries.map((e) => e.tempMin).filter(Number.isFinite);
    const maxTemps = entries.map((e) => e.tempMax).filter(Number.isFinite);
    const representative = selectRepresentativeEntry(entries);
    const maxPop = Math.max(...entries.map((e) => e.pop ?? 0));

    aggregatedDays.push({
      dateKey,
      weekday: formatWeekday(dateKey, 'long'),
      weekdayShort: formatWeekday(dateKey, 'short'),
      shortDate: formatShortDate(dateKey),
      minTemp: minTemps.length > 0 ? Math.min(...minTemps) : null,
      maxTemp: maxTemps.length > 0 ? Math.max(...maxTemps) : null,
      precipProbability: maxPop,
      precipPercent: Math.round(maxPop * 100),
      conditionId: representative?.conditionId ?? 800,
      conditionMain: representative?.conditionMain ?? 'Clear',
      conditionDescription: representative?.conditionDescription ?? 'clear sky',
      icon: representative?.icon ?? '01d',
      isDay: representative?.isDay ?? true,
      entries,
    });
  }

  // Prefer 5 future calendar days when sufficient data is available;
  // otherwise include the current calendar day so up to 5 days remain visible.
  const futureDays = aggregatedDays.filter((day) => day.dateKey > todayKey);
  const daily =
    futureDays.length >= 5
      ? futureDays.slice(0, 5)
      : aggregatedDays.slice(0, 5);

  const todayEntries = groupedByDate.get(todayKey) || [];
  const todayCandidatesMin = [
    currentPayload?.main?.temp_min,
    currentPayload?.main?.temp,
    ...todayEntries.map((e) => e.tempMin),
  ].filter(Number.isFinite);
  const todayCandidatesMax = [
    currentPayload?.main?.temp_max,
    currentPayload?.main?.temp,
    ...todayEntries.map((e) => e.tempMax),
  ].filter(Number.isFinite);

  return {
    timezoneOffset,
    hourly,
    daily,
    todayRange: {
      min: todayCandidatesMin.length > 0 ? Math.min(...todayCandidatesMin) : null,
      max: todayCandidatesMax.length > 0 ? Math.max(...todayCandidatesMax) : null,
    },
  };
}

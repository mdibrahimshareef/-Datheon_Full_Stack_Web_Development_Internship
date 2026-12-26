import { requestJson, isAbortError } from './apiClient.js';
import { getAirQuality } from './airQualityService.js';
import { getCachedEntry, setCachedEntry } from './cacheService.js';

export async function getCurrentWeather({ lat, lon, signal, forceRefresh = false } = {}) {
  const cacheParams = { resource: 'current', lat, lon };
  if (!forceRefresh) {
    const cached = getCachedEntry(cacheParams);
    if (cached) {
      return {
        data: cached.data,
        fromCache: true,
        cachedAt: cached.timestamp,
      };
    }
  }

  const params = new URLSearchParams({
    resource: 'current',
    lat: String(lat),
    lon: String(lon),
  });
  const data = await requestJson(`/api/weather?${params.toString()}`, { signal });
  setCachedEntry(cacheParams, data);
  return {
    data,
    fromCache: false,
    cachedAt: Date.now(),
  };
}

export async function getForecast({ lat, lon, signal, forceRefresh = false } = {}) {
  const cacheParams = { resource: 'forecast', lat, lon };
  if (!forceRefresh) {
    const cached = getCachedEntry(cacheParams);
    if (cached) {
      return {
        data: cached.data,
        fromCache: true,
        cachedAt: cached.timestamp,
      };
    }
  }

  const params = new URLSearchParams({
    resource: 'forecast',
    lat: String(lat),
    lon: String(lon),
  });
  const data = await requestJson(`/api/weather?${params.toString()}`, { signal });
  setCachedEntry(cacheParams, data);
  return {
    data,
    fromCache: false,
    cachedAt: Date.now(),
  };
}

/**
 * Fetch current weather, 5-day/3-hour forecast, and air quality concurrently.
 * Core weather and forecast errors propagate separately from optional air quality failures.
 */
export async function getCityWeatherBundle({ lat, lon, signal, forceRefresh = false } = {}) {
  const [currentResult, forecastResult, airQualityResult] = await Promise.allSettled([
    getCurrentWeather({ lat, lon, signal, forceRefresh }),
    getForecast({ lat, lon, signal, forceRefresh }),
    getAirQuality({ lat, lon, signal, forceRefresh }),
  ]);

  if (signal?.aborted) {
    throw new DOMException('Request aborted', 'AbortError');
  }

  if (currentResult.status === 'rejected') {
    if (isAbortError(currentResult.reason)) throw currentResult.reason;
    throw currentResult.reason;
  }

  if (forecastResult.status === 'rejected') {
    if (isAbortError(forecastResult.reason)) throw forecastResult.reason;
    throw forecastResult.reason;
  }

  const airQualityError =
    airQualityResult.status === 'rejected'
      ? airQualityResult.reason?.message || 'Air quality data temporarily unavailable.'
      : null;

  return {
    current: currentResult.value.data,
    forecast: forecastResult.value.data,
    airQuality: airQualityResult.status === 'fulfilled' ? airQualityResult.value.parsed : null,
    airQualityUnavailable: airQualityResult.status === 'rejected' || !airQualityResult.value?.parsed,
    airQualityError,
    fromCache: currentResult.value.fromCache && forecastResult.value.fromCache,
    cachedAt: Math.min(currentResult.value.cachedAt, forecastResult.value.cachedAt),
  };
}

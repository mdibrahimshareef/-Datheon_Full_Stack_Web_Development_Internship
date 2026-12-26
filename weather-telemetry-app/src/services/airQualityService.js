import { parseAirQualityResponse } from '../utils/airQualityHelpers.js';
import { requestJson } from './apiClient.js';
import { getCachedEntry, setCachedEntry } from './cacheService.js';

export async function getAirQuality({ lat, lon, signal, forceRefresh = false } = {}) {
  const cacheParams = { resource: 'airQuality', lat, lon };
  if (!forceRefresh) {
    const cached = getCachedEntry(cacheParams);
    if (cached) {
      return {
        raw: cached.data,
        parsed: parseAirQualityResponse(cached.data),
        fromCache: true,
        cachedAt: cached.timestamp,
      };
    }
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
  });
  const payload = await requestJson(`/api/air-quality?${params.toString()}`, { signal });
  const parsed = parseAirQualityResponse(payload);
  if (parsed) {
    setCachedEntry(cacheParams, payload);
  }
  return {
    raw: payload,
    parsed,
    fromCache: false,
    cachedAt: Date.now(),
  };
}

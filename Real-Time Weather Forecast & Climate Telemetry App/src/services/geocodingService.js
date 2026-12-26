import { WeatherApiError, requestJson } from './apiClient.js';

export async function searchCities(query, { signal, limit = 5 } = {}) {
  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (trimmed.length < 2) {
    return [];
  }

  const params = new URLSearchParams({
    q: trimmed,
    limit: String(limit),
  });
  const payload = await requestJson(`/api/geocode?${params.toString()}`, { signal });
  return Array.isArray(payload?.results) ? payload.results : [];
}

export async function resolveCity(query, { signal } = {}) {
  const results = await searchCities(query, { signal, limit: 5 });
  if (results.length === 0) {
    throw new WeatherApiError({
      code: 'EMPTY_GEOCODE',
      status: 404,
      message: 'No matching location found.',
      recoveryHint: `No geographic coordinates matched "${query}". Try a major city name or include a country code (e.g., "Paris, FR").`,
      retryable: false,
    });
  }
  return results[0];
}

export async function reverseGeocode({ lat, lon, signal } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    limit: '1',
  });
  try {
    const payload = await requestJson(`/api/geocode?${params.toString()}`, { signal });
    const match = Array.isArray(payload?.results) ? payload.results[0] : null;
    return match || null;
  } catch (err) {
    if (signal?.aborted || err?.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

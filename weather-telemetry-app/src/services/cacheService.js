const CACHE_PREFIX = 'wt_cache:v1';
export const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function roundCoordinate(coord) {
  return Number(coord).toFixed(2);
}

export function buildCacheKey({ provider = 'owm', resource, lat, lon }) {
  return `${CACHE_PREFIX}:${provider}:${resource}:${roundCoordinate(lat)},${roundCoordinate(lon)}`;
}

function getStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function getCachedEntry(
  params,
  { allowExpired = false, ttlMs = DEFAULT_CACHE_TTL_MS, now = Date.now() } = {},
) {
  const storage = getStorage();
  if (!storage || !Number.isFinite(params?.lat) || !Number.isFinite(params?.lon)) {
    return null;
  }

  const key = buildCacheKey(params);
  let raw;
  try {
    raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Number.isFinite(parsed.timestamp) ||
      !parsed.data ||
      parsed.data.error
    ) {
      storage.removeItem(key);
      return null;
    }

    const ageMs = now - parsed.timestamp;
    const expired = ageMs > ttlMs || ageMs < 0;
    if (expired && !allowExpired) {
      return null;
    }

    return {
      data: parsed.data,
      timestamp: parsed.timestamp,
      expired,
    };
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage removal errors
    }
    return null;
  }
}

export function setCachedEntry(params, data, { now = Date.now() } = {}) {
  const storage = getStorage();
  if (
    !storage ||
    !data ||
    typeof data !== 'object' ||
    data.error ||
    !Number.isFinite(params?.lat) ||
    !Number.isFinite(params?.lon)
  ) {
    return false;
  }

  const key = buildCacheKey(params);
  const entry = {
    timestamp: now,
    provider: params.provider || 'owm',
    resource: params.resource,
    lat: Number(roundCoordinate(params.lat)),
    lon: Number(roundCoordinate(params.lon)),
    data,
  };

  try {
    storage.setItem(key, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

export function invalidateCacheEntry(params) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(buildCacheKey(params));
  } catch {
    // Ignore storage removal errors
  }
}

export function clearWeatherCache() {
  const storage = getStorage();
  if (!storage) return;
  try {
    const keysToDelete = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(`${CACHE_PREFIX}:`)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      storage.removeItem(k);
    }
  } catch {
    // Ignore storage iteration errors
  }
}

export function getOfflineFallbackBundle({ lat, lon }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const current = getCachedEntry(
    { resource: 'current', lat, lon },
    { allowExpired: true },
  );
  if (!current) return null;

  const forecast = getCachedEntry(
    { resource: 'forecast', lat, lon },
    { allowExpired: true },
  );
  const airQuality = getCachedEntry(
    { resource: 'airQuality', lat, lon },
    { allowExpired: true },
  );

  return {
    current: current.data,
    forecast: forecast?.data || null,
    airQuality: airQuality?.data || null,
    cachedAt: current.timestamp,
  };
}

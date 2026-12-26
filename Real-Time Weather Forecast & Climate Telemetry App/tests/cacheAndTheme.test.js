import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CACHE_TTL_MS,
  buildCacheKey,
  clearWeatherCache,
  getCachedEntry,
  getOfflineFallbackBundle,
  setCachedEntry,
} from '../src/services/cacheService.js';
import { resolveWeatherTheme } from '../src/utils/weatherTheme.js';

describe('cacheService and weatherTheme', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('caches by rounded coordinates, enforces 10-minute TTL, and ignores error payloads', () => {
    const params = { resource: 'current', lat: 17.385044, lon: 78.486671 };
    const t0 = 1_700_000_000_000;

    expect(buildCacheKey(params)).toBe('wt_cache:v1:owm:current:17.39,78.49');
    expect(setCachedEntry(params, { error: { code: 'FAIL' } }, { now: t0 })).toBe(false);
    expect(setCachedEntry(params, { main: { temp: 28 } }, { now: t0 })).toBe(true);

    // Valid within 10-minute window
    const fresh = getCachedEntry(params, { now: t0 + DEFAULT_CACHE_TTL_MS - 1000 });
    expect(fresh).not.toBeNull();
    expect(fresh.data.main.temp).toBe(28);
    expect(fresh.expired).toBe(false);

    // Expired after 10-minute window
    const expired = getCachedEntry(params, { now: t0 + DEFAULT_CACHE_TTL_MS + 1000 });
    expect(expired).toBeNull();

    // Offline recovery allows expired entries
    const offline = getOfflineFallbackBundle({ lat: params.lat, lon: params.lon });
    expect(offline?.current?.main?.temp).toBe(28);

    clearWeatherCache();
    expect(getOfflineFallbackBundle({ lat: params.lat, lon: params.lon })).toBeNull();
  });

  it('recovers gracefully from malformed localStorage JSON', () => {
    const key = buildCacheKey({ resource: 'forecast', lat: 51.51, lon: -0.13 });
    window.localStorage.setItem(key, '{bad-json');
    expect(getCachedEntry({ resource: 'forecast', lat: 51.51, lon: -0.13 })).toBeNull();
    expect(window.localStorage.getItem(key)).toBeNull();
  });

  it('maps OpenWeather condition IDs and provider day/night timestamps to atmospheric themes', () => {
    const clearDay = resolveWeatherTheme({
      dt: 1700025000,
      sys: { sunrise: 1700000000, sunset: 1700040000 },
      weather: [{ id: 800, icon: '01d', main: 'Clear' }],
    });
    expect(clearDay.id).toBe('clear-day');
    expect(clearDay.isDay).toBe(true);

    const clearNight = resolveWeatherTheme({
      dt: 1700050000,
      sys: { sunrise: 1700000000, sunset: 1700040000 },
      weather: [{ id: 800, icon: '01d', main: 'Clear' }], // Deliberately contrasting icon vs timestamps
    });
    expect(clearNight.id).toBe('clear-night');
    expect(clearNight.isDay).toBe(false);

    expect(
      resolveWeatherTheme({
        dt: 1700025000,
        sys: { sunrise: 1700000000, sunset: 1700040000 },
        weather: [{ id: 211, icon: '11d', main: 'Thunderstorm' }],
      }).id,
    ).toBe('thunderstorm');

    expect(
      resolveWeatherTheme({
        dt: 1700025000,
        sys: { sunrise: 1700000000, sunset: 1700040000 },
        weather: [{ id: 501, icon: '10d', main: 'Rain' }],
      }).id,
    ).toBe('rain');

    expect(
      resolveWeatherTheme({
        dt: 1700025000,
        sys: { sunrise: 1700000000, sunset: 1700040000 },
        weather: [{ id: 601, icon: '13d', main: 'Snow' }],
      }).id,
    ).toBe('snow');

    expect(
      resolveWeatherTheme({
        dt: 1700025000,
        sys: { sunrise: 1700000000, sunset: 1700040000 },
        weather: [{ id: 741, icon: '50d', main: 'Fog' }],
      }).id,
    ).toBe('mist');
  });
});

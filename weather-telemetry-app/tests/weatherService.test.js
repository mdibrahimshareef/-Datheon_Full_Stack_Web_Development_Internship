import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import geocodeHandler from '../api/geocode.js';
import weatherHandler from '../api/weather.js';
import airQualityHandler from '../api/air-quality.js';
import { resolveCity } from '../src/services/geocodingService.js';
import { getCityWeatherBundle } from '../src/services/weatherService.js';

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end(str) {
      this.body = str ? JSON.parse(str) : null;
    },
  };
}

describe('API integration, error taxonomy, and serverless proxy handlers', () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENWEATHER_API_KEY;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.OPENWEATHER_API_KEY;
    } else {
      process.env.OPENWEATHER_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it('executes current, forecast, and air-quality concurrently and isolates air-quality failures', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      if (url.includes('resource=current')) {
        return new Response(
          JSON.stringify({
            dt: 1700025000,
            timezone: 19800,
            name: 'Hyderabad',
            sys: { country: 'IN', sunrise: 1700000000, sunset: 1700040000 },
            main: { temp: 29, feels_like: 30, humidity: 50, pressure: 1012 },
            wind: { speed: 3.5, deg: 90 },
            clouds: { all: 10 },
            visibility: 10000,
            weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
          }),
          { status: 200 },
        );
      }
      if (url.includes('resource=forecast')) {
        return new Response(
          JSON.stringify({
            city: { timezone: 19800 },
            list: [],
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/air-quality')) {
        return new Response(
          JSON.stringify({ error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Unavailable' } }),
          { status: 503 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const bundle = await getCityWeatherBundle({ lat: 17.39, lon: 78.49 });
    expect(bundle.current.name).toBe('Hyderabad');
    expect(bundle.airQuality).toBeNull();
    expect(bundle.airQualityUnavailable).toBe(true);
  });

  it('maps empty geocoding, 401, 429, and request cancellation cleanly', async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 }));
    await expect(resolveCity('NowhereCity999')).rejects.toMatchObject({
      code: 'EMPTY_GEOCODE',
    });

    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ error: { message: 'Bad key' } }), { status: 401 }),
    );
    await expect(getCityWeatherBundle({ lat: 17.39, lon: 78.49 })).rejects.toMatchObject({
      code: 'INVALID_API_KEY',
    });

    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ error: { message: 'Limit' } }), { status: 429 }),
    );
    await expect(getCityWeatherBundle({ lat: 17.39, lon: 78.49 })).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    });

    const controller = new AbortController();
    globalThis.fetch = vi.fn((_url, opts) => {
      return new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const pending = getCityWeatherBundle({
      lat: 51.51,
      lon: -0.13,
      signal: controller.signal,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('validates coordinates, missing API key, and method restrictions on serverless proxy handlers', async () => {
    delete process.env.OPENWEATHER_API_KEY;

    const badMethodRes = createMockRes();
    await weatherHandler({ method: 'POST', url: '/api/weather' }, badMethodRes);
    expect(badMethodRes.statusCode).toBe(405);

    const badCoordsRes = createMockRes();
    await weatherHandler(
      { method: 'GET', url: '/api/weather?lat=999&lon=78.4' },
      badCoordsRes,
    );
    expect(badCoordsRes.statusCode).toBe(400);
    expect(badCoordsRes.body.error.code).toBe('INVALID_COORDINATES');

    const missingKeyRes = createMockRes();
    await geocodeHandler({ method: 'GET', url: '/api/geocode?q=Hyderabad' }, missingKeyRes);
    expect(missingKeyRes.statusCode).toBe(401);
    expect(JSON.stringify(missingKeyRes.body)).not.toContain('appid');

    const aqiInvalidRes = createMockRes();
    await airQualityHandler({ method: 'GET', url: '/api/air-quality?lat=abc&lon=10' }, aqiInvalidRes);
    expect(aqiInvalidRes.statusCode).toBe(400);
  });
});

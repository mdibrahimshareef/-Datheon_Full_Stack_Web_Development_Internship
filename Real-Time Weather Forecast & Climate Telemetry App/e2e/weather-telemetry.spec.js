import { expect, test } from '@playwright/test';

const BASE_UTC = Math.floor(Date.parse('2026-12-26T09:00:00Z') / 1000);

function buildForecastList(baseTemp) {
  const list = [];
  for (let i = 1; i <= 40; i += 1) {
    list.push({
      dt: BASE_UTC + i * 3 * 3600,
      main: {
        temp: baseTemp + (i % 5) - 2,
        feels_like: baseTemp + (i % 5) - 1,
        temp_min: baseTemp - 3,
        temp_max: baseTemp + 3,
        humidity: 55,
        pressure: 1014,
      },
      wind: { speed: 4.5, deg: 145, gust: 7.4 },
      clouds: { all: 20 },
      pop: i % 4 === 0 ? 0.55 : 0.1,
      weather: [
        {
          id: i % 5 === 0 ? 500 : 800,
          main: i % 5 === 0 ? 'Rain' : 'Clear',
          description: i % 5 === 0 ? 'light rain' : 'clear sky',
          icon: i % 5 === 0 ? '10d' : '01d',
        },
      ],
    });
  }
  return list;
}

const CITIES = {
  hyderabad: {
    geo: {
      name: 'Hyderabad',
      state: 'Telangana',
      country: 'IN',
      countryCode: 'IN',
      lat: 17.385,
      lon: 78.4867,
      label: 'Hyderabad, Telangana, IN',
    },
    current: {
      dt: BASE_UTC,
      timezone: 19800,
      name: 'Hyderabad',
      coord: { lat: 17.385, lon: 78.4867 },
      sys: { country: 'IN', sunrise: BASE_UTC - 25200, sunset: BASE_UTC + 14400 },
      main: { temp: 28, feels_like: 29, temp_min: 22, temp_max: 31, humidity: 48, pressure: 1015 },
      wind: { speed: 3.5, deg: 110, gust: 6.2 },
      clouds: { all: 12 },
      visibility: 10000,
      weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
    },
    forecast: { city: { timezone: 19800 }, list: buildForecastList(28) },
    aqi: { list: [{ dt: BASE_UTC, main: { aqi: 2 }, components: { pm2_5: 12.4, pm10: 25.1, no2: 14.3, o3: 48.0 } }] },
  },
  london: {
    geo: {
      name: 'London',
      state: 'England',
      country: 'GB',
      countryCode: 'GB',
      lat: 51.5074,
      lon: -0.1278,
      label: 'London, England, GB',
    },
    current: {
      dt: BASE_UTC,
      timezone: 0,
      name: 'London',
      coord: { lat: 51.5074, lon: -0.1278 },
      sys: { country: 'GB', sunrise: BASE_UTC - 3600, sunset: BASE_UTC + 25200 },
      main: { temp: 10, feels_like: 8, temp_min: 6, temp_max: 12, humidity: 82, pressure: 1006 },
      wind: { speed: 6.2, deg: 240, gust: 10.4 },
      clouds: { all: 85 },
      visibility: 7500,
      weather: [{ id: 500, main: 'Rain', description: 'light rain', icon: '10d' }],
    },
    forecast: { city: { timezone: 0 }, list: buildForecastList(10) },
    aqi: { list: [{ dt: BASE_UTC, main: { aqi: 1 }, components: { pm2_5: 6.1, pm10: 11.4, no2: 19.8, o3: 39.5 } }] },
  },
  tokyo: {
    geo: {
      name: 'Tokyo',
      state: 'Tokyo',
      country: 'JP',
      countryCode: 'JP',
      lat: 35.6762,
      lon: 139.6503,
      label: 'Tokyo, Tokyo, JP',
    },
    current: {
      dt: BASE_UTC,
      timezone: 32400,
      name: 'Tokyo',
      coord: { lat: 35.6762, lon: 139.6503 },
      sys: { country: 'JP', sunrise: BASE_UTC - 36000, sunset: BASE_UTC - 1200 },
      main: { temp: 14, feels_like: 13, temp_min: 9, temp_max: 16, humidity: 58, pressure: 1019 },
      wind: { speed: 4.1, deg: 45 },
      clouds: { all: 30 },
      visibility: 10000,
      weather: [{ id: 801, main: 'Clouds', description: 'few clouds', icon: '02n' }],
    },
    forecast: { city: { timezone: 32400 }, list: buildForecastList(14) },
    aqi: { list: [{ dt: BASE_UTC, main: { aqi: 2 }, components: { pm2_5: 10.1, pm10: 18.2, no2: 22.0, o3: 44.2 } }] },
  },
};

async function installWeatherRoutes(page, options = {}) {
  const counts = { weatherRequests: 0 };

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;

    if (pathname === '/api/geocode') {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      const lat = url.searchParams.get('lat');

      if (lat !== null) {
        if (options.reverseGeocodeEmpty) {
          await route.fulfill({ json: { results: [] } });
          return;
        }
        await route.fulfill({ json: { results: [CITIES.tokyo.geo] } });
        return;
      }

      if (q.includes('invalid')) {
        await route.fulfill({ json: { results: [] } });
        return;
      }
      if (q.includes('london')) {
        await route.fulfill({
          json: {
            results: [
              CITIES.london.geo,
              {
                name: 'London',
                state: 'Ontario',
                country: 'CA',
                countryCode: 'CA',
                lat: 42.9849,
                lon: -81.2453,
                label: 'London, Ontario, CA',
              },
            ],
          },
        });
        return;
      }
      if (q.includes('tokyo')) {
        await route.fulfill({ json: { results: [CITIES.tokyo.geo] } });
        return;
      }
      await route.fulfill({ json: { results: [CITIES.hyderabad.geo] } });
      return;
    }

    const latNum = Number(url.searchParams.get('lat') || 17.385);
    let cityKey = 'hyderabad';
    if (Math.abs(latNum - 51.5074) < 0.5) cityKey = 'london';
    else if (Math.abs(latNum - 35.6762) < 0.5) cityKey = 'tokyo';
    const cityData = CITIES[cityKey];

    if (pathname === '/api/weather') {
      counts.weatherRequests += 1;
      if (options.failNextWeather && counts.weatherRequests <= options.failNextWeather) {
        await route.fulfill({
          status: 503,
          json: { error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Weather service temporarily unavailable.' } },
        });
        return;
      }
      const resource = url.searchParams.get('resource');
      await route.fulfill({
        json: resource === 'forecast' ? cityData.forecast : cityData.current,
      });
      return;
    }

    if (pathname === '/api/air-quality') {
      if (options.failAqi) {
        await route.fulfill({
          status: 503,
          json: { error: { code: 'UPSTREAM_UNAVAILABLE', message: 'AQI unavailable' } },
        });
        return;
      }
      await route.fulfill({ json: cityData.aqi });
      return;
    }

    await route.fulfill({ status: 404, json: { error: { message: 'Not found' } } });
  });

  return counts;
}

test.describe('Weather Telemetry Dashboard E2E', () => {
  test('core workflow: default city, autocomplete search, units, 5-day expansion, pins, recent searches, and theme toggle', async ({
    page,
  }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const counts = await installWeatherRoutes(page);
    await page.goto('/');

    // 1 & 2: Opens and loads default city Hyderabad
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
    await expect(page.locator('.hero-temp-readout')).toHaveText('28°C');
    await expect(page.locator('.bento-grid .telemetry-card')).toHaveCount(6);
    await expect(page.locator('.five-day-card-btn')).toHaveCount(5);

    // 3 & 4: Search autocomplete distinguishes London GB vs London CA
    const searchInput = page.getByRole('combobox', { name: /search city/i });
    await searchInput.fill('London');
    await expect(page.getByRole('option', { name: /London.*England, GB/i })).toBeVisible();
    await expect(page.getByRole('option', { name: /London.*Ontario, CA/i })).toBeVisible();

    // 5: Selecting London updates weather
    await page.getByRole('option', { name: /London.*England, GB/i }).click();
    await expect(page.getByRole('heading', { name: 'London' })).toBeVisible();
    await expect(page.locator('.hero-temp-readout')).toHaveText('10°C');

    // 7: Unit switching converts values without extra API calls
    const beforeUnitCalls = counts.weatherRequests;
    await page.getByRole('button', { name: '°F' }).click();
    await expect(page.locator('.hero-temp-readout')).toHaveText('50°F');
    expect(counts.weatherRequests).toBe(beforeUnitCalls);
    await page.getByRole('button', { name: '°C' }).click();
    await expect(page.locator('.hero-temp-readout')).toHaveText('10°C');

    // 8 & 9: Five-day forecast expansion toggles 3-hour details
    const dayButtons = page.locator('.five-day-card-btn');
    await dayButtons.nth(2).click();
    await expect(dayButtons.nth(2)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.forecast-details-panel')).toBeVisible();

    // 10 & 11: Pin London, search Tokyo too, and verify pinned cities + recent searches persist across reload
    await page.getByRole('button', { name: /Pin city/i }).click();
    await expect(page.locator('.pinned-list .city-card')).toHaveCount(1);

    await searchInput.fill('Tokyo');
    await expect(page.getByRole('option', { name: /Tokyo/i })).toBeVisible();
    await page.getByRole('option', { name: /Tokyo/i }).click();
    await expect(page.getByRole('heading', { name: 'Tokyo' })).toBeVisible();
    await expect(page.locator('.recent-list .recent-item-btn')).toHaveCount(2);

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
    await expect(page.locator('.pinned-list .city-card')).toContainText('London');
    await expect(page.locator('.recent-list .recent-item-btn')).toHaveCount(2);

    // Quick-switch via pinned city
    await page.locator('.pinned-list .city-card-select').first().click();
    await expect(page.getByRole('heading', { name: 'London' })).toBeVisible();

    // Clear recent searches
    await page.getByRole('button', { name: /Clear recent search history/i }).click();
    await expect(page.locator('.recent-list')).toHaveCount(0);

    // 6: Invalid city search shows clean error state
    await searchInput.fill('InvalidCity999');
    await searchInput.press('Enter');
    await expect(page.getByRole('alert')).toContainText('No matching location found.');

    // Theme switcher updates <meta name="color-scheme">
    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');

    // 14 & 15: No console/page errors or broken images/icons
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    const brokenAssets = await page.evaluate(() => {
      const brokenImgs = [...document.querySelectorAll('img')].filter(
        (img) => !img.complete || img.naturalWidth === 0,
      );
      const emptySvgs = [...document.querySelectorAll('svg')].filter((svg) => {
        const rect = svg.getBoundingClientRect();
        return rect.width === 0 || rect.height === 0;
      });
      return { brokenImgs: brokenImgs.length, emptySvgs: emptySvgs.length };
    });
    expect(brokenAssets).toEqual({ brokenImgs: 0, emptySvgs: 0 });
  });

  test('geolocation permission granted and denied handling', async ({ context, page }) => {
    await installWeatherRoutes(page, { reverseGeocodeEmpty: true });

    // Granted geolocation -> falls back gracefully to "Your Location" when reverse geocoding returns empty
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 35.6762, longitude: 139.6503 });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
    await page.getByRole('button', { name: 'Use my current location' }).click();
    await expect(page.getByRole('heading', { name: 'Your Location' })).toBeVisible();

    // Denied geolocation -> retains current city and shows helpful message
    await context.clearPermissions();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition(_success, error) {
            error({ code: 1, PERMISSION_DENIED: 1, message: 'User denied Geolocation' });
          },
        },
      });
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
    await page.getByRole('button', { name: 'Use my current location' }).click();
    await expect(page.locator('.header-notice')).toContainText(/Location permission denied/i);
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
  });

  test('handles independent AQI outage and recovers from full API failures via Retry', async ({
    page,
  }) => {
    await installWeatherRoutes(page, { failAqi: true, failNextWeather: 1 });
    await page.goto('/');

    // Initial weather fetch fails once -> shows ErrorState with Retry button
    await expect(page.getByRole('alert')).toContainText('Weather service temporarily unavailable.');
    await page.getByRole('button', { name: 'Retry' }).click();

    // Retrying recovers weather & forecast while AQI independently displays unavailable notice
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();
    await expect(page.getByText('Air quality data temporarily unavailable.')).toBeVisible();
  });

  test('responsive layouts across 360px, 390px, 430px, 768px, 1024px, and 1440px have zero horizontal overflow', async ({
    page,
  }) => {
    await installWeatherRoutes(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Hyderabad' })).toBeVisible();

    const widths = [360, 390, 430, 768, 1024, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `Horizontal overflow at ${width}px`).toBeLessThanOrEqual(
        overflow.clientWidth,
      );
    }
  });
});

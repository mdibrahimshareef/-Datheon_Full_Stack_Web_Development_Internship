import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App.jsx';

function buildMockForecast(baseTemp, timezone = 19800) {
  const baseUtc = Math.floor(Date.parse('2026-12-26T09:00:00Z') / 1000);
  const list = [];
  for (let i = 1; i <= 40; i += 1) {
    const dt = baseUtc + i * 3 * 3600;
    list.push({
      dt,
      main: {
        temp: baseTemp + (i % 5) - 2,
        feels_like: baseTemp + (i % 5) - 1,
        temp_min: baseTemp - 3,
        temp_max: baseTemp + 3,
        humidity: 54,
        pressure: 1014,
      },
      wind: { speed: 4.5, deg: 135, gust: 7.2 },
      clouds: { all: 22 },
      pop: i % 3 === 0 ? 0.45 : 0.1,
      weather: [
        {
          id: i % 4 === 0 ? 500 : 800,
          main: i % 4 === 0 ? 'Rain' : 'Clear',
          description: i % 4 === 0 ? 'light rain' : 'clear sky',
          icon: i % 4 === 0 ? '10d' : '01d',
        },
      ],
    });
  }
  return { city: { timezone }, list };
}

function createApiMock({ failAqi = false, failCityOnce = false } = {}) {
  let cityFailureCount = 0;

  return vi.fn(async (url) => {
    if (url.includes('/api/geocode?q=UnknownCityXYZ')) {
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    }
    if (url.includes('/api/geocode?q=London')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              name: 'London',
              state: 'England',
              country: 'GB',
              countryCode: 'GB',
              lat: 51.5074,
              lon: -0.1278,
              label: 'London, England, GB',
            },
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
        }),
        { status: 200 },
      );
    }
    if (url.includes('/api/geocode?q=Hyderabad')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              name: 'Hyderabad',
              state: 'Telangana',
              country: 'IN',
              countryCode: 'IN',
              lat: 17.385,
              lon: 78.4867,
              label: 'Hyderabad, Telangana, IN',
            },
          ],
        }),
        { status: 200 },
      );
    }

    const isLondon = url.includes('lat=51.5');
    if (isLondon && failCityOnce && cityFailureCount === 0) {
      cityFailureCount += 1;
      return new Response(
        JSON.stringify({ error: { code: 'UPSTREAM_UNAVAILABLE', message: 'Temporary error' } }),
        { status: 503 },
      );
    }

    if (url.includes('resource=current')) {
      return new Response(
        JSON.stringify({
          dt: Math.floor(Date.parse('2026-12-26T09:00:00Z') / 1000),
          timezone: isLondon ? 0 : 19800,
          name: isLondon ? 'London' : 'Hyderabad',
          coord: isLondon ? { lat: 51.5074, lon: -0.1278 } : { lat: 17.385, lon: 78.4867 },
          sys: {
            country: isLondon ? 'GB' : 'IN',
            sunrise: Math.floor(Date.parse('2026-12-26T01:00:00Z') / 1000),
            sunset: Math.floor(Date.parse('2026-12-26T12:15:00Z') / 1000),
          },
          main: {
            temp: isLondon ? 10 : 28,
            feels_like: isLondon ? 8 : 29,
            temp_min: isLondon ? 7 : 22,
            temp_max: isLondon ? 12 : 31,
            humidity: isLondon ? 78 : 50,
            pressure: isLondon ? 1008 : 1015,
          },
          wind: { speed: isLondon ? 6.0 : 3.5, deg: 210, gust: 9.0 },
          clouds: { all: isLondon ? 65 : 15 },
          visibility: isLondon ? 7000 : 10000,
          weather: [
            isLondon
              ? { id: 500, main: 'Rain', description: 'light rain', icon: '10d' }
              : { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' },
          ],
        }),
        { status: 200 },
      );
    }

    if (url.includes('resource=forecast')) {
      return new Response(
        JSON.stringify(buildMockForecast(isLondon ? 10 : 28, isLondon ? 0 : 19800)),
        { status: 200 },
      );
    }

    if (url.includes('/api/air-quality')) {
      if (failAqi) {
        return new Response(
          JSON.stringify({ error: { code: 'UPSTREAM_UNAVAILABLE', message: 'AQI down' } }),
          { status: 503 },
        );
      }
      return new Response(
        JSON.stringify({
          list: [
            {
              dt: 1700025000,
              main: { aqi: 2 },
              components: { pm2_5: 14.2, pm10: 26.8, no2: 18.4, o3: 42.1 },
            },
          ],
        }),
        { status: 200 },
      );
    }

    return new Response('{}', { status: 404 });
  });
}

describe('Weather Telemetry Dashboard Integration', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('loads default city, renders telemetry/forecasts/AQI/sun cycle, switches units without refetching, and expands 5-day details', async () => {
    const fetchMock = createApiMock();
    globalThis.fetch = fetchMock;
    const user = userEvent.setup();

    const { container } = render(<App />);

    expect(await screen.findByRole('heading', { name: 'Hyderabad' })).toBeInTheDocument();
    expect(container.querySelector('.hero-temp-readout')).toHaveTextContent('28°C');
    expect(screen.getByText('Dew Point')).toBeInTheDocument();
    expect(screen.getByText('Calculated')).toBeInTheDocument();
    expect(screen.getByText('Fair')).toBeInTheDocument();

    // Expandable 5-day forecast renders 5 day buttons
    const forecastButtons = screen
      .getAllByRole('button')
      .filter((el) => el.className.includes('five-day-card-btn'));
    expect(forecastButtons).toHaveLength(5);

    // Click second day to inspect 3-hour details
    await user.click(forecastButtons[1]);
    expect(forecastButtons[1]).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/3-Hour Breakdown/i)).toBeInTheDocument();

    // Switch units to Imperial without making any API request
    const callsBeforeUnitSwitch = fetchMock.mock.calls.length;
    await user.click(screen.getByRole('button', { name: '°F' }));
    expect(container.querySelector('.hero-temp-readout')).toHaveTextContent('82°F');
    expect(fetchMock.mock.calls.length).toBe(callsBeforeUnitSwitch);
  });

  it('supports debounced search suggestions, invalid city handling, and independent AQI failure with retry', async () => {
    globalThis.fetch = createApiMock({ failAqi: true, failCityOnce: true });
    const user = userEvent.setup();

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Hyderabad' })).toBeInTheDocument();
    expect(screen.getByText('Air quality data temporarily unavailable.')).toBeInTheDocument();

    // Search for London and pick London, England, GB from suggestions
    const searchInput = screen.getByRole('combobox', { name: /search city/i });
    await user.type(searchInput, 'London');

    const londonOption = await screen.findByRole('option', { name: /London.*England, GB/i });
    await user.click(londonOption);

    // First London attempt fails once -> shows ErrorState with Retry button while keeping Hyderabad rendered
    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
    await user.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'London' })).toBeInTheDocument();
    });

    // Search invalid city
    await user.clear(searchInput);
    await user.type(searchInput, 'UnknownCityXYZ');
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(/No matching location found/i);
  });

  it('displays API error message inside search suggestions dropdown when geocoding fails with 401', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ error: { code: 'INVALID_API_KEY', message: 'Invalid key' } }), {
        status: 401,
      }),
    );
    const user = userEvent.setup();

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid or inactive API key/i);
    const searchInput = screen.getByRole('combobox', { name: /search city/i });
    await user.type(searchInput, 'London');

    expect(
      await screen.findByText('Invalid or inactive API key.', { selector: '.suggestions-status' }),
    ).toBeInTheDocument();
  });
});

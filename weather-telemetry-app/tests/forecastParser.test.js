import { describe, expect, it } from 'vitest';
import {
  calculateDaylightDuration,
  formatUtcOffset,
  getCityDateKey,
} from '../src/utils/dateHelpers.js';
import { parseForecastResponse } from '../src/utils/forecastParser.js';

function makeSlot(isoUtc, temp, condition = { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }, pop = 0.1) {
  return {
    dt: Math.floor(Date.parse(isoUtc) / 1000),
    main: {
      temp,
      feels_like: temp + 1,
      temp_min: temp - 1,
      temp_max: temp + 1,
      humidity: 52,
      pressure: 1014,
    },
    wind: { speed: 4.2, deg: 120, gust: 6.5 },
    clouds: { all: 15 },
    pop,
    weather: [condition],
  };
}

describe('forecastParser and dateHelpers', () => {
  it('groups 3-hour entries by city-local date across non-UTC offsets', () => {
    // 2026-12-26T20:00:00Z is 2026-12-27T01:30:00 in UTC+5:30 (Hyderabad)
    const utcSeconds = Math.floor(Date.parse('2026-12-26T20:00:00Z') / 1000);
    expect(getCityDateKey(utcSeconds, 19800)).toBe('2026-12-27');
    expect(getCityDateKey(utcSeconds, -28800)).toBe('2026-12-26');
    expect(formatUtcOffset(19800)).toBe('UTC+5:30');
    expect(formatUtcOffset(-18000)).toBe('UTC-5');
  });

  it('aggregates daily min/max, max precip probability, and daytime representative condition for 5 future days', () => {
    const timezone = 19800; // +05:30
    const currentPayload = {
      dt: Math.floor(Date.parse('2026-12-26T09:00:00Z') / 1000),
      timezone,
      main: { temp: 28, temp_min: 25, temp_max: 30 },
    };

    const list = [
      // Today (Dec 26 local)
      makeSlot('2026-12-26T12:00:00Z', 27),
      makeSlot('2026-12-26T15:00:00Z', 24),
      // Day 1: Dec 27 (night + midday + evening)
      makeSlot('2026-12-27T00:00:00Z', 18, { id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' }, 0.05),
      makeSlot('2026-12-27T09:00:00Z', 29, { id: 500, main: 'Rain', description: 'light rain', icon: '10d' }, 0.65), // 14:30 local -> representative
      makeSlot('2026-12-27T15:00:00Z', 22, { id: 800, main: 'Clear', description: 'clear sky', icon: '01n' }, 0.1),
      // Day 2: Dec 28
      makeSlot('2026-12-28T06:00:00Z', 26, { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }, 0.0),
      makeSlot('2026-12-28T09:00:00Z', 31, { id: 800, main: 'Clear', description: 'sunny', icon: '01d' }, 0.1),
      // Day 3: Dec 29
      makeSlot('2026-12-29T09:00:00Z', 27, { id: 802, main: 'Clouds', description: 'scattered clouds', icon: '03d' }, 0.2),
      // Day 4: Dec 30
      makeSlot('2026-12-30T09:00:00Z', 25, { id: 501, main: 'Rain', description: 'moderate rain', icon: '10d' }, 0.8),
      // Day 5: Dec 31
      makeSlot('2026-12-31T09:00:00Z', 24, { id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }, 0.05),
    ];

    const parsed = parseForecastResponse({ city: { timezone }, list }, currentPayload);

    expect(parsed.hourly).toHaveLength(8);
    expect(parsed.daily).toHaveLength(5);
    expect(parsed.daily.map((d) => d.dateKey)).toEqual([
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
    ]);

    const dec27 = parsed.daily[0];
    expect(dec27.minTemp).toBe(17); // 18 - 1
    expect(dec27.maxTemp).toBe(30); // 29 + 1
    expect(dec27.conditionMain).toBe('Rain'); // Picked 14:30 local slot
    expect(dec27.precipPercent).toBe(65);
    expect(dec27.entries).toHaveLength(3);
  });

  it('handles incomplete forecast payloads and calculates daylight duration safely', () => {
    const emptyParsed = parseForecastResponse({ list: [] }, { main: { temp: 20 } });
    expect(emptyParsed.hourly).toEqual([]);
    expect(emptyParsed.daily).toEqual([]);
    expect(emptyParsed.todayRange).toEqual({ min: 20, max: 20 });

    const duration = calculateDaylightDuration(1700000000, 1700040320);
    expect(duration.formatted).toBe('11h 12m');
    expect(calculateDaylightDuration(1700040000, 1700000000)).toBeNull();
  });
});

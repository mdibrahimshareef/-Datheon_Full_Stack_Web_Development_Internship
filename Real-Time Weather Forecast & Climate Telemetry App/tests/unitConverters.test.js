import { describe, expect, it } from 'vitest';
import {
  calculateDewPointCelsius,
  celsiusToFahrenheit,
  convertPressure,
  convertVisibility,
  convertWindSpeed,
  formatTemperature,
  hpaToInHg,
  kmToMiles,
  msToKmh,
  msToMph,
} from '../src/utils/unitConverters.js';

describe('unitConverters', () => {
  it('converts Celsius to Fahrenheit accurately', () => {
    expect(celsiusToFahrenheit(0)).toBe(32);
    expect(celsiusToFahrenheit(100)).toBe(212);
    expect(celsiusToFahrenheit(25)).toBe(77);
    expect(formatTemperature(25, 'metric')).toBe('25°C');
    expect(formatTemperature(25, 'imperial')).toBe('77°F');
    expect(formatTemperature(null, 'metric')).toBe('--');
  });

  it('converts wind speeds from m/s to km/h and mph', () => {
    expect(msToKmh(10)).toBeCloseTo(36, 5);
    expect(msToMph(10)).toBeCloseTo(22.369, 2);
    expect(convertWindSpeed(5, 'metric')).toBe(18);
    expect(convertWindSpeed(5, 'imperial')).toBe(11);
  });

  it('converts atmospheric pressure from hPa to inHg', () => {
    expect(hpaToInHg(1013.25)).toBeCloseTo(29.92, 2);
    expect(convertPressure(1013, 'metric')).toBe(1013);
    expect(convertPressure(1013.25, 'imperial')).toBe(29.92);
  });

  it('converts visibility between meters, km, and miles', () => {
    expect(kmToMiles(10)).toBeCloseTo(6.2137, 3);
    expect(convertVisibility(10000, 'metric')).toBe(10);
    expect(convertVisibility(10000, 'imperial')).toBe(6.2);
    expect(convertVisibility(null, 'metric')).toBeNull();
  });

  it('calculates dew point using Magnus-Tetens approximation and guards invalid humidity', () => {
    expect(calculateDewPointCelsius(25, 100)).toBe(25);
    const dew = calculateDewPointCelsius(30, 50);
    expect(dew).toBeGreaterThan(18);
    expect(dew).toBeLessThan(19);
    expect(calculateDewPointCelsius(20, 0)).toBeNull();
    expect(calculateDewPointCelsius(Number.NaN, 50)).toBeNull();
  });
});

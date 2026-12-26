import { getWeatherCategory, isDaytime } from './weatherHelpers.js';

const THEME_PRESETS = {
  'clear-day': {
    id: 'clear-day',
    label: 'Clear Daytime',
    accent: '#54D6E8',
    secondaryAccent: '#5796FF',
    glowPrimary: 'rgba(84, 214, 232, 0.16)',
    glowSecondary: 'rgba(247, 185, 85, 0.12)',
    tint: 'rgba(87, 150, 255, 0.08)',
  },
  'clear-night': {
    id: 'clear-night',
    label: 'Clear Night',
    accent: '#7CA6FF',
    secondaryAccent: '#967BFF',
    glowPrimary: 'rgba(87, 150, 255, 0.16)',
    glowSecondary: 'rgba(150, 123, 255, 0.14)',
    tint: 'rgba(18, 30, 62, 0.2)',
  },
  cloudy: {
    id: 'cloudy',
    label: 'Cloud Cover',
    accent: '#8AB4E8',
    secondaryAccent: '#54D6E8',
    glowPrimary: 'rgba(122, 148, 186, 0.16)',
    glowSecondary: 'rgba(87, 150, 255, 0.1)',
    tint: 'rgba(92, 114, 148, 0.1)',
  },
  rain: {
    id: 'rain',
    label: 'Precipitation',
    accent: '#4EB9F5',
    secondaryAccent: '#54D6E8',
    glowPrimary: 'rgba(56, 152, 236, 0.18)',
    glowSecondary: 'rgba(84, 214, 232, 0.12)',
    tint: 'rgba(34, 84, 140, 0.14)',
  },
  thunderstorm: {
    id: 'thunderstorm',
    label: 'Thunderstorm',
    accent: '#A98BFF',
    secondaryAccent: '#5796FF',
    glowPrimary: 'rgba(150, 123, 255, 0.22)',
    glowSecondary: 'rgba(87, 150, 255, 0.14)',
    tint: 'rgba(72, 54, 138, 0.16)',
  },
  snow: {
    id: 'snow',
    label: 'Snow & Frost',
    accent: '#9AE6FF',
    secondaryAccent: '#B9C8FF',
    glowPrimary: 'rgba(164, 224, 255, 0.18)',
    glowSecondary: 'rgba(185, 200, 255, 0.12)',
    tint: 'rgba(130, 180, 220, 0.1)',
  },
  mist: {
    id: 'mist',
    label: 'Mist & Haze',
    accent: '#8CC4D6',
    secondaryAccent: '#9AAAC3',
    glowPrimary: 'rgba(140, 185, 206, 0.16)',
    glowSecondary: 'rgba(154, 170, 195, 0.12)',
    tint: 'rgba(110, 135, 160, 0.12)',
  },
};

/**
 * Derive an atmospheric visual theme strictly from OpenWeather condition codes
 * and city-local day/night status (sunrise, sunset, dt).
 */
export function resolveWeatherTheme(currentWeather) {
  if (!currentWeather) {
    return {
      ...THEME_PRESETS['clear-night'],
      conditionCategory: 'clear',
      isDay: false,
    };
  }

  const condition = currentWeather.weather?.[0];
  const conditionId = condition?.id;
  const category = getWeatherCategory(conditionId);
  const day = isDaytime({
    dt: currentWeather.dt,
    sunrise: currentWeather.sys?.sunrise,
    sunset: currentWeather.sys?.sunset,
    icon: condition?.icon,
  });

  let presetKey;
  if (category === 'thunderstorm') {
    presetKey = 'thunderstorm';
  } else if (category === 'rain' || category === 'drizzle') {
    presetKey = 'rain';
  } else if (category === 'snow') {
    presetKey = 'snow';
  } else if (category === 'atmosphere') {
    presetKey = 'mist';
  } else if (category === 'clouds') {
    presetKey = 'cloudy';
  } else {
    presetKey = day ? 'clear-day' : 'clear-night';
  }

  return {
    ...THEME_PRESETS[presetKey],
    conditionCategory: category,
    isDay: day,
  };
}

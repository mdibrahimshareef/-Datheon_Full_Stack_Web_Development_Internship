import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { WeatherApiError, isAbortError } from '../services/apiClient.js';
import {
  getOfflineFallbackBundle,
  roundCoordinate,
} from '../services/cacheService.js';
import { resolveCity, reverseGeocode } from '../services/geocodingService.js';
import {
  getCityWeatherBundle,
  getCurrentWeather,
} from '../services/weatherService.js';
import { parseAirQualityResponse } from '../utils/airQualityHelpers.js';
import { parseForecastResponse } from '../utils/forecastParser.js';
import { isDaytime } from '../utils/weatherHelpers.js';
import { resolveWeatherTheme } from '../utils/weatherTheme.js';
import { WeatherContext } from './weatherContextInstance.js';

const MAX_PINNED_CITIES = 5;
const MAX_RECENT_SEARCHES = 5;
const THEME_STORAGE_KEY = 'wt_theme_preference';
const DEFAULT_CITY = import.meta.env.VITE_DEFAULT_CITY || 'Hyderabad';

function makeLocationKey(location) {
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lon)) {
    return '';
  }
  return `${roundCoordinate(location.lat)},${roundCoordinate(location.lon)}`;
}

function readInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage read failure
  }
  return 'dark';
}

function applyThemeToMeta(preference) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  const content = preference === 'system' ? 'light dark' : preference;
  meta.setAttribute('content', content);
}

function buildCityLabel(city) {
  if (!city) return '';
  if (city.label) return city.label;
  return [city.name, city.state, city.country].filter(Boolean).join(', ');
}

function toPinnedSummary(payload) {
  if (!payload) return null;
  const cond = payload.weather?.[0];
  return {
    temp: payload.main?.temp ?? null,
    conditionId: cond?.id ?? 800,
    conditionMain: cond?.main || 'Clear',
    icon: cond?.icon || '01d',
    isDay: isDaytime({
      dt: payload.dt,
      sunrise: payload.sys?.sunrise,
      sunset: payload.sys?.sunset,
      icon: cond?.icon,
    }),
    loading: false,
    error: false,
  };
}

export function WeatherProvider({ children }) {
  const [selectedCity, setSelectedCity] = useState(null);
  const [lastKnownCity, setLastKnownCity] = useLocalStorage('wt_last_city', null);
  const [units, setUnits] = useLocalStorage('wt_units', 'metric');
  const [pinnedCities, setPinnedCities] = useLocalStorage('wt_pinned_cities', []);
  const [recentSearches, setRecentSearches] = useLocalStorage('wt_recent_searches', []);

  const [themePreference, setThemePreferenceState] = useState(readInitialTheme);

  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecastPayload, setForecastPayload] = useState(null);
  const [airQuality, setAirQuality] = useState(null);
  const [airQualityUnavailable, setAirQualityUnavailable] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const [expandedForecastDay, setExpandedForecastDay] = useState(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [isShowingOfflineCache, setIsShowingOfflineCache] = useState(false);
  const [cachedAt, setCachedAt] = useState(null);
  const [pinnedWeatherStore, setPinnedWeatherStore] = useState({});

  const activeRequestRef = useRef(null);
  const requestSeqRef = useRef(0);
  const hasLoadedWeatherRef = useRef(false);
  const lastTargetRef = useRef({ type: 'cityName', query: DEFAULT_CITY });
  const pinnedAttemptRef = useRef(new Set());

  const { geoStatus, geoMessage, requestLocation, clearGeoMessage } = useGeolocation();

  const setThemePreference = useCallback((nextTheme) => {
    const valid =
      nextTheme === 'light' || nextTheme === 'dark' || nextTheme === 'system'
        ? nextTheme
        : 'dark';
    setThemePreferenceState(valid);
    applyThemeToMeta(valid);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    applyThemeToMeta(themePreference);
  }, [themePreference]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === THEME_STORAGE_KEY) {
        const next =
          event.newValue === 'light' ||
          event.newValue === 'dark' ||
          event.newValue === 'system'
            ? event.newValue
            : 'dark';
        setThemePreferenceState(next);
        applyThemeToMeta(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setStatusAnnouncement('Connection restored.');
    };
    const handleOffline = () => {
      setIsOffline(true);
      setStatusAnnouncement('You appear to be offline.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const recordRecentSearch = useCallback(
    (location) => {
      if (!location || !location.name || !Number.isFinite(location.lat)) return;
      const normalized = {
        name: location.name,
        state: location.state || '',
        country: location.country || '',
        countryCode: location.countryCode || location.country || '',
        lat: location.lat,
        lon: location.lon,
        label: buildCityLabel(location),
      };
      const targetKey = makeLocationKey(normalized);

      setRecentSearches((prev) => {
        const filtered = (Array.isArray(prev) ? prev : []).filter(
          (item) => makeLocationKey(item) !== targetKey,
        );
        return [normalized, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      });
    },
    [setRecentSearches],
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, [setRecentSearches]);

  const applyWeatherBundle = useCallback(
    (location, bundle, { offlineCache = false } = {}) => {
      setSelectedCity(location);
      setLastKnownCity(location);
      setCurrentWeather(bundle.current);
      setForecastPayload(bundle.forecast);
      setAirQuality(bundle.airQuality);
      setAirQualityUnavailable(Boolean(bundle.airQualityUnavailable));
      setCachedAt(bundle.cachedAt || Date.now());
      setIsShowingOfflineCache(offlineCache);
      setError(null);
      hasLoadedWeatherRef.current = true;

      const parsed = parseForecastResponse(bundle.forecast, bundle.current);
      setExpandedForecastDay((prev) => {
        if (prev && parsed.daily.some((d) => d.dateKey === prev)) {
          return prev;
        }
        return parsed.daily[0]?.dateKey || null;
      });

      const key = makeLocationKey(location);
      const summary = toPinnedSummary(bundle.current);
      if (key && summary) {
        setPinnedWeatherStore((prev) => ({
          ...prev,
          [key]: summary,
        }));
      }

      setStatusAnnouncement(
        `Loaded weather telemetry for ${buildCityLabel(location) || location.name}.`,
      );
    },
    [setLastKnownCity],
  );

  const loadLocationWeather = useCallback(
    async (location, { forceRefresh = false, addToRecent = true } = {}) => {
      if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lon)) {
        return;
      }

      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;
      const requestId = ++requestSeqRef.current;

      lastTargetRef.current = { type: 'location', location };
      clearGeoMessage();
      setError(null);
      setIsFetching(true);
      if (!hasLoadedWeatherRef.current) {
        setIsInitialLoading(true);
      }

      try {
        const bundle = await getCityWeatherBundle({
          lat: location.lat,
          lon: location.lon,
          signal: controller.signal,
          forceRefresh,
        });

        if (requestId !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        const resolvedLocation = {
          ...location,
          name: location.name || bundle.current?.name || 'Your Location',
          country: location.country || bundle.current?.sys?.country || '',
          countryCode: location.countryCode || bundle.current?.sys?.country || '',
          label:
            location.label ||
            [
              location.name || bundle.current?.name,
              location.state,
              location.country || bundle.current?.sys?.country,
            ]
              .filter(Boolean)
              .join(', '),
        };

        applyWeatherBundle(resolvedLocation, bundle, { offlineCache: false });
        if (addToRecent && !location.isGeolocation) {
          recordRecentSearch(resolvedLocation);
        }
      } catch (err) {
        if (requestId !== requestSeqRef.current || isAbortError(err) || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof WeatherApiError
            ? err
            : new WeatherApiError({
                code: 'REQUEST_FAILED',
                message: err?.message || 'Unable to load weather telemetry.',
              }),
        );
      } finally {
        if (requestId === requestSeqRef.current) {
          setIsFetching(false);
          setIsInitialLoading(false);
        }
      }
    },
    [applyWeatherBundle, clearGeoMessage, recordRecentSearch],
  );

  const searchAndSelectCity = useCallback(
    async (queryText) => {
      const trimmed = typeof queryText === 'string' ? queryText.trim() : '';
      if (trimmed.length < 2) return;

      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;
      const requestId = ++requestSeqRef.current;

      lastTargetRef.current = { type: 'cityName', query: trimmed };
      clearGeoMessage();
      setError(null);
      setIsFetching(true);
      if (!hasLoadedWeatherRef.current) {
        setIsInitialLoading(true);
      }

      try {
        const location = await resolveCity(trimmed, { signal: controller.signal });
        if (requestId !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        const bundle = await getCityWeatherBundle({
          lat: location.lat,
          lon: location.lon,
          signal: controller.signal,
        });

        if (requestId !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }

        applyWeatherBundle(location, bundle, { offlineCache: false });
        recordRecentSearch(location);
      } catch (err) {
        if (requestId !== requestSeqRef.current || isAbortError(err) || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof WeatherApiError
            ? err
            : new WeatherApiError({
                code: 'REQUEST_FAILED',
                message: err?.message || 'Unable to search city.',
              }),
        );
      } finally {
        if (requestId === requestSeqRef.current) {
          setIsFetching(false);
          setIsInitialLoading(false);
        }
      }
    },
    [applyWeatherBundle, clearGeoMessage, recordRecentSearch],
  );

  const locateCurrentUser = useCallback(async () => {
    const coords = await requestLocation();
    if (!coords) return;

    activeRequestRef.current?.abort();
    const controller = new AbortController();
    activeRequestRef.current = controller;
    const requestId = ++requestSeqRef.current;

    lastTargetRef.current = { type: 'coords', coords };
    setError(null);
    setIsFetching(true);
    if (!hasLoadedWeatherRef.current) {
      setIsInitialLoading(true);
    }

    try {
      const [reversed, bundle] = await Promise.all([
        reverseGeocode({ lat: coords.lat, lon: coords.lon, signal: controller.signal }),
        getCityWeatherBundle({
          lat: coords.lat,
          lon: coords.lon,
          signal: controller.signal,
        }),
      ]);

      if (requestId !== requestSeqRef.current || controller.signal.aborted) {
        return;
      }

      const location = reversed
        ? { ...reversed, isGeolocation: true }
        : {
            name: 'Your Location',
            state: '',
            country: bundle.current?.sys?.country || '',
            countryCode: bundle.current?.sys?.country || '',
            lat: coords.lat,
            lon: coords.lon,
            label: bundle.current?.sys?.country
              ? `Your Location, ${bundle.current.sys.country}`
              : 'Your Location',
            isGeolocation: true,
          };

      applyWeatherBundle(location, bundle, { offlineCache: false });
    } catch (err) {
      if (requestId !== requestSeqRef.current || isAbortError(err) || controller.signal.aborted) {
        return;
      }
      setError(
        err instanceof WeatherApiError
          ? err
          : new WeatherApiError({
              code: 'REQUEST_FAILED',
              message: err?.message || 'Unable to load weather for your location.',
            }),
      );
    } finally {
      if (requestId === requestSeqRef.current) {
        setIsFetching(false);
        setIsInitialLoading(false);
      }
    }
  }, [applyWeatherBundle, requestLocation]);

  const retryLastRequest = useCallback(() => {
    const target = lastTargetRef.current;
    if (target?.type === 'location' && target.location) {
      loadLocationWeather(target.location, { forceRefresh: true, addToRecent: false });
      return;
    }
    if (target?.type === 'coords' && target.coords) {
      loadLocationWeather(
        {
          name: 'Your Location',
          lat: target.coords.lat,
          lon: target.coords.lon,
          isGeolocation: true,
        },
        { forceRefresh: true, addToRecent: false },
      );
      return;
    }
    searchAndSelectCity(target?.query || DEFAULT_CITY);
  }, [loadLocationWeather, searchAndSelectCity]);

  const refreshActiveCity = useCallback(() => {
    pinnedAttemptRef.current.clear();
    if (selectedCity) {
      loadLocationWeather(selectedCity, { forceRefresh: true, addToRecent: false });
      return;
    }
    retryLastRequest();
  }, [loadLocationWeather, retryLastRequest, selectedCity]);

  const recoverFromCache = useCallback(() => {
    const candidate = selectedCity || lastKnownCity;
    if (!candidate) return false;
    const cached = getOfflineFallbackBundle({
      lat: candidate.lat,
      lon: candidate.lon,
    });
    if (!cached) return false;

    applyWeatherBundle(
      candidate,
      {
        current: cached.current,
        forecast: cached.forecast,
        airQuality: cached.airQuality ? parseAirQualityResponse(cached.airQuality) : null,
        airQualityUnavailable: !cached.airQuality,
        cachedAt: cached.cachedAt,
      },
      { offlineCache: true },
    );
    return true;
  }, [applyWeatherBundle, lastKnownCity, selectedCity]);

  const canRecoverCache = useMemo(() => {
    const candidate = selectedCity || lastKnownCity;
    if (!candidate) return false;
    return Boolean(
      getOfflineFallbackBundle({ lat: candidate.lat, lon: candidate.lon }),
    );
  }, [lastKnownCity, selectedCity]);

  const isCityPinned = useCallback(
    (city) => {
      const targetKey = makeLocationKey(city);
      if (!targetKey) return false;
      return (Array.isArray(pinnedCities) ? pinnedCities : []).some(
        (item) => makeLocationKey(item) === targetKey,
      );
    },
    [pinnedCities],
  );

  const togglePinCity = useCallback(
    (city) => {
      if (!city || !Number.isFinite(city.lat) || !Number.isFinite(city.lon)) return;
      const key = makeLocationKey(city);
      setPinnedCities((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const exists = list.some((item) => makeLocationKey(item) === key);
        if (exists) {
          setStatusAnnouncement(`Unpinned ${city.name}.`);
          return list.filter((item) => makeLocationKey(item) !== key);
        }
        if (list.length >= MAX_PINNED_CITIES) {
          setStatusAnnouncement(`Maximum of ${MAX_PINNED_CITIES} pinned cities reached.`);
          return list;
        }
        const normalized = {
          name: city.name,
          state: city.state || '',
          country: city.country || '',
          countryCode: city.countryCode || city.country || '',
          lat: city.lat,
          lon: city.lon,
          label: buildCityLabel(city),
        };
        setStatusAnnouncement(`Pinned ${city.name}.`);
        return [...list, normalized];
      });
    },
    [setPinnedCities],
  );

  const unpinCity = useCallback(
    (city) => {
      const key = makeLocationKey(city);
      setPinnedCities((prev) =>
        (Array.isArray(prev) ? prev : []).filter((item) => makeLocationKey(item) !== key),
      );
    },
    [setPinnedCities],
  );

  // Hydrate pinned cities asynchronously without duplicating requests or looping on error
  useEffect(() => {
    const list = Array.isArray(pinnedCities) ? pinnedCities : [];
    if (list.length === 0) return;

    const controller = new AbortController();
    const activeKey = makeLocationKey(selectedCity);

    for (const city of list) {
      const key = makeLocationKey(city);
      if (!key || (key === activeKey && currentWeather)) continue;
      if (pinnedAttemptRef.current.has(key)) continue;

      pinnedAttemptRef.current.add(key);

      getCurrentWeather({
        lat: city.lat,
        lon: city.lon,
        signal: controller.signal,
      })
        .then((res) => {
          if (controller.signal.aborted) {
            pinnedAttemptRef.current.delete(key);
            return;
          }
          const summary = toPinnedSummary(res.data);
          if (!summary) return;
          setPinnedWeatherStore((prev) => ({
            ...prev,
            [key]: summary,
          }));
        })
        .catch((err) => {
          if (controller.signal.aborted || isAbortError(err)) {
            pinnedAttemptRef.current.delete(key);
            return;
          }
          setPinnedWeatherStore((prev) => ({
            ...prev,
            [key]: { loading: false, error: true },
          }));
        });
    }

    return () => controller.abort();
  }, [pinnedCities, selectedCity, currentWeather]);

  // Combine stored pinned city summaries with the live selectedCity weather and loading flags
  const pinnedWeatherMap = useMemo(() => {
    const map = { ...pinnedWeatherStore };
    const list = Array.isArray(pinnedCities) ? pinnedCities : [];
    const activeKey = makeLocationKey(selectedCity);

    if (activeKey && currentWeather) {
      const activeSummary = toPinnedSummary(currentWeather);
      if (activeSummary) {
        map[activeKey] = activeSummary;
      }
    }

    for (const city of list) {
      const key = makeLocationKey(city);
      if (key && !map[key]) {
        map[key] = { loading: true, error: false };
      }
    }
    return map;
  }, [pinnedWeatherStore, pinnedCities, selectedCity, currentWeather]);

  // Initial app bootstrap for default city via asynchronous resolution
  useEffect(() => {
    const controller = new AbortController();
    activeRequestRef.current = controller;
    const requestId = ++requestSeqRef.current;

    (async () => {
      try {
        const location = await resolveCity(DEFAULT_CITY, { signal: controller.signal });
        if (requestId !== requestSeqRef.current || controller.signal.aborted) return;

        const bundle = await getCityWeatherBundle({
          lat: location.lat,
          lon: location.lon,
          signal: controller.signal,
        });
        if (requestId !== requestSeqRef.current || controller.signal.aborted) return;

        applyWeatherBundle(location, bundle, { offlineCache: false });
      } catch (err) {
        if (requestId !== requestSeqRef.current || isAbortError(err) || controller.signal.aborted) {
          return;
        }
        setError(
          err instanceof WeatherApiError
            ? err
            : new WeatherApiError({
                code: 'REQUEST_FAILED',
                message: err?.message || 'Unable to load default city weather.',
              }),
        );
      } finally {
        if (requestId === requestSeqRef.current) {
          setIsFetching(false);
          setIsInitialLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [applyWeatherBundle]);

  const parsedForecast = useMemo(
    () => parseForecastResponse(forecastPayload, currentWeather),
    [forecastPayload, currentWeather],
  );

  const weatherTheme = useMemo(
    () => resolveWeatherTheme(currentWeather),
    [currentWeather],
  );

  const dismissError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      defaultCity: DEFAULT_CITY,
      selectedCity,
      currentWeather,
      hourlyForecast: parsedForecast.hourly,
      fiveDayForecast: parsedForecast.daily,
      todayRange: parsedForecast.todayRange,
      timezoneOffset: parsedForecast.timezoneOffset,
      airQuality,
      airQualityUnavailable,
      isInitialLoading,
      isFetching,
      error,
      dismissError,
      statusAnnouncement,
      units,
      setUnits,
      themePreference,
      setThemePreference,
      weatherTheme,
      pinnedCities: Array.isArray(pinnedCities) ? pinnedCities : [],
      pinnedWeatherMap,
      maxPinnedCities: MAX_PINNED_CITIES,
      isCityPinned,
      togglePinCity,
      unpinCity,
      recentSearches: Array.isArray(recentSearches) ? recentSearches : [],
      clearRecentSearches,
      expandedForecastDay,
      setExpandedForecastDay,
      isOffline,
      isShowingOfflineCache,
      cachedAt,
      canRecoverCache,
      recoverFromCache,
      loadLocationWeather,
      searchAndSelectCity,
      locateCurrentUser,
      retryLastRequest,
      refreshActiveCity,
      geoStatus,
      geoMessage,
      clearGeoMessage,
    }),
    [
      selectedCity,
      currentWeather,
      parsedForecast,
      airQuality,
      airQualityUnavailable,
      isInitialLoading,
      isFetching,
      error,
      dismissError,
      statusAnnouncement,
      units,
      setUnits,
      themePreference,
      setThemePreference,
      weatherTheme,
      pinnedCities,
      pinnedWeatherMap,
      isCityPinned,
      togglePinCity,
      unpinCity,
      recentSearches,
      clearRecentSearches,
      expandedForecastDay,
      isOffline,
      isShowingOfflineCache,
      cachedAt,
      canRecoverCache,
      recoverFromCache,
      loadLocationWeather,
      searchAndSelectCity,
      locateCurrentUser,
      retryLastRequest,
      refreshActiveCity,
      geoStatus,
      geoMessage,
      clearGeoMessage,
    ],
  );

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

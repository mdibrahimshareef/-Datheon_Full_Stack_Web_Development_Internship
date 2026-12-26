import { DatabaseBackup, WifiOff } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { ErrorState } from '../common/ErrorState.jsx';
import { LoadingSkeleton } from '../common/LoadingSkeleton.jsx';
import { FiveDayForecast } from '../forecast/FiveDayForecast.jsx';
import { HourlyForecast } from '../forecast/HourlyForecast.jsx';
import { AirQualityCard } from '../weather/AirQualityCard.jsx';
import { HeroWeather } from '../weather/HeroWeather.jsx';
import { SunCycleCard } from '../weather/SunCycleCard.jsx';
import { WeatherMetrics } from '../weather/WeatherMetrics.jsx';
import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';

export function DashboardLayout() {
  const {
    currentWeather,
    isInitialLoading,
    error,
    dismissError,
    retryLastRequest,
    searchAndSelectCity,
    canRecoverCache,
    recoverFromCache,
    isOffline,
    isShowingOfflineCache,
    cachedAt,
    weatherTheme,
    statusAnnouncement,
  } = useWeather();

  const themeStyle = {
    '--atmo-glow-primary': weatherTheme.glowPrimary,
    '--atmo-glow-secondary': weatherTheme.glowSecondary,
    '--atmo-tint': weatherTheme.tint,
  };

  const formattedCachedTime = cachedAt
    ? new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(cachedAt))
    : '';

  return (
    <div
      className="app-shell"
      data-weather-theme={weatherTheme.id}
      style={themeStyle}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {statusAnnouncement}
      </div>

      <Header />

      {isOffline || isShowingOfflineCache ? (
        <div className="offline-banner" role="status">
          <div className="offline-banner-inner">
            <span className="offline-banner-text">
              <WifiOff size={15} aria-hidden="true" />
              {isShowingOfflineCache
                ? `Showing cached telemetry from ${formattedCachedTime || 'earlier session'}`
                : 'You are currently offline. Live requests may fail.'}
            </span>
            {canRecoverCache && !isShowingOfflineCache ? (
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={recoverFromCache}
              >
                <DatabaseBackup size={14} aria-hidden="true" />
                <span>Load cached telemetry</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="dashboard-container">
        <main id="main-content" tabIndex={-1} className="dashboard-main">
          {error && currentWeather ? (
            <ErrorState
              error={error}
              onRetry={retryLastRequest}
              onSelectSuggestion={searchAndSelectCity}
              canRecoverCache={canRecoverCache}
              onRecoverCache={recoverFromCache}
              onDismiss={dismissError}
              compact
            />
          ) : null}

          {isInitialLoading && !currentWeather ? (
            <LoadingSkeleton />
          ) : error && !currentWeather ? (
            <ErrorState
              error={error}
              onRetry={retryLastRequest}
              onSelectSuggestion={searchAndSelectCity}
              canRecoverCache={canRecoverCache}
              onRecoverCache={recoverFromCache}
            />
          ) : currentWeather ? (
            <>
              <HeroWeather />
              <WeatherMetrics />
              <HourlyForecast />
              <FiveDayForecast />
              <div className="analytics-two-col">
                <AirQualityCard />
                <SunCycleCard />
              </div>
            </>
          ) : null}
        </main>

        <Sidebar />
      </div>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>Weather Telemetry · Real-Time Atmospheric Intelligence</span>
          <span>Powered by OpenWeatherMap via secure serverless proxy</span>
        </div>
      </footer>
    </div>
  );
}

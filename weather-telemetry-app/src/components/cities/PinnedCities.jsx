import { Bookmark } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import { roundCoordinate } from '../../services/cacheService.js';
import { EmptyState } from '../common/EmptyState.jsx';
import { CityCard } from './CityCard.jsx';

export function PinnedCities() {
  const {
    pinnedCities,
    pinnedWeatherMap,
    maxPinnedCities,
    selectedCity,
    units,
    loadLocationWeather,
    unpinCity,
  } = useWeather();

  const activeKey =
    selectedCity && Number.isFinite(selectedCity.lat)
      ? `${roundCoordinate(selectedCity.lat)},${roundCoordinate(selectedCity.lon)}`
      : '';

  return (
    <section className="card sidebar-card" aria-labelledby="pinned-cities-heading">
      <div className="sidebar-card-header">
        <h2 id="pinned-cities-heading" className="sidebar-heading">
          <Bookmark size={16} aria-hidden="true" />
          <span>Pinned Stations</span>
        </h2>
        <span className="sidebar-count">
          {pinnedCities.length}/{maxPinnedCities}
        </span>
      </div>

      {pinnedCities.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No pinned cities"
          description="Pin up to 5 locations from the main telemetry header for instant switching."
        />
      ) : (
        <ul className="pinned-list" aria-label="Pinned weather stations">
          {pinnedCities.map((city) => {
            const key = `${roundCoordinate(city.lat)},${roundCoordinate(city.lon)}`;
            return (
              <li key={key}>
                <CityCard
                  city={city}
                  summary={pinnedWeatherMap[key]}
                  units={units}
                  isActive={key === activeKey}
                  onSelect={(target) => loadLocationWeather(target, { addToRecent: false })}
                  onUnpin={unpinCity}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

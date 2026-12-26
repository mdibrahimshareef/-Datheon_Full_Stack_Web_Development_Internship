import { PinnedCities } from '../cities/PinnedCities.jsx';
import { RecentSearches } from '../search/RecentSearches.jsx';

export function Sidebar() {
  return (
    <aside className="dashboard-sidebar" aria-label="Saved locations and history">
      <PinnedCities />
      <RecentSearches />
    </aside>
  );
}

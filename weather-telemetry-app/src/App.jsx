import { DashboardLayout } from './components/layout/DashboardLayout.jsx';
import { WeatherProvider } from './context/WeatherContext.jsx';

export function App() {
  return (
    <WeatherProvider>
      <DashboardLayout />
    </WeatherProvider>
  );
}

export default App;

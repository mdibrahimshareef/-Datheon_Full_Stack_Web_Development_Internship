import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ShopProvider } from './context/ShopContext';
import { StorePage } from './pages/StorePage';

export function App() {
  return (
    <ErrorBoundary>
      <ShopProvider>
        <StorePage />
      </ShopProvider>
    </ErrorBoundary>
  );
}

export default App;

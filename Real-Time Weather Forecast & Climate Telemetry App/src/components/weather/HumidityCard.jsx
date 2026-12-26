import { Droplets } from 'lucide-react';
import { describeHumidity } from '../../utils/weatherHelpers.js';
import { TelemetryCard } from './TelemetryCard.jsx';

export function HumidityCard({ humidity }) {
  const hasValue = Number.isFinite(humidity);

  return (
    <TelemetryCard
      icon={Droplets}
      title="Humidity"
      value={hasValue ? Math.round(humidity) : '--'}
      unit={hasValue ? '%' : ''}
      meterPercent={hasValue ? humidity : null}
      context={hasValue ? describeHumidity(humidity) : 'Unavailable'}
    />
  );
}

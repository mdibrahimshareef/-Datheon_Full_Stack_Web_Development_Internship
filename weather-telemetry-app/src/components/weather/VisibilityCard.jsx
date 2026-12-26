import { Eye } from 'lucide-react';
import { convertVisibility, getUnitLabels } from '../../utils/unitConverters.js';
import { describeVisibility } from '../../utils/weatherHelpers.js';
import { TelemetryCard } from './TelemetryCard.jsx';

export function VisibilityCard({ visibilityMeters, units }) {
  const labels = getUnitLabels(units);
  const value = convertVisibility(visibilityMeters, units);
  const meterPercent = Number.isFinite(visibilityMeters)
    ? Math.min(100, (visibilityMeters / 10000) * 100)
    : null;

  return (
    <TelemetryCard
      icon={Eye}
      title="Visibility"
      value={value !== null ? value : '--'}
      unit={value !== null ? labels.visibility : ''}
      meterPercent={meterPercent}
      context={
        Number.isFinite(visibilityMeters)
          ? describeVisibility(visibilityMeters)
          : 'Unavailable'
      }
    />
  );
}

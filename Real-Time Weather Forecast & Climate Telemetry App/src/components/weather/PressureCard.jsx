import { Gauge } from 'lucide-react';
import { convertPressure, getUnitLabels } from '../../utils/unitConverters.js';
import { describePressure } from '../../utils/weatherHelpers.js';
import { TelemetryCard } from './TelemetryCard.jsx';

export function PressureCard({ pressureHpa, units }) {
  const labels = getUnitLabels(units);
  const value = convertPressure(pressureHpa, units);

  // Normalize typical atmospheric pressure (970–1050 hPa) onto a 0–100 indicator bar
  const meterPercent = Number.isFinite(pressureHpa)
    ? ((pressureHpa - 970) / (1050 - 970)) * 100
    : null;

  return (
    <TelemetryCard
      icon={Gauge}
      title="Pressure"
      value={value !== null ? value : '--'}
      unit={value !== null ? labels.pressure : ''}
      meterPercent={meterPercent}
      context={Number.isFinite(pressureHpa) ? describePressure(pressureHpa) : 'Unavailable'}
    />
  );
}

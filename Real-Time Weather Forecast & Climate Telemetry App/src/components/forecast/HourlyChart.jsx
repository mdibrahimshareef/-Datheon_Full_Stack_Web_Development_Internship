import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { convertTemperature, getUnitLabels } from '../../utils/unitConverters.js';

function ChartTooltip({ active, payload, unitLabel }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-time">{item.timeLabel}</p>
      <p className="chart-tooltip-temp">
        {item.displayTemp}
        {unitLabel}
      </p>
      <p className="chart-tooltip-meta">
        {item.conditionMain} · {item.precipPercent}% precip
      </p>
    </div>
  );
}

export function HourlyChart({ entries, units }) {
  const gradId = useId().replace(/:/g, '');
  const labels = getUnitLabels(units);

  if (!entries || entries.length === 0) return null;

  const chartData = entries.map((slot) => ({
    timeLabel: slot.timeLabel,
    hourShortLabel: slot.hourShortLabel,
    displayTemp: Math.round(convertTemperature(slot.temp, units)),
    precipPercent: slot.precipPercent,
    conditionMain: slot.conditionMain,
  }));

  const temps = chartData.map((d) => d.displayTemp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);

  return (
    <div
      className="hourly-chart-container"
      role="region"
      aria-label={`24-hour temperature trend ranging from ${minTemp}${labels.temp} to ${maxTemp}${labels.temp}`}
    >
      <ResponsiveContainer width="100%" height={210} minWidth={240}>
        <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -16, bottom: 4 }}>
          <defs>
            <linearGradient id={`temp-area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#54D6E8" stopOpacity={0.38} />
              <stop offset="95%" stopColor="#5796FF" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--chart-grid-stroke)"
            vertical={false}
          />
          <XAxis
            dataKey="timeLabel"
            stroke="var(--text-secondary)"
            tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-secondary)"
            tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
            tickLine={false}
            axisLine={false}
            domain={['dataMin - 2', 'dataMax + 2']}
            tickFormatter={(val) => `${val}°`}
          />
          <Tooltip
            content={<ChartTooltip unitLabel={labels.temp} />}
            cursor={{ stroke: 'rgba(84, 214, 232, 0.35)', strokeWidth: 1.5 }}
          />
          <Area
            type="monotone"
            dataKey="displayTemp"
            stroke="#54D6E8"
            strokeWidth={2.5}
            fill={`url(#temp-area-${gradId})`}
            activeDot={{ r: 5, stroke: '#080D1B', strokeWidth: 2, fill: '#54D6E8' }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

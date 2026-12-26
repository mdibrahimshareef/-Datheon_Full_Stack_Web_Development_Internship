import { useId } from 'react';
import { MoonStar, Sunrise, Sunset } from 'lucide-react';
import { useWeather } from '../../hooks/useWeather.js';
import {
  calculateDaylightDuration,
  formatCityTime,
  formatDurationSeconds,
} from '../../utils/dateHelpers.js';

export function SunCycleCard() {
  const { currentWeather, timezoneOffset } = useWeather();
  const uid = useId().replace(/:/g, '');

  if (!currentWeather) return null;

  const sunrise = currentWeather.sys?.sunrise;
  const sunset = currentWeather.sys?.sunset;
  const dt = currentWeather.dt;

  const sunriseText = formatCityTime(sunrise, timezoneOffset);
  const sunsetText = formatCityTime(sunset, timezoneOffset);
  const daylight = calculateDaylightDuration(sunrise, sunset);

  const hasCycle =
    Number.isFinite(sunrise) &&
    Number.isFinite(sunset) &&
    Number.isFinite(dt) &&
    sunset > sunrise;

  const isDay = hasCycle ? dt >= sunrise && dt < sunset : false;
  const progress = hasCycle
    ? Math.min(1, Math.max(0, (dt - sunrise) / (sunset - sunrise)))
    : 0;

  let cycleStatusText = 'Solar cycle telemetry unavailable';
  if (hasCycle) {
    if (isDay) {
      const remaining = formatDurationSeconds(sunset - dt);
      cycleStatusText = `Daylight active · Sunset in ${remaining}`;
    } else if (dt < sunrise) {
      const untilSunrise = formatDurationSeconds(sunrise - dt);
      cycleStatusText = `Nighttime · Sun below horizon · Sunrise in ${untilSunrise}`;
    } else {
      const sinceSunset = formatDurationSeconds(dt - sunset);
      cycleStatusText = `Nighttime · Sun below horizon · Sunset ${sinceSunset} ago`;
    }
  }

  // Semi-elliptical arc geometry in 260x130 viewBox
  // Horizon sits at y = 96; arc spans x = 28..232, apex y = 26
  const startX = 28;
  const endX = 232;
  const horizonY = 96;
  const rx = (endX - startX) / 2; // 102
  const ry = 70;
  const centerX = (startX + endX) / 2; // 130

  const angle = Math.PI * (1 - progress);
  const sunX = centerX + rx * Math.cos(angle);
  const sunY = horizonY - ry * Math.sin(angle);

  // Elapsed daylight arc endpoint
  const arcClipId = `sun-clip-${uid}`;
  const arcGradId = `sun-grad-${uid}`;

  return (
    <section className="card analytics-card" aria-labelledby="sun-cycle-heading">
      <div className="section-header">
        <h2 id="sun-cycle-heading" className="section-title">
          Solar Cycle
        </h2>
        <span className="section-meta">
          {daylight ? `Daylight ${daylight.formatted}` : 'Solar schedule'}
        </span>
      </div>

      <div className="sun-cycle-visual">
        <svg
          viewBox="0 0 260 130"
          className="sun-arc-svg"
          role="img"
          aria-label={`Solar cycle diagram: ${cycleStatusText}. Sunrise at ${sunriseText}, sunset at ${sunsetText}.`}
        >
          <title>Solar Trajectory</title>
          <desc>{cycleStatusText}</desc>
          <defs>
            <linearGradient id={arcGradId} x1="28" y1="96" x2="232" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#54D6E8" />
              <stop offset="50%" stopColor="#FFD166" />
              <stop offset="100%" stopColor="#967BFF" />
            </linearGradient>
            <clipPath id={arcClipId}>
              <rect
                x="0"
                y="0"
                width={isDay ? sunX : 0}
                height="100"
              />
            </clipPath>
          </defs>

          {/* Horizon line */}
          <line
            x1="14"
            y1={horizonY}
            x2="246"
            y2={horizonY}
            className="sun-horizon-line"
            strokeWidth="1.5"
          />

          {/* Full daylight trajectory (dashed) */}
          <path
            d={`M ${startX} ${horizonY} A ${rx} ${ry} 0 0 1 ${endX} ${horizonY}`}
            fill="none"
            className="sun-arc-track"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />

          {/* Elapsed daylight arc */}
          {isDay ? (
            <path
              d={`M ${startX} ${horizonY} A ${rx} ${ry} 0 0 1 ${endX} ${horizonY}`}
              fill="none"
              stroke={`url(#${arcGradId})`}
              strokeWidth="3.5"
              strokeLinecap="round"
              clipPath={`url(#${arcClipId})`}
            />
          ) : null}

          {/* Sunrise & sunset horizon anchor dots */}
          <circle cx={startX} cy={horizonY} r="4" fill="#54D6E8" />
          <circle cx={endX} cy={horizonY} r="4" fill="#967BFF" />

          {/* Sun indicator above horizon during day, or below horizon during night */}
          {hasCycle && isDay ? (
            <g>
              <circle cx={sunX} cy={sunY} r="11" fill="#F59E0B" fillOpacity="0.22" />
              <circle cx={sunX} cy={sunY} r="6" fill="#FFD166" stroke="#D97706" strokeWidth="1.5" />
            </g>
          ) : hasCycle ? (
            <g>
              <circle cx={centerX} cy="113" r="6" fill="#7CA6FF" fillOpacity="0.25" />
              <circle cx={centerX} cy="113" r="4" fill="#967BFF" />
            </g>
          ) : null}
        </svg>
      </div>

      <p className="sun-status-caption">
        {!isDay && hasCycle ? (
          <MoonStar size={14} className="sun-status-icon" aria-hidden="true" />
        ) : null}
        <span>{cycleStatusText}</span>
      </p>

      <div className="sun-times-row">
        <div className="sun-time-item">
          <Sunrise size={16} className="sun-icon-rise" aria-hidden="true" />
          <div>
            <span className="sun-time-label">Sunrise</span>
            <strong className="sun-time-value">{sunriseText}</strong>
          </div>
        </div>
        <div className="sun-time-item">
          <Sunset size={16} className="sun-icon-set" aria-hidden="true" />
          <div>
            <span className="sun-time-label">Sunset</span>
            <strong className="sun-time-value">{sunsetText}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

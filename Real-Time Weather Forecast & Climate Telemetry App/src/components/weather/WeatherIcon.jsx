import { useId } from 'react';
import { getWeatherCategory } from '../../utils/weatherHelpers.js';

export function WeatherIcon({
  conditionId = 800,
  icon = '01d',
  isDay,
  size = 48,
  label = '',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const resolvedIsDay =
    typeof isDay === 'boolean' ? isDay : !String(icon || '').endsWith('n');
  const category = getWeatherCategory(conditionId);

  const sunGradId = `sun-${uid}`;
  const moonGradId = `moon-${uid}`;
  const cloudGradId = `cloud-${uid}`;
  const boltGradId = `bolt-${uid}`;

  const showSun =
    resolvedIsDay && (category === 'clear' || conditionId === 801 || conditionId === 802);
  const showMoon =
    !resolvedIsDay && (category === 'clear' || conditionId === 801 || conditionId === 802);
  const showCloud =
    category !== 'clear' || conditionId === 801 || conditionId === 802;

  const isDecorative = !label;
  const svgA11yProps = isDecorative
    ? { 'aria-hidden': 'true' }
    : { role: 'img', 'aria-label': label };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`weather-svg-icon ${className}`}
      {...svgA11yProps}
    >
      {!isDecorative ? <title>{label}</title> : null}
      <defs>
        <linearGradient id={sunGradId} x1="16" y1="10" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="100%" stopColor="#FF9D42" />
        </linearGradient>
        <linearGradient id={moonGradId} x1="18" y1="12" x2="46" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E4ECFF" />
          <stop offset="100%" stopColor="#8AA8FF" />
        </linearGradient>
        <linearGradient id={cloudGradId} x1="14" y1="22" x2="50" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4F7FF" />
          <stop offset="100%" stopColor="#A9BCD9" />
        </linearGradient>
        <linearGradient id={boltGradId} x1="28" y1="38" x2="36" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#FF9F1C" />
        </linearGradient>
      </defs>

      {showSun ? (
        <g transform={showCloud ? 'translate(10,-4) scale(0.75)' : ''}>
          <circle cx="32" cy="32" r="12" fill={`url(#${sunGradId})`} />
          <g stroke="#FFD166" strokeWidth="2.5" strokeLinecap="round">
            <line x1="32" y1="10" x2="32" y2="15" />
            <line x1="32" y1="49" x2="32" y2="54" />
            <line x1="10" y1="32" x2="15" y2="32" />
            <line x1="49" y1="32" x2="54" y2="32" />
            <line x1="16.5" y1="16.5" x2="20" y2="20" />
            <line x1="44" y1="44" x2="47.5" y2="47.5" />
            <line x1="47.5" y1="16.5" x2="44" y2="20" />
            <line x1="20" y1="44" x2="16.5" y2="47.5" />
          </g>
        </g>
      ) : null}

      {showMoon ? (
        <g transform={showCloud ? 'translate(12,-5) scale(0.72)' : ''}>
          <path
            d="M39.5 41.2A14.5 14.5 0 0 1 23 19.6a14.5 14.5 0 1 0 19.4 19.4 14.6 14.6 0 0 1-2.9 2.2Z"
            fill={`url(#${moonGradId})`}
          />
          <circle cx="44" cy="18" r="1.6" fill="#C7D7FF" />
          <circle cx="48" cy="26" r="1.1" fill="#C7D7FF" opacity="0.7" />
        </g>
      ) : null}

      {showCloud && category !== 'atmosphere' ? (
        <path
          d="M19.5 44h24.5a8.5 8.5 0 0 0 1.3-16.9A11.5 11.5 0 0 0 22.8 24a10 10 0 0 0-3.3 20Z"
          fill={`url(#${cloudGradId})`}
        />
      ) : null}

      {category === 'atmosphere' ? (
        <g stroke="#B8CAE3" strokeWidth="3" strokeLinecap="round">
          <path d="M16 26h32" opacity="0.95" />
          <path d="M12 34h40" opacity="0.8" />
          <path d="M18 42h28" opacity="0.65" />
          <path d="M22 50h20" opacity="0.5" />
        </g>
      ) : null}

      {category === 'drizzle' ? (
        <g stroke="#54D6E8" strokeWidth="2.4" strokeLinecap="round">
          <line x1="23" y1="49" x2="21.5" y2="54" />
          <line x1="32" y1="49" x2="30.5" y2="54" />
          <line x1="41" y1="49" x2="39.5" y2="54" />
        </g>
      ) : null}

      {category === 'rain' ? (
        <g stroke="#5796FF" strokeWidth="2.6" strokeLinecap="round">
          <line x1="22" y1="47" x2="19" y2="56" />
          <line x1="32" y1="47" x2="29" y2="56" />
          <line x1="42" y1="47" x2="39" y2="56" />
        </g>
      ) : null}

      {category === 'thunderstorm' ? (
        <g>
          <path
            d="M34 42h-6l-4 9h6l-2 8 9-12h-6l3-5Z"
            fill={`url(#${boltGradId})`}
          />
          <line x1="20" y1="48" x2="18" y2="54" stroke="#5796FF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="44" y1="48" x2="42" y2="54" stroke="#5796FF" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : null}

      {category === 'snow' ? (
        <g fill="#D7EEFF">
          <circle cx="22" cy="51" r="2.2" />
          <circle cx="32" cy="54" r="2.2" />
          <circle cx="42" cy="51" r="2.2" />
          <circle cx="27" cy="48" r="1.6" opacity="0.8" />
          <circle cx="37" cy="48" r="1.6" opacity="0.8" />
        </g>
      ) : null}
    </svg>
  );
}

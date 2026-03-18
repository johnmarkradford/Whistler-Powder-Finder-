import { windDirName } from '../lib/windAnalysis';
import type { WeatherData } from '../hooks/useWeather';

interface WxPanelProps {
  data: WeatherData;
}

interface WxTileProps {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}

function WxTile({ label, value, sub, accent }: WxTileProps) {
  return (
    <div
      className="panel-dark rounded p-2 flex flex-col"
      style={{ borderColor: accent ? `${accent}44` : undefined }}
    >
      <span className="label" style={{ fontSize: '9px' }}>{label}</span>
      <span
        className="font-mono font-bold text-base leading-none mt-1"
        style={{ color: accent || 'var(--text-primary)' }}
      >
        {value}
      </span>
      {sub && <span className="font-mono text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sub}</span>}
    </div>
  );
}

export default function WxPanel({ data }: WxPanelProps) {
  const windLabel = `${Math.round(data.currentWindSpeed)} km/h`;
  const windDirLabel = windDirName(data.currentWindDir);
  const gustLabel = `G${Math.round(data.currentWindGusts)}`;

  const tempColor = data.currentTemp < 0 ? '#38bdf8' : '#f97316';

  return (
    <div className="grid grid-cols-2 gap-1.5">
      <WxTile
        label="TEMPERATURE"
        value={`${data.currentTemp > 0 ? '+' : ''}${data.currentTemp.toFixed(1)}°C`}
        accent={tempColor}
      />
      <WxTile
        label="WIND"
        value={windLabel}
        sub={`${windDirLabel} ${gustLabel}`}
        accent="#38bdf8"
      />
      <WxTile
        label="FREEZING LVL"
        value={`${Math.round(data.currentFreezingLevel / 100) * 100} m`}
        accent="#a78bfa"
      />
      <WxTile
        label="NEW SNOW 24H"
        value={`${data.snowfall24h.toFixed(1)} cm`}
        sub={`48h: ${data.snowfall48h.toFixed(1)} cm`}
        accent="#94a3b8"
      />
    </div>
  );
}

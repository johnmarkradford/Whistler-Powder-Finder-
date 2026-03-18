import { useState } from 'react';
import { ZONES, type Zone } from '../lib/zones';
import DangerBand from './DangerBand';
import ProblemCard from './ProblemCard';
import WxPanel from './WxPanel';
import Meteogram from './Meteogram';
import AIBriefing from './AIBriefing';
import RouteAnalysis from './RouteAnalysis';
import type { ForecastData } from '../hooks/useForecast';
import type { WeatherData } from '../hooks/useWeather';
import type { RouteAnalysis as RouteAnalysisData } from '../hooks/useRouteAnalysis';

interface SidebarProps {
  selectedZone: Zone | null;
  onZoneSelect: (zone: Zone) => void;
  forecast: ForecastData | null;
  forecastLoading: boolean;
  forecastError: string | null;
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  satellite: boolean;
  onSatelliteToggle: () => void;
  showPistes: boolean;
  onPistesToggle: () => void;
  routeAnalysis: RouteAnalysisData | null;
  routeLoading: boolean;
  routeError: string | null;
  onRouteUpload: (file: File) => void;
  onRouteClear: () => void;
}

export default function Sidebar({
  selectedZone,
  onZoneSelect,
  forecast,
  forecastLoading,
  forecastError,
  weather,
  weatherLoading,
  weatherError,
  satellite,
  onSatelliteToggle,
  showPistes,
  onPistesToggle,
  routeAnalysis,
  routeLoading,
  routeError,
  onRouteUpload,
  onRouteClear,
}: SidebarProps) {
  const [tab, setTab] = useState<'hazard' | 'weather' | 'route'>('hazard');

  const whistlerZones = ZONES.filter(z => z.mountain === 'whistler');
  const blackcombZones = ZONES.filter(z => z.mountain === 'blackcomb');

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: 'var(--bg-deep)', borderRight: '1px solid var(--border)' }}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-oswald font-bold tracking-widest text-text-primary" style={{ fontSize: 'clamp(16px, 1.4vw, 22px)' }}>
            WHISTLER BC
          </span>
          <span className="font-mono text-xs" style={{ color: 'var(--accent-b)' }}>CMD</span>
        </div>
        <div className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>
          {new Date().toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' })}
          {' · '}
          <span style={{ color: 'var(--text-muted)' }}>
            {weather ? `${Math.round(weather.currentWindSpeed)} km/h ${windDirNameShort(weather.currentWindDir)}` : '—'}
          </span>
        </div>
      </div>

      {/* Layer toggles */}
      <div className="flex gap-2 px-3 py-2" style={{ borderBottom: '1px solid var(--border)' }}>
        {[
          { label: 'SAT', active: satellite, onClick: onSatelliteToggle },
          { label: 'PISTES', active: showPistes, onClick: onPistesToggle },
        ].map(({ label, active, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            className="flex-1 py-1 rounded text-xs font-oswald tracking-wide uppercase transition-all"
            style={{
              background: active ? 'rgba(56,189,248,0.15)' : 'transparent',
              border: `1px solid ${active ? 'rgba(56,189,248,0.5)' : 'var(--border)'}`,
              color: active ? '#38bdf8' : 'var(--text-dim)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Zone selector */}
      <div className="px-3 py-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="label mb-1.5">TERRAIN ZONES</div>
        <div className="space-y-1.5">
          <div className="label" style={{ fontSize: '9px', color: 'var(--accent-w)', letterSpacing: '0.1em' }}>
            ◈ WHISTLER
          </div>
          <div className="flex flex-wrap gap-1 mb-1">
            {whistlerZones.map(z => (
              <ZoneChip key={z.id} zone={z} selected={selectedZone?.id === z.id} onClick={() => onZoneSelect(z)} accent="var(--accent-w)" />
            ))}
          </div>
          <div className="label" style={{ fontSize: '9px', color: 'var(--accent-b)', letterSpacing: '0.1em' }}>
            ◈ BLACKCOMB
          </div>
          <div className="flex flex-wrap gap-1">
            {blackcombZones.map(z => (
              <ZoneChip key={z.id} zone={z} selected={selectedZone?.id === z.id} onClick={() => onZoneSelect(z)} accent="var(--accent-b)" />
            ))}
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex" style={{ borderBottom: '1px solid var(--border)' }}>
        {(['hazard', 'weather', 'route'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 py-2 text-xs font-oswald tracking-wide uppercase transition-all"
            style={{
              borderBottom: tab === t ? '2px solid #38bdf8' : '2px solid transparent',
              color: tab === t ? '#38bdf8' : 'var(--text-dim)',
            }}
          >
            {t === 'hazard' ? 'HAZARD' : t === 'weather' ? 'WEATHER' : 'ROUTE'}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3" style={{ fontSize: 'clamp(11px, 1vw, 14px)' }}>
        {tab === 'hazard' && (
          <HazardTab
            forecast={forecast}
            loading={forecastLoading}
            error={forecastError}
            weather={weather}
            zone={selectedZone}
          />
        )}
        {tab === 'weather' && (
          <WeatherTab weather={weather} loading={weatherLoading} error={weatherError} />
        )}
        {tab === 'route' && (
          <RouteAnalysis
            analysis={routeAnalysis}
            loading={routeLoading}
            error={routeError}
            onUpload={onRouteUpload}
            onClear={onRouteClear}
          />
        )}
      </div>
    </div>
  );
}

/** Abbreviate zone name to fit in a chip — show first 2 words, max ~12 chars */
function chipLabel(name: string): string {
  const words = name.split(' ');
  if (words.length === 1) return words[0];
  const twoWords = words.slice(0, 2).join(' ');
  return twoWords.length <= 13 ? twoWords : words[0];
}

function ZoneChip({ zone, selected, onClick, accent }: { zone: Zone; selected: boolean; onClick: () => void; accent: string }) {
  return (
    <button
      onClick={onClick}
      title={zone.name}
      className="px-2 py-1 rounded font-mono transition-all"
      style={{
        background: selected ? `${accent}20` : 'rgba(8,14,28,0.5)',
        border: `1px solid ${selected ? accent : 'var(--border)'}`,
        color: selected ? accent : 'var(--text-dim)',
        fontSize: '10px',
        letterSpacing: '0.04em',
        boxShadow: selected ? `0 0 8px ${accent}33` : 'none',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }}
    >
      {chipLabel(zone.name)}
    </button>
  );
}

function HazardTab({
  forecast, loading, error, weather, zone
}: {
  forecast: ForecastData | null;
  loading: boolean;
  error: string | null;
  weather: WeatherData | null;
  zone: Zone | null;
}) {
  if (loading) return <div className="font-mono text-xs animate-pulse" style={{ color: 'var(--text-muted)' }}>FETCHING FORECAST...</div>;
  if (error) return <div className="font-mono text-xs" style={{ color: '#ef4444' }}>ERROR: {error}</div>;
  if (!forecast) return <div className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>SELECT A ZONE</div>;

  return (
    <>
      <DangerBand alp={forecast.dangerAlp} tln={forecast.dangerTln} btl={forecast.dangerBtl} />

      {forecast.problems.length > 0 && (
        <div className="space-y-2">
          <div className="label">AVALANCHE PROBLEMS</div>
          {forecast.problems.map((p, i) => (
            <ProblemCard
              key={i}
              problem={p}
              windFromDeg={weather?.currentWindDir ?? 270}
              windSpeed={weather?.currentWindSpeed ?? 0}
            />
          ))}
        </div>
      )}

      {forecast.highlights && (
        <div className="panel rounded p-3">
          <div className="label mb-1.5">FORECAST HIGHLIGHTS</div>
          <p
            className="font-barlow text-xs leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
            dangerouslySetInnerHTML={{ __html: forecast.highlights }}
          />
        </div>
      )}

      {forecast.travelAdvisory && (
        <div className="rounded p-3" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
          <div className="label mb-1.5" style={{ color: '#ef4444' }}>TRAVEL ADVISORY</div>
          <p className="font-barlow text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {forecast.travelAdvisory}
          </p>
        </div>
      )}

      {zone && weather && (
        <AIBriefing zone={zone} forecast={forecast} weather={weather} />
      )}
    </>
  );
}

function WeatherTab({ weather, loading, error }: { weather: WeatherData | null; loading: boolean; error: string | null }) {
  if (loading) return <div className="font-mono text-xs animate-pulse" style={{ color: 'var(--text-muted)' }}>FETCHING WEATHER...</div>;
  if (error) return <div className="font-mono text-xs" style={{ color: '#ef4444' }}>ERROR: {error}</div>;
  if (!weather) return <div className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>NO DATA</div>;

  return (
    <>
      <WxPanel data={weather} />
      <Meteogram data={weather} />
    </>
  );
}

function windDirNameShort(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

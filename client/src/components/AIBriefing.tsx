import { useState, useCallback } from 'react';
import type { ForecastData } from '../hooks/useForecast';
import type { WeatherData } from '../hooks/useWeather';
import type { Zone } from '../lib/zones';

interface AIBriefingProps {
  zone: Zone;
  forecast: ForecastData;
  weather: WeatherData;
}

export default function AIBriefing({ zone, forecast, weather }: AIBriefingProps) {
  const [briefing, setBriefing] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = {
        zoneName: zone.name,
        dangerAlp: forecast.dangerAlp,
        dangerTln: forecast.dangerTln,
        dangerBtl: forecast.dangerBtl,
        problems: forecast.problems.map(p => ({
          type: p.type,
          aspects: p.aspects,
          elevations: p.elevations,
        })),
        windSpeed: weather.currentWindSpeed,
        windDir: weather.currentWindDir,
        snowfall24h: weather.snowfall24h,
        snowfall48h: weather.snowfall48h,
        freezingLevel: weather.currentFreezingLevel,
      };

      const res = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      const data = await res.json();
      setBriefing(data.briefing);
      setLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate briefing');
    } finally {
      setLoading(false);
    }
  }, [zone, forecast, weather]);

  if (!loaded && !loading) {
    return (
      <div className="panel rounded p-3">
        <div className="label mb-2">AI RISK BRIEFING</div>
        <button
          onClick={generate}
          className="w-full py-2 rounded text-sm font-oswald tracking-wide uppercase transition-colors"
          style={{
            background: 'rgba(56,189,248,0.1)',
            border: '1px solid rgba(56,189,248,0.3)',
            color: '#38bdf8',
          }}
          onMouseEnter={e => {
            (e.target as HTMLButtonElement).style.background = 'rgba(56,189,248,0.2)';
          }}
          onMouseLeave={e => {
            (e.target as HTMLButtonElement).style.background = 'rgba(56,189,248,0.1)';
          }}
        >
          GENERATE BRIEFING FOR {zone.name}
        </button>
      </div>
    );
  }

  return (
    <div className="panel rounded p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="label">AI RISK BRIEFING — {zone.name}</span>
        <button
          onClick={generate}
          className="label hover:text-text-primary transition-colors"
          style={{ fontSize: '9px', cursor: 'pointer' }}
        >
          REFRESH
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-text-muted py-2">
          <span className="font-mono text-xs animate-pulse">GENERATING TACTICAL BRIEFING...</span>
        </div>
      )}

      {error && (
        <div className="font-mono text-xs py-2" style={{ color: '#ef4444' }}>
          ERROR: {error}
        </div>
      )}

      {briefing && !loading && (
        <div
          className="font-barlow text-sm leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
          dangerouslySetInnerHTML={{
            __html: briefing
              .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#f1f5f9">$1</strong>')
              .replace(/\n/g, '<br/>'),
          }}
        />
      )}
    </div>
  );
}

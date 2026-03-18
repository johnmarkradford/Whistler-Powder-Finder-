import { useRef } from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import type { RouteAnalysis as RouteAnalysisData } from '../hooks/useRouteAnalysis';

interface RouteAnalysisProps {
  analysis: RouteAnalysisData | null;
  loading: boolean;
  error: string | null;
  onUpload: (file: File) => void;
  onClear: () => void;
}

const TICK_STYLE = {
  fill: '#475569',
  fontSize: 9,
  fontFamily: 'Space Mono, monospace',
};

function slopeColor(angle: number): string {
  if (angle < 30) return '#22c55e';
  if (angle < 38) return '#f97316';
  return '#ef4444';
}

export default function RouteAnalysis({ analysis, loading, error, onUpload, onClear }: RouteAnalysisProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  if (!analysis && !loading) {
    return (
      <div className="panel rounded p-3">
        <div className="label mb-2">GPX ROUTE ANALYSIS</div>
        <p className="font-barlow text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
          Upload a GPX file to analyse slope angles, aspects, and wind loading along your route.
        </p>
        <button
          onClick={() => fileRef.current?.click()}
          className="w-full py-2 rounded text-sm font-oswald tracking-wide uppercase"
          style={{
            background: 'rgba(167,139,250,0.1)',
            border: '1px solid rgba(167,139,250,0.3)',
            color: '#a78bfa',
          }}
        >
          UPLOAD GPX FILE
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".gpx"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = '';
          }}
        />
        {error && (
          <div className="font-mono text-xs mt-2" style={{ color: '#ef4444' }}>ERROR: {error}</div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="panel rounded p-3">
        <div className="label mb-2">GPX ROUTE ANALYSIS</div>
        <div className="font-mono text-xs animate-pulse" style={{ color: 'var(--text-muted)' }}>
          ANALYSING ROUTE...
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  const chartData = analysis.points.filter((_, i) => i % 5 === 0).map(p => ({
    dist: (p.distance / 1000).toFixed(2),
    elev: Math.round(p.elevation),
    slope: Math.round(p.slopeAngle),
  }));

  return (
    <div className="panel rounded p-3 space-y-3">
      <div className="flex items-center justify-between">
        <span className="label">ROUTE ANALYSIS</span>
        <button
          onClick={onClear}
          className="label hover:text-text-primary"
          style={{ fontSize: '9px', cursor: 'pointer' }}
        >
          CLEAR
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { label: 'DISTANCE', value: `${(analysis.totalDistance / 1000).toFixed(1)} km` },
          { label: 'ELEV GAIN', value: `+${Math.round(analysis.elevGain)} m` },
          { label: 'MAX SLOPE', value: `${analysis.maxSlope.toFixed(0)}°`, accent: slopeColor(analysis.maxSlope) },
          { label: 'LOADED %', value: `${analysis.loadedPercent.toFixed(0)}%`, accent: analysis.loadedPercent > 50 ? '#ef4444' : '#94a3b8' },
        ].map(({ label, value, accent }) => (
          <div key={label} className="panel-dark rounded p-2">
            <div className="label" style={{ fontSize: '9px' }}>{label}</div>
            <div className="font-mono text-sm font-bold" style={{ color: accent || 'var(--text-primary)' }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Elevation / slope profile */}
      <div>
        <div className="label mb-1" style={{ fontSize: '9px' }}>ELEVATION PROFILE</div>
        <ResponsiveContainer width="100%" height={80}>
          <ComposedChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: -10 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="#0f2040" vertical={false} />
            <XAxis dataKey="dist" tick={TICK_STYLE} tickLine={false} axisLine={false} unit="km" />
            <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} width={36} unit="m" />
            <Tooltip
              contentStyle={{
                background: '#080e1c', border: '1px solid #0f2040', borderRadius: 4,
                fontSize: 10, fontFamily: 'Space Mono, monospace', color: '#f1f5f9',
              }}
            />
            <Area type="monotone" dataKey="elev" stroke="#a78bfa" fill="rgba(167,139,250,0.15)" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div>
        <div className="label mb-1" style={{ fontSize: '9px' }}>SLOPE ANGLE</div>
        <ResponsiveContainer width="100%" height={60}>
          <ComposedChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: -10 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="#0f2040" vertical={false} />
            <XAxis dataKey="dist" tick={TICK_STYLE} tickLine={false} axisLine={false} unit="km" />
            <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} width={28} unit="°" />
            <ReferenceLine y={30} stroke="#f97316" strokeDasharray="3 3" strokeOpacity={0.6} />
            <ReferenceLine y={38} stroke="#ef4444" strokeDasharray="3 3" strokeOpacity={0.6} />
            <Line type="monotone" dataKey="slope" stroke="#f97316" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {analysis.loadedPercent > 40 && (
        <div
          className="rounded p-2 font-barlow text-xs"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}
        >
          ⚠ {analysis.loadedPercent.toFixed(0)}% of steep terrain on your route is wind-loaded.
          Exercise caution on lee aspects.
        </div>
      )}
    </div>
  );
}

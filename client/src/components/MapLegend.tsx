interface MapLegendProps {
  zoneOpacity: number;
  onOpacityChange: (v: number) => void;
}

const DANGER_LEVELS = [
  { level: 1, label: 'LOW',          color: '#16a34a' },
  { level: 2, label: 'MODERATE',     color: '#ca8a04' },
  { level: 3, label: 'CONSIDERABLE', color: '#ea580c' },
  { level: 4, label: 'HIGH',         color: '#dc2626' },
  { level: 5, label: 'EXTREME',      color: '#7f1d1d' },
];

export default function MapLegend({ zoneOpacity, onOpacityChange }: MapLegendProps) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '44px',
        left: '12px',
        zIndex: 10,
        background: 'rgba(4,8,15,0.88)',
        border: '1px solid rgba(15,32,64,0.9)',
        borderRadius: '6px',
        padding: '10px 12px',
        minWidth: '152px',
        backdropFilter: 'blur(6px)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* Title */}
      <div
        style={{
          fontFamily: 'Oswald, sans-serif',
          fontSize: '9px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: '#475569',
          marginBottom: '7px',
        }}
      >
        ZONE DANGER
      </div>

      {/* Danger scale */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '10px' }}>
        {DANGER_LEVELS.map(({ level, label, color }) => (
          <div key={level} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '3px',
                background: color,
                opacity: Math.max(zoneOpacity + 0.2, 0.55),
                flexShrink: 0,
                border: `1px solid ${color}`,
              }}
            />
            <span
              style={{
                fontFamily: 'Oswald, sans-serif',
                fontSize: '9px',
                letterSpacing: '0.08em',
                color: color,
              }}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Mountain key */}
      <div
        style={{
          fontFamily: 'Oswald, sans-serif',
          fontSize: '9px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: '#475569',
          marginBottom: '5px',
        }}
      >
        MOUNTAIN
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <div style={{ width: '12px', height: '2px', background: '#38bdf8', borderRadius: '1px', flexShrink: 0 }} />
          <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: '9px', color: '#38bdf8', letterSpacing: '0.06em' }}>WHISTLER</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <div style={{ width: '12px', height: '2px', background: '#a78bfa', borderRadius: '1px', flexShrink: 0 }} />
          <span style={{ fontFamily: 'Oswald, sans-serif', fontSize: '9px', color: '#a78bfa', letterSpacing: '0.06em' }}>BLACKCOMB</span>
        </div>
      </div>

      {/* Transparency slider */}
      <div
        style={{
          fontFamily: 'Oswald, sans-serif',
          fontSize: '9px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: '#475569',
          marginBottom: '5px',
        }}
      >
        OPACITY — {Math.round(zoneOpacity * 100)}%
      </div>
      <input
        type="range"
        min={0}
        max={0.7}
        step={0.05}
        value={zoneOpacity}
        onChange={e => onOpacityChange(parseFloat(e.target.value))}
        style={{
          width: '100%',
          accentColor: '#38bdf8',
          cursor: 'pointer',
          height: '3px',
        }}
      />
    </div>
  );
}

import { ASPECTS_8, analyzeLoad } from '../lib/windAnalysis';

interface AspectRoseProps {
  windFromDeg: number;
  windSpeed: number;
  activeAspects?: string[];  // from avalanche problem — e.g. ['N','NE','E']
  size?: number;
}

export default function AspectRose({ windFromDeg, windSpeed, activeAspects, size = 80 }: AspectRoseProps) {
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.42;
  const innerR = size * 0.18;
  const labelR = size * 0.48;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {ASPECTS_8.map((asp, i) => {
        const startDeg = asp.deg - 22.5;
        const endDeg = asp.deg + 22.5;
        const startRad = ((startDeg - 90) * Math.PI) / 180;
        const endRad = ((endDeg - 90) * Math.PI) / 180;

        const x1 = cx + outerR * Math.cos(startRad);
        const y1 = cy + outerR * Math.sin(startRad);
        const x2 = cx + outerR * Math.cos(endRad);
        const y2 = cy + outerR * Math.sin(endRad);
        const x3 = cx + innerR * Math.cos(endRad);
        const y3 = cy + innerR * Math.sin(endRad);
        const x4 = cx + innerR * Math.cos(startRad);
        const y4 = cy + innerR * Math.sin(startRad);

        const { color } = analyzeLoad(asp.deg, windFromDeg, windSpeed);
        const isActive = !activeAspects || activeAspects.includes(asp.label);
        const opacity = isActive ? 0.85 : 0.15;

        // Label position
        const labelRad = ((asp.deg - 90) * Math.PI) / 180;
        const lx = cx + labelR * Math.cos(labelRad);
        const ly = cy + labelR * Math.sin(labelRad);

        return (
          <g key={asp.label}>
            <path
              d={`M ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`}
              fill={color}
              opacity={opacity}
              stroke="rgba(4,8,15,0.5)"
              strokeWidth={0.5}
            />
            {i % 2 === 0 && (
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={size * 0.1}
                fill="#94a3b8"
                fontFamily="Space Mono, monospace"
                fontWeight="bold"
              >
                {asp.label}
              </text>
            )}
          </g>
        );
      })}
      {/* Wind direction arrow */}
      <WindArrow cx={cx} cy={cy} r={innerR * 0.7} fromDeg={windFromDeg} size={size} />
    </svg>
  );
}

function WindArrow({ cx, cy, r, fromDeg, size }: { cx: number; cy: number; r: number; fromDeg: number; size: number }) {
  // Arrow points FROM wind direction (arrow head points in direction wind is going)
  const toDeg = (fromDeg + 180) % 360;
  const toRad = ((toDeg - 90) * Math.PI) / 180;
  const tipX = cx + r * Math.cos(toRad);
  const tipY = cy + r * Math.sin(toRad);
  const fromRad = ((fromDeg - 90) * Math.PI) / 180;
  const tailX = cx + r * 0.8 * Math.cos(fromRad);
  const tailY = cy + r * 0.8 * Math.sin(fromRad);

  return (
    <g>
      <line x1={tailX} y1={tailY} x2={tipX} y2={tipY} stroke="#38bdf8" strokeWidth={size * 0.03} strokeLinecap="round" />
      {/* Arrow head */}
      <circle cx={tipX} cy={tipY} r={size * 0.04} fill="#38bdf8" />
    </g>
  );
}

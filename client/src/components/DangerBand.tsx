import { DANGER_COLORS, DANGER_LABELS } from '../lib/constants';

interface DangerBandProps {
  alp: number;
  tln: number;
  btl: number;
}

const ELEVATION_LABELS = ['ALPINE', 'TREELINE', 'BELOW TL'];

export default function DangerBand({ alp, tln, btl }: DangerBandProps) {
  const levels = [alp, tln, btl];
  const labels = ELEVATION_LABELS;

  return (
    <div className="flex gap-1 w-full">
      {levels.map((level, i) => (
        <div
          key={labels[i]}
          className="flex-1 flex flex-col items-center py-2 px-1 rounded"
          style={{
            background: level ? `${DANGER_COLORS[level]}22` : 'rgba(15,32,64,0.4)',
            border: `1px solid ${level ? DANGER_COLORS[level] + '55' : '#0f2040'}`,
          }}
        >
          <span
            className="font-oswald text-lg font-bold leading-none"
            style={{ color: DANGER_COLORS[level] || '#475569' }}
          >
            {level || '?'}
          </span>
          <span
            className="font-oswald text-xs mt-0.5 leading-none"
            style={{ color: DANGER_COLORS[level] || '#475569' }}
          >
            {DANGER_LABELS[level] || 'N/A'}
          </span>
          <span className="label mt-1 text-center leading-none" style={{ fontSize: '9px' }}>
            {labels[i]}
          </span>
        </div>
      ))}
    </div>
  );
}

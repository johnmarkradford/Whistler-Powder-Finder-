import AspectRose from './AspectRose';
import type { AvalancheProblem } from '../hooks/useForecast';

interface ProblemCardProps {
  problem: AvalancheProblem;
  windFromDeg: number;
  windSpeed: number;
}

const PROBLEM_ICONS: Record<string, string> = {
  'Wind Slab': '🌬',
  'Storm Slab': '❄',
  'Persistent Slab': '⚠',
  'Deep Persistent Slab': '⚡',
  'Wet Slab': '💧',
  'Loose Wet': '💧',
  'Loose Dry': '❄',
  'Cornice': '🏔',
  'Glide': '📐',
};

export default function ProblemCard({ problem, windFromDeg, windSpeed }: ProblemCardProps) {
  const icon = PROBLEM_ICONS[problem.type] || '⚠';

  return (
    <div className="panel rounded p-3 flex gap-3 items-start">
      <div className="flex-shrink-0">
        <AspectRose
          windFromDeg={windFromDeg}
          windSpeed={windSpeed}
          activeAspects={problem.aspects.length > 0 ? problem.aspects : undefined}
          size={72}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-base">{icon}</span>
          <span className="font-oswald font-bold text-sm text-text-primary tracking-wide uppercase">
            {problem.type}
          </span>
        </div>
        {problem.elevations.length > 0 && (
          <div className="flex gap-1 mb-1 flex-wrap">
            {problem.elevations.map(el => (
              <span
                key={el}
                className="font-mono text-xs px-1.5 py-0.5 rounded"
                style={{ background: '#0f2040', color: '#94a3b8', fontSize: '10px' }}
              >
                {el}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2 flex-wrap mt-1">
          {problem.likelihood && (
            <div>
              <span className="label" style={{ fontSize: '9px' }}>LIKELIHOOD</span>
              <div className="font-mono text-xs text-text-primary">{problem.likelihood}</div>
            </div>
          )}
          {problem.size && (
            <div>
              <span className="label" style={{ fontSize: '9px' }}>SIZE</span>
              <div className="font-mono text-xs text-text-primary">{problem.size}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

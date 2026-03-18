/**
 * Wind loading analysis for backcountry terrain.
 * All direction values are degrees from true north (0=N, 90=E, 180=S, 270=W).
 * windFromDeg = direction wind is coming FROM (meteorological convention).
 */

export type LoadCategory =
  | 'primary_loaded'
  | 'loaded'
  | 'cross_loaded'
  | 'scoured'
  | 'heavily_scoured';

export interface LoadResult {
  factor: number;
  category: LoadCategory;
  color: string;
  label: string;
}

/**
 * Compute load factor for a given aspect given wind direction and speed.
 * Returns -1 (fully scoured/windward) to +1 (fully loaded/lee).
 */
export function loadFactor(aspectDeg: number, windFromDeg: number, windSpeed: number): number {
  const lee = (windFromDeg + 180) % 360;
  let diff = Math.abs(aspectDeg - lee);
  if (diff > 180) diff = 360 - diff;
  return Math.cos((diff * Math.PI) / 180) * Math.min(1, windSpeed / 65);
}

/**
 * Full load analysis with category and colour.
 */
export function analyzeLoad(aspectDeg: number, windFromDeg: number, windSpeed: number): LoadResult {
  const lf = loadFactor(aspectDeg, windFromDeg, windSpeed);

  if (lf > 0.55) {
    return { factor: lf, category: 'primary_loaded', color: '#ef4444', label: 'PRIMARY LOADED' };
  } else if (lf > 0.2) {
    return { factor: lf, category: 'loaded', color: '#f97316', label: 'LOADED' };
  } else if (lf > -0.2) {
    return { factor: lf, category: 'cross_loaded', color: '#94a3b8', label: 'CROSS-LOADED' };
  } else if (lf > -0.55) {
    return { factor: lf, category: 'scoured', color: '#a0714a', label: 'SCOURED' };
  } else {
    return { factor: lf, category: 'heavily_scoured', color: '#38bdf8', label: 'HEAVILY SCOURED' };
  }
}

/**
 * Get the 8 compass aspect directions and their load factors.
 * Used by AspectRose component.
 */
export const ASPECTS_8 = [
  { label: 'N',  deg: 0   },
  { label: 'NE', deg: 45  },
  { label: 'E',  deg: 90  },
  { label: 'SE', deg: 135 },
  { label: 'S',  deg: 180 },
  { label: 'SW', deg: 225 },
  { label: 'W',  deg: 270 },
  { label: 'NW', deg: 315 },
];

/**
 * Convert wind direction degrees to cardinal name.
 */
export function windDirName(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
}

/**
 * Lee direction (where snow deposits) given wind FROM direction.
 */
export function leeDirection(windFromDeg: number): number {
  return (windFromDeg + 180) % 360;
}

/**
 * Interpolate between scour/load colour based on load factor.
 * Used for per-vertex terrain colouring.
 */
export function loadColor(lf: number): [number, number, number] {
  if (lf > 0.55) return [0.94, 0.27, 0.27];    // red — primary loaded
  if (lf > 0.2)  return [0.98, 0.45, 0.09];    // orange — loaded
  if (lf > -0.2) return [0.58, 0.64, 0.73];    // neutral grey
  if (lf > -0.55) return [0.63, 0.44, 0.29];   // brown — scoured
  return [0.22, 0.74, 0.98];                    // cyan — heavily scoured
}

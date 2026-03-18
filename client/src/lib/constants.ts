export const DANGER_COLORS = ['', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#7f1d1d'];
export const DANGER_LABELS = ['', 'LOW', 'MODERATE', 'CONSIDERABLE', 'HIGH', 'EXTREME'];
export const DANGER_BG = ['', 'rgba(22,163,74,0.15)', 'rgba(202,138,4,0.15)', 'rgba(234,88,12,0.15)', 'rgba(220,38,38,0.15)', 'rgba(127,29,29,0.25)'];

export function parseDangerLevel(raw: string | number | undefined | null): number {
  if (!raw) return 0;
  if (typeof raw === 'number') return Math.min(5, Math.max(0, raw));
  // Handle "3:Considerable" format or plain "Considerable"
  const numMatch = String(raw).match(/^(\d)/);
  if (numMatch) return parseInt(numMatch[1], 10);
  const nameMap: Record<string, number> = {
    'no rating': 0,
    'low': 1,
    'moderate': 2,
    'considerable': 3,
    'high': 4,
    'extreme': 5,
  };
  return nameMap[String(raw).toLowerCase()] ?? 0;
}

export const API_BASE = '/api';

export const AVCAN_FORECAST_URL = (lat: number, lng: number) =>
  `${API_BASE}/forecast?lat=${lat}&lng=${lng}`;

export const WEATHER_URL = (lat: number, lng: number) =>
  `${API_BASE}/weather?lat=${lat}&lng=${lng}`;

export const AI_BRIEFING_URL = `${API_BASE}/briefing`;

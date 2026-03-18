import { useState, useEffect, useCallback } from 'react';
import { parseDangerLevel } from '../lib/constants';

export interface AvalancheProblem {
  type: string;
  aspects: string[];
  elevations: string[];
  likelihood: string;
  size: string;
  discussionUrl?: string;
}

export interface ForecastData {
  dangerAlp: number;
  dangerTln: number;
  dangerBtl: number;
  problems: AvalancheProblem[];
  highlights: string;
  travelAdvisory: string;
  issuedAt: string;
  validUntil: string;
  raw: unknown;
}

export interface ForecastState {
  data: ForecastData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

function parseForecast(raw: unknown): ForecastData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = raw as any;

  // Danger ratings — handle multiple shapes from the API
  const dr = r?.dangerRatings?.[0]?.dangerRating ?? r?.dangerRatings?.[0] ?? {};
  const dangerAlp = parseDangerLevel(dr.alp ?? dr.alpine ?? dr.Alpine);
  const dangerTln = parseDangerLevel(dr.tln ?? dr.treeline ?? dr.Treeline);
  const dangerBtl = parseDangerLevel(dr.btl ?? dr.belowTreeline ?? dr.BelowTreeline);

  const problems: AvalancheProblem[] = (r?.avalancheProblems ?? []).map((p: unknown) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prob = p as any;
    return {
      type: prob.type ?? prob.problemType ?? 'Unknown',
      aspects: prob.aspects ?? prob.avalancheAspects ?? [],
      elevations: prob.elevations ?? prob.elevationBandTrigger ?? [],
      likelihood: prob.likelihood ?? '',
      size: prob.size ?? prob.expectedAvalancheSize ?? '',
    };
  });

  return {
    dangerAlp,
    dangerTln,
    dangerBtl,
    problems,
    highlights: r?.highlights ?? r?.summaryHtml ?? '',
    travelAdvisory: r?.travelAdvisory?.en ?? r?.travelAdvisory ?? '',
    issuedAt: r?.issuedAt ?? r?.dateIssued ?? '',
    validUntil: r?.validUntil ?? r?.validTill ?? '',
    raw,
  };
}

export function useForecast(lat: number, lng: number): ForecastState {
  const [data, setData] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch_ = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/forecast?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      setData(parseForecast(raw));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load forecast');
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    fetch_();
  }, [fetch_]);

  return { data, loading, error, refresh: fetch_ };
}

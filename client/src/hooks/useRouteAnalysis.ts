import { useState, useCallback } from 'react';
// @ts-ignore — togeojson has no complete TS definitions
import { gpx } from '@tmcw/togeojson';
import type { Feature, LineString, FeatureCollection } from 'geojson';
import { loadFactor } from '../lib/windAnalysis';

export interface RoutePoint {
  lng: number;
  lat: number;
  elevation: number;
  distance: number;      // cumulative metres from start
  slopeAngle: number;    // degrees
  aspectDeg: number;     // 0–360
  windLoadFactor: number;
}

export interface RouteAnalysis {
  points: RoutePoint[];
  totalDistance: number; // metres
  elevGain: number;
  elevLoss: number;
  maxSlope: number;
  avgSlope: number;
  loadedPercent: number; // % of route on Considerable+ loaded aspects
  geoJson: FeatureCollection;
}

export interface RouteState {
  analysis: RouteAnalysis | null;
  loading: boolean;
  error: string | null;
  parseGpx: (file: File, windFromDeg: number, windSpeed: number) => void;
  clear: () => void;
}

/** Convert degrees to radians */
const toRad = (d: number) => (d * Math.PI) / 180;

/** Haversine distance in metres */
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Compute aspect bearing from two consecutive lat/lng points */
function bearingBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLng = toRad(lng2 - lng1);
  const lat1R = toRad(lat1);
  const lat2R = toRad(lat2);
  const x = Math.cos(lat2R) * Math.sin(dLng);
  const y = Math.cos(lat1R) * Math.sin(lat2R) - Math.sin(lat1R) * Math.cos(lat2R) * Math.cos(dLng);
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
}

function analyzeRoute(coords: number[][], windFromDeg: number, windSpeed: number): RouteAnalysis {
  const points: RoutePoint[] = [];
  let dist = 0;

  for (let i = 0; i < coords.length; i++) {
    const [lng, lat, elevation = 0] = coords[i];
    if (i > 0) {
      dist += haversine(coords[i - 1][1], coords[i - 1][0], lat, lng);
    }

    let slopeAngle = 0;
    let aspectDeg = 0;

    if (i > 0) {
      const [pLng, pLat, pElev = 0] = coords[i - 1];
      const hDist = haversine(pLat, pLng, lat, lng);
      const rise = elevation - pElev;
      slopeAngle = hDist > 0 ? (Math.atan(Math.abs(rise) / hDist) * 180) / Math.PI : 0;
      aspectDeg = bearingBetween(pLat, pLng, lat, lng);
    }

    const lf = loadFactor(aspectDeg, windFromDeg, windSpeed);
    points.push({ lng, lat, elevation, distance: dist, slopeAngle, aspectDeg, windLoadFactor: lf });
  }

  const elevations = points.map(p => p.elevation);
  const elevGain = points.reduce((acc, p, i) => {
    if (i === 0) return acc;
    const diff = p.elevation - points[i - 1].elevation;
    return acc + (diff > 0 ? diff : 0);
  }, 0);
  const elevLoss = points.reduce((acc, p, i) => {
    if (i === 0) return acc;
    const diff = p.elevation - points[i - 1].elevation;
    return acc + (diff < 0 ? Math.abs(diff) : 0);
  }, 0);

  const loaded = points.filter(p => p.slopeAngle >= 30 && p.windLoadFactor > 0.2);
  const steepTotal = points.filter(p => p.slopeAngle >= 30).length;
  const loadedPercent = steepTotal > 0 ? (loaded.length / steepTotal) * 100 : 0;

  const slopes = points.map(p => p.slopeAngle);

  return {
    points,
    totalDistance: dist,
    elevGain,
    elevLoss,
    maxSlope: Math.max(...slopes),
    avgSlope: slopes.reduce((a, b) => a + b, 0) / slopes.length,
    loadedPercent,
    geoJson: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: { name: 'Route' },
        } as Feature<LineString>,
      ],
    },
  };
}

export function useRouteAnalysis(): RouteState {
  const [analysis, setAnalysis] = useState<RouteAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseGpx = useCallback((file: File, windFromDeg: number, windSpeed: number) => {
    setLoading(true);
    setError(null);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parser = new DOMParser();
        const xml = parser.parseFromString(text, 'application/xml');
        const geoJson = gpx(xml);
        const features = geoJson.features as Feature[];
        const lineFeature = features.find(f => f.geometry.type === 'LineString') as Feature<LineString> | undefined;

        if (!lineFeature) {
          throw new Error('No route track found in GPX file');
        }

        const coords = lineFeature.geometry.coordinates;
        const result = analyzeRoute(coords, windFromDeg, windSpeed);
        setAnalysis(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to parse GPX file');
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError('Failed to read file');
      setLoading(false);
    };

    reader.readAsText(file);
  }, []);

  const clear = useCallback(() => {
    setAnalysis(null);
    setError(null);
  }, []);

  return { analysis, loading, error, parseGpx, clear };
}

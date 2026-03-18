import { useState, useEffect, useCallback } from 'react';

export interface HourlyWeather {
  time: string[];
  temperature_2m: number[];
  snowfall: number[];
  wind_speed_10m: number[];
  wind_direction_10m: number[];
  wind_gusts_10m: number[];
  freezing_level_height: number[];
}

export interface DailyWeather {
  time: string[];
  snowfall_sum: number[];
}

export interface WeatherData {
  hourly: HourlyWeather;
  daily: DailyWeather;
  // Derived convenience values at most recent hour
  currentTemp: number;
  currentWindSpeed: number;
  currentWindDir: number;
  currentWindGusts: number;
  currentFreezingLevel: number;
  snowfall24h: number;
  snowfall48h: number;
  snowfall72h: number;
  raw: unknown;
}

export interface WeatherState {
  data: WeatherData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

function parseWeather(raw: unknown): WeatherData {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = raw as any;
  const hourly: HourlyWeather = r.hourly ?? {};
  const daily: DailyWeather = r.daily ?? {};

  // Find current hour index
  const now = new Date();
  const times: string[] = hourly.time ?? [];
  let currentIdx = times.length - 1;
  for (let i = 0; i < times.length; i++) {
    if (new Date(times[i]) >= now) {
      currentIdx = Math.max(0, i - 1);
      break;
    }
  }

  const currentTemp = hourly.temperature_2m?.[currentIdx] ?? 0;
  const currentWindSpeed = hourly.wind_speed_10m?.[currentIdx] ?? 0;
  const currentWindDir = hourly.wind_direction_10m?.[currentIdx] ?? 0;
  const currentWindGusts = hourly.wind_gusts_10m?.[currentIdx] ?? 0;
  const currentFreezingLevel = hourly.freezing_level_height?.[currentIdx] ?? 0;

  // Snowfall sums from daily (past 1, 2, 3 days)
  const dailySnow: number[] = daily.snowfall_sum ?? [];
  const snowfall24h = dailySnow[dailySnow.length - 1] ?? 0;
  const snowfall48h = (dailySnow[dailySnow.length - 1] ?? 0) + (dailySnow[dailySnow.length - 2] ?? 0);
  const snowfall72h = dailySnow.slice(-3).reduce((a, b) => a + b, 0);

  return {
    hourly,
    daily,
    currentTemp,
    currentWindSpeed,
    currentWindDir,
    currentWindGusts,
    currentFreezingLevel,
    snowfall24h,
    snowfall48h,
    snowfall72h,
    raw,
  };
}

export function useWeather(lat: number, lng: number): WeatherState {
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch_ = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      setData(parseWeather(raw));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load weather');
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    fetch_();
  }, [fetch_]);

  return { data, loading, error, refresh: fetch_ };
}

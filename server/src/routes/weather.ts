import { Router, Request, Response } from 'express';
import { cacheGet, cacheSet } from '../cache';

const router = Router();
const TTL = 1800; // 30 minutes

router.get('/', async (req: Request, res: Response) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    res.status(400).json({ error: 'lat and lng are required' });
    return;
  }

  const cacheKey = `weather:${lat}:${lng}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      hourly: 'temperature_2m,snowfall,wind_speed_10m,wind_direction_10m,wind_gusts_10m,freezing_level_height',
      daily: 'snowfall_sum',
      past_days: '1',
      forecast_days: '3',
      timezone: 'America/Vancouver',
      models: 'gem_seamless',
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;
    const response = await fetch(url);

    if (!response.ok) {
      res.status(response.status).json({ error: `Open-Meteo API error: ${response.status}` });
      return;
    }

    const data = await response.json();
    cacheSet(cacheKey, data, TTL);
    res.json(data);
  } catch (err) {
    console.error('Weather fetch error:', err);
    res.status(502).json({ error: 'Failed to fetch weather data' });
  }
});

export default router;

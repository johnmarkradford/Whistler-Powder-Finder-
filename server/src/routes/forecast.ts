import { Router, Request, Response } from 'express';
import { cacheGet, cacheSet } from '../cache';

const router = Router();
const TTL = 3600; // 1 hour

router.get('/', async (req: Request, res: Response) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    res.status(400).json({ error: 'lat and lng are required' });
    return;
  }

  const cacheKey = `forecast:${lat}:${lng}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  try {
    const url = `https://api.avalanche.ca/forecasts/en/products/point?lat=${lat}&long=${lng}`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `Avalanche Canada API error: ${response.status}` });
      return;
    }

    const data = await response.json();
    cacheSet(cacheKey, data, TTL);
    res.json(data);
  } catch (err) {
    console.error('Forecast fetch error:', err);
    res.status(502).json({ error: 'Failed to fetch avalanche forecast' });
  }
});

export default router;

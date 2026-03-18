import { Router, Request, Response } from 'express';
import { cacheGet, cacheSet } from '../cache';

const router = Router();

// Terrain tiles cache forever (elevation doesn't change)
const TERRAIN_TTL = 365 * 24 * 3600;
// Satellite imagery cache 24h
const SATELLITE_TTL = 24 * 3600;

async function fetchTileBuffer(url: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') ?? 'image/png';
    const arrayBuffer = await response.arrayBuffer();
    return { buffer: Buffer.from(arrayBuffer), contentType };
  } catch {
    return null;
  }
}

// GET /api/tiles/terrain/:z/:x/:y — proxy AWS terrarium tiles
router.get('/terrain/:z/:x/:y', async (req: Request, res: Response) => {
  const { z, x, y } = req.params;
  const cacheKey = `terrain:${z}:${x}:${y}`;

  const cached = cacheGet<string>(cacheKey);
  if (cached) {
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=31536000');
    res.send(Buffer.from(cached, 'base64'));
    return;
  }

  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  const result = await fetchTileBuffer(url);

  if (!result) {
    res.status(502).send('Tile fetch failed');
    return;
  }

  cacheSet(cacheKey, result.buffer.toString('base64'), TERRAIN_TTL);
  res.set('Content-Type', result.contentType);
  res.set('Cache-Control', 'public, max-age=31536000');
  res.send(result.buffer);
});

// GET /api/tiles/satellite/:z/:y/:x — proxy ESRI World Imagery (note y/x order!)
router.get('/satellite/:z/:y/:x', async (req: Request, res: Response) => {
  const { z, y, x } = req.params;
  const cacheKey = `satellite:${z}:${y}:${x}`;

  const cached = cacheGet<string>(cacheKey);
  if (cached) {
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(cached, 'base64'));
    return;
  }

  // ESRI uses z/row/col = z/y/x
  const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  const result = await fetchTileBuffer(url);

  if (!result) {
    res.status(502).send('Tile fetch failed');
    return;
  }

  cacheSet(cacheKey, result.buffer.toString('base64'), SATELLITE_TTL);
  res.set('Content-Type', result.contentType);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(result.buffer);
});

export default router;

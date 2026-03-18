import { Router, Request, Response } from 'express';
import { cacheGet, cacheSet } from '../cache';

const router = Router();
const TTL = 1800; // 30 minutes

interface BriefingRequest {
  zoneName: string;
  dangerAlp: number;
  dangerTln: number;
  dangerBtl: number;
  problems: Array<{ type: string; aspects: string[]; elevations: string[] }>;
  windSpeed: number;
  windDir: number;
  snowfall24h: number;
  snowfall48h: number;
  freezingLevel: number;
}

router.post('/', async (req: Request, res: Response) => {
  const body: BriefingRequest = req.body;

  if (!body.zoneName) {
    res.status(400).json({ error: 'zoneName is required' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'AI briefing not configured — set ANTHROPIC_API_KEY' });
    return;
  }

  const cacheKey = `briefing:${body.zoneName}:${body.dangerAlp}:${body.dangerTln}:${body.windDir}:${Math.round(body.windSpeed / 10)}`;
  const cached = cacheGet<string>(cacheKey);
  if (cached) {
    res.json({ briefing: cached });
    return;
  }

  const dangerLabels = ['', 'Low', 'Moderate', 'Considerable', 'High', 'Extreme'];
  const leeDir = (body.windDir + 180) % 360;
  const dirName = (d: number) => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(d / 45) % 8];
  };

  const problemText = body.problems.map(p =>
    `${p.type} on ${p.aspects.join('/')} aspects at ${p.elevations.join('/')}`
  ).join('; ');

  const prompt = `You are a backcountry avalanche guide briefing a skier before entering ${body.zoneName} at Whistler Blackcomb.

Current conditions:
- Alpine danger: ${dangerLabels[body.dangerAlp] ?? body.dangerAlp}
- Treeline danger: ${dangerLabels[body.dangerTln] ?? body.dangerTln}
- Below treeline: ${dangerLabels[body.dangerBtl] ?? body.dangerBtl}
- Avalanche problems: ${problemText || 'None reported'}
- Wind: ${body.windSpeed} km/h from ${dirName(body.windDir)} — lee loading on ${dirName(leeDir)}-facing terrain
- New snow last 24h: ${body.snowfall24h} cm
- New snow last 48h: ${body.snowfall48h} cm
- Freezing level: ${body.freezingLevel} m

Give a concise, direct zone-specific risk briefing in 4–6 sentences covering: primary hazard, critical terrain to avoid, any safe travel windows or aspects, and key watch-outs given the specific wind loading pattern. Keep it tactical — this person is about to drop in. End with a single bold go/no-go rule for ${body.zoneName} today.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      res.status(502).json({ error: `Anthropic API error: ${response.status}`, detail: errText });
      return;
    }

    const data = await response.json() as { content: Array<{ text: string }> };
    const briefing = data.content[0]?.text ?? '';
    cacheSet(cacheKey, briefing, TTL);
    res.json({ briefing });
  } catch (err) {
    console.error('AI briefing error:', err);
    res.status(502).json({ error: 'Failed to generate AI briefing' });
  }
});

export default router;

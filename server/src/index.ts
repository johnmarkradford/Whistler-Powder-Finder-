import express from 'express';
import cors from 'cors';
import forecastRouter from './routes/forecast';
import weatherRouter from './routes/weather';
import tilesRouter from './routes/tiles';
import briefingRouter from './routes/briefing';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'] }));
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() });
});

// API routes
app.use('/api/forecast', forecastRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/tiles', tilesRouter);
app.use('/api/briefing', briefingRouter);

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});

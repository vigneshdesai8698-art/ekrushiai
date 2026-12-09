import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { getDatabaseMode, initSchema } from './db/database.js';
import { seedDemoData } from './db/seed.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import marketRoutes from './routes/markets.js';
import cropRoutes from './routes/crops.js';
import buyerRoutes from './routes/buyers.js';
import fpoRoutes from './routes/fpos.js';
import orderRoutes from './routes/orders.js';
import notificationRoutes from './routes/notifications.js';
import aiRoutes from './routes/ai.js';

initSchema();
seedDemoData();

export function createApp() {
  const app = express();
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : [env.corsOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'MANDISETU Backend API',
      databaseMode: getDatabaseMode(),
      geminiConfigured: Boolean(env.geminiApiKey),
      dataGovConfigured: Boolean(env.dataGovApiKey),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/markets', marketRoutes);
  app.use('/api/crops', cropRoutes);
  app.use('/api/buyers', buyerRoutes);
  app.use('/api/fpos', fpoRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/ai', aiRoutes);

  return app;
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isDirectRun) {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `[MANDISETU] API server running on http://localhost:${env.port} (DB: ${getDatabaseMode()}, Gemini: ${
        env.geminiApiKey ? 'LIVE' : 'FALLBACK'
      })`
    );
  });
}

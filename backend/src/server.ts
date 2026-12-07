import http from 'node:http';
import cron from 'node-cron';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { initSocketIO } from './socket';
import { hasLiveOrImminentMatch, syncMatches } from './modules/matches/sync.service';

const app = createApp();
const httpServer = http.createServer(app);

initSocketIO(httpServer);

if (env.NODE_ENV !== 'test') {
  void syncMatches('startup').catch((err) => {
    console.error('[STARTUP] Match sync failed:', err instanceof Error ? err.message : err);
  });

  if (cron.validate(env.SPORTS_SYNC_CRON)) {
    cron.schedule(env.SPORTS_SYNC_CRON, async () => {
      try {
        await syncMatches('cron');
      } catch (err) {
        console.error('[CRON] Match sync failed:', err instanceof Error ? err.message : err);
      }
    });
  }

  cron.schedule('*/2 * * * *', async () => {
    try {
      if (await hasLiveOrImminentMatch()) {
        await syncMatches('cron-live');
      }
    } catch (err) {
      console.error('[CRON-LIVE] Match sync failed:', err instanceof Error ? err.message : err);
    }
  });
}

httpServer.listen(env.PORT, () => {
  console.info(`Café Diouan API listening on http://localhost:${env.PORT}`);
});

async function shutdown() {
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

import { config } from './config.js';
import { ensureDatabase, openPg } from './db.js';
import { createApp } from './app.js';
import { startReminders } from './push.js';

await ensureDatabase(config.databaseUrl);
const db = await openPg(config.databaseUrl);
const app = createApp(db, { webDist: config.webDist, corsOrigin: config.corsOrigin });

if (process.env.REMINDERS !== 'off') await startReminders(db);

const server = app.listen(config.port, () => {
  console.log(`Quest-log API: http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => { db.close().finally(() => process.exit(0)); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

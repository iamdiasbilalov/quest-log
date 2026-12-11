import { config } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { startReminders } from './push.js';

const db = openDb(config.dbPath);
const app = createApp(db, { webDist: config.webDist, corsOrigin: config.corsOrigin });

if (process.env.REMINDERS !== 'off') startReminders(db);

const server = app.listen(config.port, () => {
  console.log(`Quest-log API: http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => { db.close(); process.exit(0); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

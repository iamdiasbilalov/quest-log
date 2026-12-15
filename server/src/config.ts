import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// Переменные из .env в корне проекта (если файл есть); заданные в окружении важнее.
// В тестах .env не читаем: они работают с базой в памяти.
if (!process.env.VITEST) {
  try { process.loadEnvFile(path.resolve(here, '../../.env')); } catch { /* файла нет */ }
}
const isProd = process.env.NODE_ENV === 'production';

function jwtSecret(): string {
  const s = process.env.JWT_SECRET;
  if (s && s !== 'change-me') return s;
  if (isProd) throw new Error('JWT_SECRET must be set in production');
  return 'dev-only-secret';
}

export const config = {
  isProd,
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: jwtSecret(),
  jwtTtl: '60d',
  /** Строка подключения к PostgreSQL. */
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5432/quest_log',
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(s => s.trim()) : undefined,
  /** Эти email получают права администратора при регистрации и входе. */
  adminEmails: (process.env.ADMIN_EMAILS ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
  webDist: process.env.WEB_DIST ?? path.resolve(here, '../../web/dist'),
};

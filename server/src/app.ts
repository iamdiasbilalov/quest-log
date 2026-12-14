import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { ZodError } from 'zod';
import type { DB } from './db.js';
import { HttpError } from './errors.js';
import { GameError } from './engine.js';
import { pushRouter } from './push.js';
import { adminRouter } from './routes/admin.js';
import { authRouter } from './routes/auth.js';
import { friendsRouter } from './routes/friends.js';
import { gameRouter } from './routes/game.js';

export interface AppOptions { webDist?: string; corsOrigin?: string[]; rateLimit?: boolean; adminEmails?: string[] }

export function createApp(db: DB, opts: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'default-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:'],
      },
    },
  }));
  if (opts.corsOrigin?.length) app.use('/api', cors({ origin: opts.corsOrigin }));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });
  app.use('/api/auth', authRouter(db, { rateLimit: opts.rateLimit, adminEmails: opts.adminEmails }));
  app.use('/api/admin', adminRouter(db));
  app.use('/api/friends', friendsRouter(db));
  app.use('/api/push', pushRouter(db));
  app.use('/api', gameRouter(db));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Нет такого адреса API', 'not_found')));

  // Фронтенд (собранный Vite) отдаём с того же сервера.
  if (opts.webDist && fs.existsSync(path.join(opts.webDist, 'index.html'))) {
    app.use(express.static(opts.webDist, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(opts.webDist!, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message ?? 'Неверные данные', code: 'validation', issues: err.issues });
    }
    if (err instanceof GameError) return res.status(err.status).json({ error: err.message, code: err.code });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
    if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'Неверный JSON', code: 'bad_json' });
    console.error(err);
    res.status(500).json({ error: 'Что-то пошло не так', code: 'internal' });
  });

  return app;
}

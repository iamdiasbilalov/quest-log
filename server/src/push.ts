/**
 * Напоминания о квестах через Web Push.
 * Ключи VAPID берутся из окружения или создаются один раз и хранятся в базе.
 */
import * as webpush from 'web-push';
import { Router } from 'express';
import type { DB } from './db.js';
import { ctx, requireAuth } from './auth.js';
import { localDay, localTime } from './game.js';
import { pushSubscriptionSchema } from './schemas.js';
import { loadGame } from './service.js';

export interface VapidKeys { publicKey: string; privateKey: string }

export async function vapidKeys(db: DB): Promise<VapidKeys> {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  const row = await db.get<{ value: string }>("SELECT value FROM app_settings WHERE key = 'vapid'");
  if (row) return JSON.parse(row.value);
  // Два экземпляра сервера могут создать ключи одновременно — остаются те, что записаны первыми.
  await db.run("INSERT INTO app_settings (key, value) VALUES ('vapid', ?) ON CONFLICT (key) DO NOTHING", JSON.stringify(webpush.generateVAPIDKeys()));
  return JSON.parse((await db.get<{ value: string }>("SELECT value FROM app_settings WHERE key = 'vapid'"))!.value);
}

export function pushRouter(db: DB) {
  const r = Router();
  r.get('/key', async (_req, res) => { res.json({ publicKey: (await vapidKeys(db)).publicKey }); });
  r.post('/subscribe', requireAuth(db), async (req, res) => {
    const s = pushSubscriptionSchema.parse(req.body);
    await db.run(`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`,
      ctx(req).userId, s.endpoint, s.keys.p256dh, s.keys.auth, Date.now());
    res.status(204).end();
  });
  r.post('/unsubscribe', requireAuth(db), async (req, res) => {
    const { endpoint } = pushSubscriptionSchema.pick({ endpoint: true }).parse(req.body);
    await db.run('DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?', endpoint, ctx(req).userId);
    res.status(204).end();
  });
  return r;
}

export interface PushMessage { title: string; body: string; tag: string; url: string }
export type Sender = (sub: { endpoint: string; p256dh: string; auth: string }, msg: PushMessage) => Promise<void>;

/** Минуты с полуночи для "HH:MM". */
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Если сервер был выключен, догоняем напоминания не старше часа. */
const WINDOW = 60;

/**
 * Один проход планировщика: для каждого пользователя с подпиской находит квесты,
 * у которых наступило время напоминания сегодня, и отправляет по одному уведомлению.
 */
export async function runReminders(db: DB, send: Sender, at = new Date()) {
  const users = await db.all<{ id: number; tz: string }>('SELECT DISTINCT u.id, u.tz FROM users u JOIN push_subscriptions s ON s.user_id = u.id');
  let sent = 0;
  for (const u of users) {
    const today = localDay(u.tz, at);
    const now = minutes(localTime(u.tz, at));
    const game = await loadGame(db, u.id, today);
    const due = game.state().quests.filter(q => {
      if (!q.remindAt || q.done) return false;
      const m = minutes(q.remindAt);
      if (m > now || now - m > WINDOW) return false;
      return q.daily ? q.dueState === 'today' : (!q.due || q.due <= today);
    });
    if (!due.length) continue;
    const subs = await db.all<{ endpoint: string; p256dh: string; auth: string }>('SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?', u.id);
    for (const q of due) {
      const fresh = await db.run('INSERT INTO reminder_log (quest_id, day) VALUES (?, ?) ON CONFLICT DO NOTHING', q.id, today);
      if (!fresh) continue;
      const msg = { title: 'Квест-лист', body: `Пора: ${q.title} (+${q.xp} XP)`, tag: `quest-${q.id}`, url: '/' };
      for (const s of subs) {
        try {
          await send(s, msg);
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', s.endpoint);
          else console.error('push failed', status ?? e);
        }
      }
    }
  }
  return sent;
}

export async function startReminders(db: DB, subject = process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com') {
  const keys = await vapidKeys(db);
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const send: Sender = async (s, msg) => {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 });
  };
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await runReminders(db, send); } catch (e) { console.error('reminders', e); } finally { busy = false; }
  }, 30_000);
  timer.unref();
  return () => clearInterval(timer);
}

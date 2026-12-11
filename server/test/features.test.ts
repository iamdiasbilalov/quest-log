import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

let app: ReturnType<typeof createApp>;
let auth: { Authorization: string };

beforeEach(async () => {
  app = createApp(openDb(':memory:'), { rateLimit: false });
  const res = await request(app).post('/api/auth/register').send({ email: 'x@example.com', password: 'secret123', name: 'Х', tz: 'UTC' });
  auth = { Authorization: `Bearer ${res.body.token}` };
});

const get = (path: string) => request(app).get(path).set(auth).set('X-Timezone', 'UTC');
const post = (path: string) => request(app).post(path).set(auth).set('X-Timezone', 'UTC');
const del = (path: string) => request(app).delete(path).set(auth).set('X-Timezone', 'UTC');

async function dailyQuests() {
  return ((await get('/api/quests')).body as any[]).filter(q => q.daily);
}

describe('daily bonus', () => {
  it('is granted once all daily quests are done, and revoked on undo', async () => {
    const daily = await dailyQuests();
    expect(daily.length).toBeGreaterThan(1);
    for (const q of daily.slice(0, -1)) {
      const r = await post(`/api/quests/${q.id}/complete`);
      expect(r.body.gained.bonus).toBe(false);
    }
    const lastQ = daily[daily.length - 1];
    const r = await post(`/api/quests/${lastQ.id}/complete`);
    expect(r.body.gained.bonus).toBe(true);
    expect(r.body.gained.xp).toBe(lastQ.xp + 30);
    expect(r.body.profile.daily).toMatchObject({ total: daily.length, done: daily.length, bonusEarned: true });
    // Бонус не считается квестом.
    expect(r.body.profile.total).toBe(daily.length);
    expect(r.body.profile.achievements.find((a: any) => a.id === 'bonus').unlocked).toBe(true);
    const xpWithBonus = r.body.profile.xp;

    const undo = await del(`/api/quests/${lastQ.id}/complete`);
    expect(undo.body.profile.xp).toBe(xpWithBonus - lastQ.xp - 30);
    expect(undo.body.profile.daily.bonusEarned).toBe(false);

    // Повторное выполнение снова даёт бонус, но только один раз.
    const again = await post(`/api/quests/${lastQ.id}/complete`);
    expect(again.body.gained.bonus).toBe(true);
    expect(again.body.profile.xp).toBe(xpWithBonus);
  });

  it('is not granted for one-time quests', async () => {
    for (const q of await dailyQuests()) await del(`/api/quests/${q.id}`);
    const one = ((await get('/api/quests')).body as any[])[0];
    const r = await post(`/api/quests/${one.id}/complete`);
    expect(r.body.gained.bonus).toBe(false);
  });
});

describe('habit streak and activity', () => {
  it('shows a streak on daily quests and today in the activity chart', async () => {
    const [q] = await dailyQuests();
    expect(q.streak).toBe(0);
    const r = await post(`/api/quests/${q.id}/complete`);
    expect(r.body.quest.streak).toBe(1);
    const activity = r.body.profile.activity;
    expect(activity).toHaveLength(14);
    expect(activity[13]).toMatchObject({ day: r.body.profile.today, xp: q.xp, count: 1 });
    expect(activity[0].xp).toBe(0);
  });
});

describe('account', () => {
  it('changes the password', async () => {
    expect((await post('/api/auth/password').send({ current: 'wrong', next: 'newpass1' })).status).toBe(401);
    expect((await post('/api/auth/password').send({ current: 'secret123', next: 'newpass1' })).status).toBe(204);
    expect((await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'newpass1' })).status).toBe(200);
  });

  it('renames the hero', async () => {
    const r = await request(app).patch('/api/auth/me').set(auth).send({ name: 'Новое имя' });
    expect(r.body.name).toBe('Новое имя');
  });

  it('deletes the account only with the right password', async () => {
    expect((await del('/api/auth/me').send({ password: 'nope' })).status).toBe(401);
    expect((await del('/api/auth/me').send({ password: 'secret123' })).status).toBe(204);
    expect((await get('/api/state')).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'secret123' })).status).toBe(401);
  });
});

describe('heroes', () => {
  it('starts without a hero and saves the chosen one', async () => {
    expect((await get('/api/profile')).body.user.hero).toBeNull();
    const r = await request(app).patch('/api/auth/me').set(auth).send({ hero: 'samurai' });
    expect(r.body.hero).toBe('samurai');
    expect((await get('/api/profile')).body.user.hero).toBe('samurai');
    expect((await request(app).patch('/api/auth/me').set(auth).send({ hero: 'dragon' })).status).toBe(400);
  });
});

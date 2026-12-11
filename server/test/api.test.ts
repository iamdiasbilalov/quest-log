import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp(openDb(':memory:'), { rateLimit: false });
});

async function register(email = 'hero@example.com') {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'secret123', name: 'Герой', tz: 'Asia/Almaty' });
  expect(res.status).toBe(201);
  return { token: res.body.token as string, auth: { Authorization: `Bearer ${res.body.token}` } };
}

describe('auth', () => {
  it('registers, logs in and rejects a wrong password', async () => {
    await register();
    const ok = await request(app).post('/api/auth/login').send({ email: 'HERO@example.com', password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.name).toBe('Герой');
    const bad = await request(app).post('/api/auth/login').send({ email: 'hero@example.com', password: 'nope' });
    expect(bad.status).toBe(401);
  });
  it('refuses duplicate emails and bad input', async () => {
    await register();
    expect((await request(app).post('/api/auth/register').send({ email: 'hero@example.com', password: 'secret123', name: 'X' })).status).toBe(409);
    const v = await request(app).post('/api/auth/register').send({ email: 'x', password: '1', name: '' });
    expect(v.status).toBe(400);
    expect(v.body.code).toBe('validation');
  });
  it('protects game routes', async () => {
    expect((await request(app).get('/api/state')).status).toBe(401);
    expect((await request(app).get('/api/state').set('Authorization', 'Bearer junk')).status).toBe(401);
  });
});

describe('game', () => {
  it('seeds starter quests and rewards', async () => {
    const { auth } = await register();
    const res = await request(app).get('/api/state').set(auth);
    expect(res.body.quests.length).toBeGreaterThan(0);
    expect(res.body.rewards.length).toBeGreaterThan(0);
    expect(res.body.profile).toMatchObject({ level: 1, xp: 0, gold: 0, streak: 0 });
  });

  it('completes a quest, grants xp and gold, and can undo it', async () => {
    const { auth } = await register();
    const q = await request(app).post('/api/quests').set(auth).send({ title: 'Эпик', difficulty: 3, stat: 'mind' });
    expect(q.status).toBe(201);
    const done = await request(app).post(`/api/quests/${q.body.id}/complete`).set(auth);
    expect(done.status).toBe(200);
    expect(done.body.quest.done).toBe(true);
    expect(done.body.levelUp).toBe(2);
    expect(done.body.profile).toMatchObject({ xp: 100, gold: 50, streak: 1, doneToday: 1, total: 1 });
    expect(done.body.profile.stats.mind).toBe(4);
    expect(done.body.profile.achievements.find((a: any) => a.id === 'epic').unlocked).toBe(true);

    expect((await request(app).post(`/api/quests/${q.body.id}/complete`).set(auth)).status).toBe(409);

    const undo = await request(app).delete(`/api/quests/${q.body.id}/complete`).set(auth);
    expect(undo.body.quest.done).toBe(false);
    expect(undo.body.profile).toMatchObject({ xp: 0, gold: 0, total: 0 });
  });

  it('keeps earned xp when a quest is deleted', async () => {
    const { auth } = await register();
    const q = await request(app).post('/api/quests').set(auth).send({ title: 'A', difficulty: 1, stat: 'body' });
    await request(app).post(`/api/quests/${q.body.id}/complete`).set(auth);
    expect((await request(app).delete(`/api/quests/${q.body.id}`).set(auth)).status).toBe(204);
    const p = await request(app).get('/api/profile').set(auth);
    expect(p.body.xp).toBe(25);
    expect(p.body.log[0].title).toBe('A');
  });

  it('buys rewards only with enough gold', async () => {
    const { auth } = await register();
    const reward = await request(app).post('/api/rewards').set(auth).send({ title: 'Кино', cost: 40 });
    expect((await request(app).post(`/api/rewards/${reward.body.id}/buy`).set(auth)).body.code).toBe('not_enough_gold');
    const q = await request(app).post('/api/quests').set(auth).send({ title: 'B', difficulty: 3, stat: 'skill' });
    await request(app).post(`/api/quests/${q.body.id}/complete`).set(auth);
    const buy = await request(app).post(`/api/rewards/${reward.body.id}/buy`).set(auth);
    expect(buy.status).toBe(200);
    expect(buy.body.profile.gold).toBe(10);
    const cancel = await request(app).delete(`/api/purchases/${buy.body.purchaseId}`).set(auth);
    expect(cancel.body.profile.gold).toBe(50);
  });

  it('isolates users from each other', async () => {
    const a = await register('a@example.com');
    const b = await register('b@example.com');
    const q = await request(app).post('/api/quests').set(a.auth).send({ title: 'Секрет', difficulty: 0, stat: 'spirit' });
    expect((await request(app).patch(`/api/quests/${q.body.id}`).set(b.auth).send({ title: 'взлом' })).status).toBe(404);
    expect((await request(app).post(`/api/quests/${q.body.id}/complete`).set(b.auth)).status).toBe(404);
    const bq = await request(app).get('/api/quests').set(b.auth);
    expect(bq.body.some((x: any) => x.title === 'Секрет')).toBe(false);
  });

  it('resets daily quests on a new local day', async () => {
    const { auth } = await register();
    const q = await request(app).post('/api/quests').set(auth).send({ title: 'Зарядка', difficulty: 0, stat: 'body', daily: true });
    await request(app).post(`/api/quests/${q.body.id}/complete`).set(auth).set('X-Timezone', 'UTC');
    // В таймзоне на сутки «впереди» UTC может оказаться уже завтра; проверяем через смену зоны,
    // только если локальные даты действительно различаются.
    const utc = await request(app).get('/api/quests').set(auth).set('X-Timezone', 'UTC');
    expect(utc.body.find((x: any) => x.id === q.body.id).done).toBe(true);
    const kiri = await request(app).get('/api/quests').set(auth).set('X-Timezone', 'Pacific/Kiritimati');
    const sameDay = utc.body.length && (await request(app).get('/api/profile').set(auth).set('X-Timezone', 'Pacific/Kiritimati')).body.today
      === (await request(app).get('/api/profile').set(auth).set('X-Timezone', 'UTC')).body.today;
    expect(kiri.body.find((x: any) => x.id === q.body.id).done).toBe(sameDay);
  });
});

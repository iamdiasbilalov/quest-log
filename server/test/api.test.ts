import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { openMemory, type DB } from '../src/db.js';
import { createApp } from '../src/app.js';
import { runReminders, type PushMessage } from '../src/push.js';

let db: DB;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  db = await openMemory();
  app = createApp(db, { rateLimit: false });
});
afterEach(async () => { await db.close(); });

async function register(email = 'hero@example.com') {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'secret123', name: 'Герой', tz: 'UTC' });
  expect(res.status).toBe(201);
  const auth = { Authorization: `Bearer ${res.body.token}`, 'X-Timezone': 'UTC' };
  return {
    auth,
    get: (p: string) => request(app).get(p).set(auth),
    post: (p: string, b?: object) => request(app).post(p).set(auth).send(b),
    patch: (p: string, b?: object) => request(app).patch(p).set(auth).send(b),
    put: (p: string, b?: object) => request(app).put(p).set(auth).send(b),
    del: (p: string, b?: object) => request(app).delete(p).set(auth).send(b),
  };
}

describe('auth', () => {
  it('registers, logs in and rejects a wrong password', async () => {
    await register();
    expect((await request(app).post('/api/auth/login').send({ email: 'HERO@example.com', password: 'secret123' })).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send({ email: 'hero@example.com', password: 'nope' })).status).toBe(401);
  });
  it('refuses duplicate emails and bad input', async () => {
    await register();
    expect((await request(app).post('/api/auth/register').send({ email: 'hero@example.com', password: 'secret123', name: 'X' })).status).toBe(409);
    const v = await request(app).post('/api/auth/register').send({ email: 'x', password: '1', name: '' });
    expect(v.status).toBe(400);
  });
  it('protects game routes', async () => {
    expect((await request(app).get('/api/state')).status).toBe(401);
  });
  it('changes the password, renames, picks a hero and deletes the account', async () => {
    const u = await register();
    expect((await u.post('/api/auth/password', { current: 'wrong', next: 'newpass1' })).status).toBe(401);
    expect((await u.post('/api/auth/password', { current: 'secret123', next: 'newpass1' })).status).toBe(204);
    const locked = await u.patch('/api/auth/me', { name: 'Новое имя', hero: 'samurai' });
    expect(locked.status).toBe(409);
    expect(locked.body.error).toMatch(/Ледяная крепость/);
    expect((await u.get('/api/state')).body.profile.user.hero).toBe('knight');
    await db.run("UPDATE users SET heroes = '[\"samurai\"]'");
    expect((await u.patch('/api/auth/me', { name: 'Новое имя', hero: 'samurai' })).body).toMatchObject({ name: 'Новое имя', hero: 'samurai' });
    expect((await u.patch('/api/auth/me', { story: false })).status).toBe(200);
    expect((await u.get('/api/state')).body.profile.user.story).toBe(false);
    expect((await u.post('/api/story/1/claim')).status).toBe(409);
    expect((await u.patch('/api/auth/me', { hero: 'dragon' })).status).toBe(400);
    expect((await u.get('/api/state')).body.profile.user).toMatchObject({ name: 'Новое имя', hero: 'samurai' });
    expect((await u.del('/api/auth/me', { password: 'nope' })).status).toBe(401);
    expect((await u.del('/api/auth/me', { password: 'newpass1' })).status).toBe(204);
    expect((await u.get('/api/state')).status).toBe(401);
  });
});

describe('game api', () => {
  it('seeds starter content and returns the full state', async () => {
    const u = await register();
    const s = (await u.get('/api/state')).body;
    expect(s.quests.length).toBe(5);
    expect(s.rewards.length).toBe(3);
    expect(s.week.challenges).toHaveLength(3);
    expect(s.shop.items.length).toBeGreaterThan(10);
    expect(s.profile).toMatchObject({ level: 1, xp: 0, gold: 0, streak: 0 });
  });

  it('completes a quest with chest, bonus and level up, and undoes it', async () => {
    const u = await register();
    const q = (await u.post('/api/quests', { title: 'Эпик', difficulty: 3, stat: 'mind', remindAt: '09:30', due: '2030-01-01' })).body.quest;
    expect(q).toMatchObject({ remindAt: '09:30', due: '2030-01-01', dueState: 'later' });
    const done = await u.post(`/api/quests/${q.id}/complete`);
    expect(done.status).toBe(200);
    expect(done.body.levelUp).toBe(2);
    expect(done.body.gained.chest).not.toBeNull();
    expect(done.body.state.profile.stats.mind).toBe(4);
    expect((await u.post(`/api/quests/${q.id}/complete`)).status).toBe(409);
    const undo = await u.del(`/api/quests/${q.id}/complete`);
    expect(undo.body.state.profile).toMatchObject({ xp: 0, gold: 0, total: 0, chest: null });
  });

  it('runs goals, checklist, reorder, shop, freezes, skills and claims through http', async () => {
    const u = await register();
    const goal = (await u.post('/api/goals', { title: 'Марафон' })).body.goal;
    const step = (await u.post('/api/quests', { title: 'Шаг 1', difficulty: 3, stat: 'body', goalId: goal.id, checklist: [{ text: 'Купить кроссовки' }] })).body.quest;
    expect((await u.patch(`/api/quests/${step.id}/steps/1`, { done: true })).body.quest.checklist[0].done).toBe(true);
    const r = await u.post(`/api/quests/${step.id}/complete`);
    expect(r.body.gained.goal.title).toBe('Марафон');
    const ids = r.body.state.quests.map((q: any) => q.id).reverse();
    expect((await u.put('/api/quests/order', { ids })).body.state.quests.map((q: any) => q.id)).toEqual(ids);

    for (const t of ['E1', 'E2']) {
      const e = (await u.post('/api/quests', { title: t, difficulty: 3, stat: 'body' })).body.quest;
      await u.post(`/api/quests/${e.id}/complete`);
    }
    expect((await u.get('/api/state')).body.profile.gold).toBeGreaterThanOrEqual(80 + 60);
    const bought = await u.post('/api/items/pet-slime/buy');
    expect(bought.body.state.profile.user.equipped.pet).toBe('pet-slime');
    expect((await u.put('/api/equipment', { slot: 'pet', item: null })).body.state.profile.user.equipped.pet).toBeUndefined();
    expect((await u.post('/api/freezes/buy')).body.state.shop.freeze.owned).toBe(1);
    expect((await u.post('/api/skills/greed')).body.state.profile.skills.list.find((s: any) => s.id === 'greed').learned).toBe(true);
    const week = (await u.get('/api/state')).body.week;
    const open = week.challenges.find((c: any) => c.progress < c.target);
    expect((await u.post(`/api/challenges/${open.key}/claim`)).status).toBe(409);
    expect((await u.post('/api/challenges/nope/claim')).status).toBe(404);
    expect((await u.post('/api/boss/claim')).status).toBe(week.boss.defeated ? 200 : 409);
    expect(week && (await u.get('/api/state')).body.story.current).toBe(1);
    expect((await u.post('/api/story/1/claim')).status).toBe(409);
    expect((await u.post('/api/story/9/claim')).status).toBe(404);
    expect((await u.post('/api/items/pet-wisp/buy')).status).toBe(409);
  });

  it('keeps earned xp when a quest is deleted', async () => {
    const u = await register();
    const q = (await u.post('/api/quests', { title: 'A', difficulty: 1, stat: 'body' })).body.quest;
    await u.post(`/api/quests/${q.id}/complete`);
    const s = (await u.del(`/api/quests/${q.id}`)).body.state;
    expect(s.profile.xp).toBeGreaterThanOrEqual(25);
    expect(s.profile.log.some((e: any) => e.title === 'A')).toBe(true);
  });

  it('buys rewards only with enough gold and refunds', async () => {
    const u = await register();
    const reward = (await u.post('/api/rewards', { title: 'Кино', cost: 400 })).body.reward;
    expect((await u.post(`/api/rewards/${reward.id}/buy`)).body.code).toBe('not_enough_gold');
  });

  it('isolates users from each other', async () => {
    const a = await register('a@example.com');
    const b = await register('b@example.com');
    const q = (await a.post('/api/quests', { title: 'Секрет', difficulty: 0, stat: 'spirit' })).body.quest;
    expect((await b.patch(`/api/quests/${q.id}`, { title: 'взлом' })).status).toBe(404);
    expect((await b.post(`/api/quests/${q.id}/complete`)).status).toBe(404);
    const goal = (await a.post('/api/goals', { title: 'Чужая' })).body.goal;
    expect((await b.post('/api/quests', { title: 'x', difficulty: 0, stat: 'body', goalId: goal.id })).status).toBe(404);
  });
});

describe('reminders', () => {
  it('sends each due reminder once and only for unfinished quests', async () => {
    const u = await register();
    const q = (await u.post('/api/quests', { title: 'Зарядка', difficulty: 0, stat: 'body', daily: true, remindAt: '08:00' })).body.quest;
    await u.post('/api/quests', { title: 'Позже', difficulty: 0, stat: 'body', daily: true, remindAt: '20:00' });
    await u.post('/api/push/subscribe', { endpoint: 'https://push.example.com/abc', keys: { p256dh: 'k', auth: 'a' } });
    const sent: PushMessage[] = [];
    const send = async (_s: unknown, m: PushMessage) => { sent.push(m); };
    const at = new Date();
    at.setUTCHours(8, 10, 0, 0);
    expect(await runReminders(db, send, at)).toBe(1);
    expect(sent[0].body).toContain('Зарядка');
    expect(await runReminders(db, send, at)).toBe(0);

    // Если квест уже выполнен, напоминание не приходит.
    await u.patch(`/api/quests/${q.id}`, { remindAt: '08:05' });
    await db.exec('DELETE FROM reminder_log');
    await u.post(`/api/quests/${q.id}/complete`);
    expect(await runReminders(db, send, at)).toBe(0);
  });

  it('drops expired subscriptions', async () => {
    const u = await register();
    await u.post('/api/quests', { title: 'Q', difficulty: 0, stat: 'body', daily: true, remindAt: '08:00' });
    await u.post('/api/push/subscribe', { endpoint: 'https://push.example.com/old', keys: { p256dh: 'k', auth: 'a' } });
    const at = new Date();
    at.setUTCHours(8, 1, 0, 0);
    await runReminders(db, async () => { throw Object.assign(new Error('gone'), { statusCode: 410 }); }, at);
    expect(await db.get('SELECT COUNT(*) AS n FROM push_subscriptions')).toMatchObject({ n: 0 });
  });
});

describe('admin', () => {
  it('makes the first user an admin and lets them manage players and settings', async () => {
    const admin = await register('boss@example.com');
    const player = await register('player@example.com');
    expect((await admin.get('/api/auth/me')).body.role).toBe('admin');
    expect((await player.get('/api/auth/me')).body.role).toBe('user');
    expect((await player.get('/api/admin/stats')).status).toBe(403);

    const stats = await admin.get('/api/admin/stats');
    expect(stats.body).toMatchObject({ users: 2, newWeek: 2, activeDay: 2 });
    expect(stats.body.signups).toHaveLength(14);

    const list = await admin.get('/api/admin/users?q=player');
    expect(list.body.total).toBe(1);
    const id = list.body.users[0].id;
    expect((await admin.get(`/api/admin/users/${id}`)).body).toMatchObject({ email: 'player@example.com', level: 1, role: 'user' });

    // Блокировка: игрок не может ни играть, ни войти.
    expect((await admin.patch(`/api/admin/users/${id}`, { blocked: true })).status).toBe(200);
    expect((await player.get('/api/state')).status).toBe(403);
    expect((await request(app).post('/api/auth/login').send({ email: 'player@example.com', password: 'secret123' })).status).toBe(403);
    await admin.patch(`/api/admin/users/${id}`, { blocked: false });

    // Сброс пароля.
    expect((await admin.post(`/api/admin/users/${id}/password`, { password: 'fresh123' })).status).toBe(204);
    expect((await request(app).post('/api/auth/login').send({ email: 'player@example.com', password: 'fresh123' })).status).toBe(200);

    // Нельзя лишить прав себя и последнего администратора.
    const me = (await admin.get('/api/auth/me')).body.id;
    expect((await admin.patch(`/api/admin/users/${me}`, { role: 'user' })).status).toBe(409);
    expect((await admin.del(`/api/admin/users/${me}`)).status).toBe(409);

    // Закрытая регистрация и объявление.
    expect((await admin.put('/api/admin/settings', { registration: false, announcement: 'Скоро обновление' })).body).toEqual({ registration: false, announcement: 'Скоро обновление' });
    expect((await request(app).get('/api/auth/config')).body).toEqual({ registration: false, announcement: 'Скоро обновление' });
    expect((await request(app).post('/api/auth/register').send({ email: 'late@example.com', password: 'secret123', name: 'X' })).status).toBe(403);

    // Удаление игрока.
    expect((await admin.del(`/api/admin/users/${id}`)).status).toBe(204);
    expect((await admin.get('/api/admin/stats')).body.users).toBe(1);
  });

  it('promotes emails from ADMIN_EMAILS', async () => {
    app = createApp(db, { rateLimit: false, adminEmails: ['owner@example.com'] });
    await register('first@example.com');
    const owner = await register('owner@example.com');
    expect((await owner.get('/api/auth/me')).body.role).toBe('admin');
  });
});

describe('friends', () => {
  it('adds by code, accepts, cheers and removes', async () => {
    const a = await register('a@example.com');
    const b = await register('b@example.com');
    const c = await register('c@example.com');
    const codeA = (await a.get('/api/friends')).body.code as string;
    expect(codeA).toMatch(/^[A-Z2-9]{6}$/);
    expect((await a.get('/api/friends')).body.code).toBe(codeA);

    expect((await b.post('/api/friends', { code: 'ZZZZZZ' })).status).toBe(404);
    expect((await a.post('/api/friends', { code: codeA })).status).toBe(400);
    const add = await b.post('/api/friends', { code: ` ${codeA.toLowerCase().slice(0, 3)}-${codeA.slice(3)} ` });
    expect(add.status).toBe(201);
    expect(add.body.mutual).toBe(false);

    const inc = (await a.get('/api/friends')).body;
    expect(inc.incoming).toHaveLength(1);
    expect(inc.friends).toHaveLength(0);
    expect((await b.get('/api/friends')).body.outgoing).toHaveLength(1);
    const bId = inc.incoming[0].id;
    // До дружбы подбодрить нельзя.
    const aId = (await b.get('/api/friends')).body.outgoing[0].id;
    expect((await b.post(`/api/friends/${aId}/cheer`)).status).toBe(409);

    expect((await a.post(`/api/friends/${bId}/accept`)).status).toBe(200);
    const fa = (await a.get('/api/friends')).body;
    expect(fa.friends).toHaveLength(1);
    expect(fa.friends[0]).toMatchObject({ name: 'Герой', level: 1, week: 0, cheered: false, cheeredMe: null });
    expect((await a.post(`/api/friends/${bId}/cheer`)).status).toBe(200);
    expect((await a.post(`/api/friends/${bId}/cheer`)).status).toBe(409);
    const fb = (await b.get('/api/friends')).body;
    expect(fb.friends[0].cheeredMe).toBeGreaterThan(0);

    // Квест друга виден в его недельном счёте.
    const q = (await b.post('/api/quests', { title: 'Зарядка', difficulty: 1, stat: 'body' })).body.quest;
    expect((await b.post(`/api/quests/${q.id}/complete`)).status).toBe(200);
    expect((await a.get('/api/friends')).body.friends[0].week).toBe(1);

    // Третий игрок не может принять несуществующую заявку.
    expect((await c.post(`/api/friends/${bId}/accept`)).status).toBe(404);

    expect(fb.friends[0].id).toBe(aId);
    expect((await b.del(`/api/friends/${aId}`)).status).toBe(204);
    expect((await a.get('/api/friends')).body.friends).toHaveLength(0);
    expect((await a.get('/api/friends')).body.incoming).toHaveLength(0);
  });
});

describe('focus api', () => {
  it('claims a finished session and rejects an early one', async () => {
    const u = await register();
    const early = await u.post('/api/focus/claim', { minutes: 30, startedAt: Date.now() - 60_000 });
    expect(early.status).toBe(409);
    const ok = await u.post('/api/focus/claim', { minutes: 15, startedAt: Date.now() - 15 * 60_000 });
    expect(ok.status).toBe(200);
    expect(ok.body.state.focus.total).toBe(1);
    expect(ok.body.gained.xp).toBe(15);
    expect((await u.post('/api/focus/claim', { minutes: 15, startedAt: 'x' })).status).toBe(400);
  });
});

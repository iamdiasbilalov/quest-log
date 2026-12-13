/**
 * Онлайн-режим артефакта Claude: игроки входят своим аккаунтом Claude.
 * Каждый игрок публикует краткую сводку о себе в `players/<id>` (видят только администраторы),
 * общие настройки — объявление, набор игроков, блокировки — лежат в `config/app`.
 * Сам прогресс по-прежнему хранится в личной папке игрока, которую не видит даже владелец.
 */
import type { AdminStats, AdminUser, AdminUserDetail, AppConfig } from '../api';
import { ApiError } from '../api-error';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = any;
type User = any;

export interface PlayerDoc {
  name: string; hero: string; level: number; rank: string; xp: number; gold: number; quests: number;
  streak: number; bestStreak: number; story: boolean; chapters: number; heroes: number;
  achievements: number; achievementsTotal: number; stats: Record<string, number>;
  /** Квестов по дням за последние 2 недели. */
  days: Record<string, number>;
  tz: string; createdAt: number; lastSeen: number;
}
interface ConfigDoc { announcement?: string; registration?: boolean; blocked?: string[] }

let db: Db = null;
let user: User = null;
let myId: string | null = null;
let admin = false;
let isNew = false;
let config: Required<ConfigDoc> = { announcement: '', registration: true, blocked: [] };
const configListeners: (() => void)[] = [];

export const online = {
  get connected() { return !!db && !!myId; },
  get id() { return myId; },
  get admin() { return admin; },
  get config(): AppConfig & { blocked: string[] } { return config; },
  /** Новый игрок при закрытом наборе. */
  get closedForMe() { return !admin && isNew && !config.registration; },
  get blockedMe() { return !admin && !!myId && config.blocked.includes(myId); },
  onConfig(fn: () => void) { configListeners.push(fn); },
};

const playerRef = (id: string) => db.doc(`players/${id}`);
const configRef = () => db.doc('config/app');
const fromConfig = (d: ConfigDoc | undefined): Required<ConfigDoc> => ({
  announcement: d?.announcement ?? '', registration: d?.registration !== false, blocked: Array.isArray(d?.blocked) ? d!.blocked : [],
});

/** Вызывается, когда облачное сохранение подключено. */
export async function startOnline(dbNs: Db, userNs: User, id: string) {
  db = dbNs; user = userNs; myId = id;
  try { admin = !!(await user.canEdit()) || !!(await user.isOwner()); } catch { admin = false; }
  try {
    const snap = await playerRef(id).get();
    isNew = !snap.exists && !snap.metadata?.fromCache;
    if (snap.exists) last = JSON.stringify(strip(snap.data()));
  } catch { /* нет доступа — значит, не новый */ }
  configRef().onSnapshot((snap: any) => {
    config = fromConfig(snap.exists ? snap.data() : undefined);
    configListeners.forEach(fn => fn());
  }, () => {});
}

// ---------- сводка игрока ----------

let last = '';
let lastSeenSaved = 0;
let writing = false;
let queued: PlayerDoc | null = null;
const strip = (p: Partial<PlayerDoc>) => { const { lastSeen: _l, createdAt: _c, ...rest } = p; return rest; };

/** Публикует сводку, только если она изменилась (или раз в 10 минут — отметка «был в игре»). */
export function publishSummary(p: Omit<PlayerDoc, 'createdAt' | 'lastSeen'>) {
  if (!db || !myId || online.closedForMe) return;
  const key = JSON.stringify(p);
  const now = Date.now();
  if (key === last && now - lastSeenSaved < 10 * 60_000) return;
  last = key;
  queued = { ...p, createdAt: 0, lastSeen: now };
  flush();
}
async function flush() {
  if (writing || !queued) return;
  writing = true;
  const doc = queued; queued = null;
  try {
    const ref = playerRef(myId!);
    const snap = await ref.get();
    doc.createdAt = (snap.exists && snap.data().createdAt) || doc.lastSeen;
    await ref.set(doc);
    lastSeenSaved = doc.lastSeen;
    isNew = false;
  } catch { last = ''; }
  writing = false;
  if (queued) flush();
}

// ---------- админ-панель поверх базы артефакта ----------

const DAY = 86_400_000;
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);
const needAdmin = () => { if (!db || !admin) throw new ApiError(403, 'Нужны права администратора', 'forbidden'); };

async function allPlayers(): Promise<{ id: string; p: PlayerDoc }[]> {
  needAdmin();
  const snap = await db.collection('players').get();
  return snap.docs.map((d: any) => ({ id: d.id, p: d.data() as PlayerDoc }));
}
async function names(ids: string[]): Promise<Record<string, string>> {
  try {
    const ps = await user.profiles(ids);
    return Object.fromEntries(ids.map(id => [id, ps?.[id]?.name || '']));
  } catch { return {}; }
}
const toUser = (id: string, p: PlayerDoc, account: string): AdminUser => ({
  id, name: p.name || account || 'Без имени', email: account, role: 'user', blocked: config.blocked.includes(id),
  createdAt: p.createdAt, lastSeen: p.lastSeen, hero: p.hero, xp: p.xp, level: p.level, quests: p.quests,
});

export const onlineAdmin = {
  async stats(): Promise<AdminStats> {
    const list = await allPlayers();
    const now = Date.now();
    const from = now - 13 * DAY;
    const days = Array.from({ length: 14 }, (_, i) => dayKey(from + i * DAY));
    const heroes = new Map<string, number>();
    for (const { p } of list) heroes.set(p.hero, (heroes.get(p.hero) ?? 0) + 1);
    const today = dayKey(now);
    return {
      users: list.length,
      newWeek: list.filter(x => x.p.createdAt >= now - 7 * DAY).length,
      activeDay: list.filter(x => x.p.lastSeen >= now - DAY).length,
      activeWeek: list.filter(x => x.p.lastSeen >= now - 7 * DAY).length,
      blocked: config.blocked.length,
      storyOff: list.filter(x => !x.p.story).length,
      quests: list.reduce((a, x) => a + (x.p.quests ?? 0), 0),
      questsDay: list.reduce((a, x) => a + (x.p.days?.[today] ?? 0), 0),
      signups: days.map(day => ({ day, n: list.filter(x => dayKey(x.p.createdAt) === day).length })),
      completions: days.map(day => ({ day, n: list.reduce((a, x) => a + (x.p.days?.[day] ?? 0), 0) })),
      heroes: [...heroes].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n),
    };
  },
  async users(q: { q?: string; sort?: 'new' | 'seen' | 'xp'; offset?: number }) {
    const list = await allPlayers();
    const acc = await names(list.map(x => x.id));
    const needle = (q.q ?? '').toLowerCase();
    const users = list.map(x => toUser(x.id, x.p, acc[x.id] ?? ''))
      .filter(u => !needle || u.name.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle))
      .sort((a, b) => q.sort === 'xp' ? b.xp - a.xp : q.sort === 'seen' ? (b.lastSeen ?? 0) - (a.lastSeen ?? 0) : b.createdAt - a.createdAt);
    const offset = q.offset ?? 0;
    return { total: users.length, users: users.slice(offset, offset + 30) };
  },
  async user(id: number | string): Promise<AdminUserDetail> {
    needAdmin();
    const snap = await playerRef(String(id)).get();
    if (!snap.exists) throw new ApiError(404, 'Игрок не найден', 'not_found');
    const p = snap.data() as PlayerDoc;
    const acc = (await names([String(id)]))[String(id)] ?? '';
    return { ...toUser(String(id), p, acc), tz: p.tz, story: p.story, rank: p.rank, gold: p.gold, streak: p.streak, bestStreak: p.bestStreak,
      quests: p.quests, stats: p.stats ?? {}, achievements: p.achievements, achievementsTotal: p.achievementsTotal,
      heroes: p.heroes, chapters: p.chapters, log: [] };
  },
  async update(id: number | string, patch: { role?: 'user' | 'admin'; blocked?: boolean }) {
    needAdmin();
    if (patch.role) throw new ApiError(400, 'Администраторов назначают через «Поделиться» → права на редактирование', 'unsupported');
    if (String(id) === myId && patch.blocked) throw new ApiError(409, 'Нельзя заблокировать самого себя', 'self');
    const blocked = new Set(config.blocked);
    if (patch.blocked) blocked.add(String(id)); else blocked.delete(String(id));
    await saveConfig({ blocked: [...blocked] });
    return { ok: true as const };
  },
  async resetPassword(): Promise<void> { throw new ApiError(400, 'Игроки входят аккаунтом Claude — пароля в игре нет', 'unsupported'); },
  async remove(id: number | string) {
    needAdmin();
    if (String(id) === myId) throw new ApiError(409, 'Себя удалить нельзя', 'self');
    await playerRef(String(id)).delete();
  },
  async settings(): Promise<AppConfig> { needAdmin(); return { registration: config.registration, announcement: config.announcement }; },
  async saveSettings(s: Partial<AppConfig>): Promise<AppConfig> {
    needAdmin();
    await saveConfig({ ...s, announcement: s.announcement?.trim().slice(0, 300) ?? config.announcement });
    return { registration: config.registration, announcement: config.announcement };
  },
};

async function saveConfig(patch: ConfigDoc) {
  const next = { ...config, ...patch };
  await configRef().set(next);
  config = fromConfig(next);
  configListeners.forEach(fn => fn());
}

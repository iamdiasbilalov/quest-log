/**
 * Хранилище автономной версии: данные игрока целиком в одном объекте.
 * Сохраняется в localStorage и, если страница открыта как артефакт Claude, в базе артефакта.
 */
import { ALL_DAYS, localDay } from '../../../server/src/game';
import { Game, GameError, emptyData, memorySink, seed, type Data } from '../../../server/src/engine';
import { ApiError } from '../api-error';
import { publishSummary, startOnline } from './online';

interface Saved { v: 2; updated: number; data: Data }

const KEY = 'questlog.local.v2';
const OLD_KEY = 'questlog.local.v1';
const CLOUD_DOC = 'game-v3';

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const today = () => localDay(tz());

/** Перенос прогресса из прошлой автономной версии. */
function fromV1(old: any): Data | null {
  if (!old || !Array.isArray(old.completions)) return null;
  const d = emptyData();
  d.user = { name: old.name ?? '', hero: old.hero ?? null, equipped: {}, heroes: old.hero && old.hero !== 'knight' ? [old.hero] : [] };
  d.quests = old.quests.map((q: any, i: number) => ({ ...q, days: ALL_DAYS, due: null, remindAt: null, goalId: null, checklist: null, sort: i }));
  d.completions = old.completions.map((c: any) => ({
    id: c.id, questId: c.questId, title: c.title, difficulty: c.difficulty, stat: c.stat, xp: c.xp, gold: c.gold,
    day: c.day, kind: c.kind, ref: c.kind === 'bonus' ? `bonus:${c.day}` : null, createdAt: c.at,
  }));
  d.rewards = old.rewards;
  d.purchases = old.purchases.map((p: any) => ({ id: p.id, kind: 'reward', rewardId: p.rewardId, item: null, title: p.title, cost: p.cost, day: p.day, usedDay: null, createdAt: p.at }));
  return d;
}

function read(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s?.v === 2 && s.data?.quests) return s;
    const old = fromV1(JSON.parse(localStorage.getItem(OLD_KEY) ?? 'null'));
    if (old) return { v: 2, updated: Date.now(), data: old };
  } catch { /* повреждённые данные — начнём заново */ }
  return null;
}

let saved: Saved = read() ?? (() => {
  const s: Saved = { v: 2, updated: 0, data: emptyData() };
  seed(new Game(s.data, memorySink(s.data), today()));
  return s;
})();

// ---- облачное сохранение в базе артефакта Claude ----
interface DocRef { get(): Promise<{ exists: boolean; data(): any; metadata?: { fromCache?: boolean } }>; set(v: unknown): Promise<void> }
let remote: DocRef | null = null;
let saving = false;
let again = false;
let pending = false;
const listeners: (() => void)[] = [];
export const onExternalChange = (fn: () => void) => { listeners.push(fn); };

async function push() {
  if (!remote) return;
  if (saving) { again = true; return; }
  saving = true;
  try { await remote.set({ s: JSON.stringify(saved), updated: saved.updated }); } catch { /* повторим при следующем сохранении */ }
  saving = false;
  if (again) { again = false; push(); }
}

function persist() {
  pending = false;
  saved.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* приватный режим */ }
  push();
  summarySoon();
}

// ---- сводка для админ-панели (онлайн-режим) ----
let summaryTimer: ReturnType<typeof setTimeout> | undefined;
function summarySoon() {
  if (!remote) return;
  clearTimeout(summaryTimer);
  summaryTimer = setTimeout(summary, 1500);
}
function summary() {
  try {
    const g = new Game(saved.data, memorySink(saved.data), today());
    const p = g.profile();
    const st = g.story();
    publishSummary({
      name: p.user.name, hero: p.user.hero, equipped: p.user.equipped as Record<string, string>, petStage: p.petStage, level: p.level, rank: p.rank, xp: p.xp, gold: p.gold, quests: p.total,
      streak: p.streak, bestStreak: p.bestStreak, story: p.user.story, chapters: st.roster.reduce((a, h) => a + h.done, 0),
      heroes: st.roster.filter(h => h.unlocked).length,
      achievements: p.achievements.filter(a => a.unlocked).length, achievementsTotal: p.achievements.length,
      stats: p.stats, days: Object.fromEntries(p.activity.filter(a => a.count).map(a => [a.day, a.count])), tz: tz(),
    });
  } catch { /* сводка не важна для игры */ }
}

/** Выполнить действие движка над локальными данными. */
export async function runLocal<T extends object>(fn: (g: Game) => T) {
  const sink = memorySink(saved.data, () => { if (!pending) { pending = true; queueMicrotask(persist); } });
  const g = new Game(saved.data, sink, today());
  try {
    const freezesUsed = g.settle();
    const result = fn(g);
    return { ...result, freezesUsed, state: g.state() };
  } catch (e) {
    if (e instanceof GameError) throw new ApiError(e.status, e.message, e.code);
    throw e;
  }
}

/** Подключиться к базе артефакта. Возвращает true, если прогресс сохраняется в аккаунте. */
export async function connectCloud(): Promise<boolean> {
  try {
    const claude = (window as any).claude;
    if (!claude?.use) return false;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return false;
    const id = await user.id();
    if (!id) return false;
    await startOnline(db, user, id);
    const ref: DocRef = db.doc(`data/users/${id}/${CLOUD_DOC}`);
    const snap = await ref.get();
    if (snap.exists) {
      const r = snap.data();
      if (r?.s && (r.updated ?? 0) > (saved.updated ?? 0)) {
        const parsed = JSON.parse(r.s);
        if (parsed?.v === 2 && parsed.data?.quests) {
          saved = parsed;
          try { localStorage.setItem(KEY, r.s); } catch { /* ignore */ }
          listeners.forEach(fn => fn());
        }
      }
      remote = ref;
      if ((saved.updated ?? 0) > (r?.updated ?? 0)) push();
    } else if (!snap.metadata?.fromCache) {
      remote = ref;
      if (saved.updated) push();
    }
    if (remote) summary();
    return !!remote;
  } catch {
    return false;
  }
}

/**
 * Хранилище для автономного режима (без сервера): всё состояние — один объект.
 * Сохраняется в localStorage и, если страница открыта как артефакт Claude, в базе артефакта.
 */
import type { Stat } from '../types';

export interface LQuest { id: number; title: string; difficulty: number; stat: Stat; daily: boolean; createdAt: number }
export interface LCompletion { id: number; questId: number | null; title: string; difficulty: number; stat: Stat | ''; xp: number; gold: number; day: string; at: number; kind: 'quest' | 'bonus' }
export interface LReward { id: number; title: string; cost: number; createdAt: number }
export interface LPurchase { id: number; rewardId: number | null; title: string; cost: number; day: string; at: number }

export interface LState {
  v: 1;
  updated: number;
  nextId: number;
  name: string;
  hero?: string;
  quests: LQuest[];
  completions: LCompletion[];
  rewards: LReward[];
  purchases: LPurchase[];
}

const KEY = 'questlog.local.v1';

function starter(): LState {
  const t = Date.now();
  let id = 1;
  const q = (title: string, difficulty: number, stat: Stat, daily: boolean, i: number): LQuest => ({ id: id++, title, difficulty, stat, daily, createdAt: t - i });
  const r = (title: string, cost: number, i: number): LReward => ({ id: id++, title, cost, createdAt: t + i });
  const quests = [
    q('Выпить 2 литра воды', 0, 'body', true, 0),
    q('Прочитать 20 страниц', 1, 'mind', true, 1),
    q('10 минут без телефона перед сном', 0, 'spirit', true, 2),
    q('Пробежать 5 км', 2, 'body', false, 3),
    q('Разобрать рабочую почту', 1, 'skill', false, 4),
  ];
  const rewards = [r('Серия любимого сериала', 30, 0), r('Вкусный кофе', 50, 1), r('Вечер видеоигр', 120, 2)];
  return { v: 1, updated: 0, nextId: id, name: '', quests, completions: [], rewards, purchases: [] };
}

function readLocal(): LState | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && s.v === 1 && Array.isArray(s.completions) ? s : null;
  } catch { return null; }
}

export let state: LState = readLocal() ?? starter();

// ---- облачное сохранение в базе артефакта Claude (если доступно) ----
interface DocRef { get(): Promise<{ exists: boolean; data(): any; metadata?: { fromCache?: boolean } }>; set(v: unknown): Promise<void> }
let remote: DocRef | null = null;
let saving = false;
let again = false;
let listeners: (() => void)[] = [];
export const onExternalChange = (fn: () => void) => { listeners.push(fn); };

async function push() {
  if (!remote) return;
  if (saving) { again = true; return; }
  saving = true;
  try { await remote.set({ s: JSON.stringify(state), updated: state.updated }); } catch { /* попробуем при следующем сохранении */ }
  saving = false;
  if (again) { again = false; push(); }
}

export function save() {
  state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* приватный режим */ }
  push();
}

export const nextId = () => state.nextId++;

/** Подключиться к базе артефакта. Возвращает true, если прогресс сохраняется в аккаунте. */
export async function connectCloud(): Promise<boolean> {
  try {
    const claude = (window as any).claude;
    if (!claude?.use) return false;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return false;
    const id = await user.id();
    if (!id) return false;
    const ref: DocRef = db.doc(`data/users/${id}/game-v2`);
    const snap = await ref.get();
    if (snap.exists) {
      const r = snap.data();
      if (r?.s && (r.updated ?? 0) > (state.updated ?? 0)) {
        const parsed = JSON.parse(r.s);
        if (parsed?.v === 1 && Array.isArray(parsed.completions)) {
          state = parsed;
          try { localStorage.setItem(KEY, r.s); } catch { /* ignore */ }
          listeners.forEach(fn => fn());
        }
      }
      remote = ref;
      if ((state.updated ?? 0) > (r?.updated ?? 0)) push();
    } else if (!snap.metadata?.fromCache) {
      remote = ref;
      if (state.updated) push();
    }
    return !!remote;
  } catch {
    return false;
  }
}

import type { GameState, Gained, QuestInput, RewardInput, Slot, User } from './types';
import { ApiError } from './api-error';
import { runLocal } from './local/store';
import { online, onlineAdmin, onlineFriends } from './local/online';

export { ApiError };

/** Автономный режим: без сервера, тот же движок работает в браузере (сборка `npm run build:local`). */
export const isLocal = import.meta.env.VITE_LOCAL === '1';

const TOKEN_KEY = 'questlog.token';
const BASE = (import.meta.env.VITE_API_URL ?? '') + '/api';

export const token = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* приватный режим */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'X-Timezone': timeZone() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const t = token.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Нет связи с сервером. Проверьте интернет.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && t && !path.startsWith('/auth/')) { token.clear(); onUnauthorized(); }
    throw new ApiError(res.status, data.error ?? 'Ошибка сервера', data.code);
  }
  return data as T;
}

/** Каждое игровое действие возвращает своё поле и полное новое состояние игры. */
export type Res<T = object> = T & { state: GameState; freezesUsed: number };
type Auth = { token: string; user: User };

const remote = {
  register: (email: string, password: string, name: string) => req<Auth>('POST', '/auth/register', { email, password, name, tz: timeZone() }),
  login: (email: string, password: string) => req<Auth>('POST', '/auth/login', { email, password }),
  updateMe: (data: { name?: string; hero?: string; story?: boolean }) => req<User>('PATCH', '/auth/me', data),
  changePassword: (current: string, next: string) => req<void>('POST', '/auth/password', { current, next }),
  deleteMe: (password: string) => req<void>('DELETE', '/auth/me', { password }),
  pushKey: () => req<{ publicKey: string }>('GET', '/push/key'),
  subscribe: (sub: PushSubscriptionJSON) => req<void>('POST', '/push/subscribe', sub),
  unsubscribe: (endpoint: string) => req<void>('POST', '/push/unsubscribe', { endpoint }),

  state: () => req<GameState>('GET', '/state'),
  createQuest: (q: QuestInput) => req<Res>('POST', '/quests', q),
  updateQuest: (id: number, q: Partial<QuestInput>) => req<Res>('PATCH', `/quests/${id}`, q),
  deleteQuest: (id: number) => req<Res>('DELETE', `/quests/${id}`),
  reorder: (ids: number[]) => req<Res>('PUT', '/quests/order', { ids }),
  complete: (id: number) => req<Res<{ gained: Gained; levelUp: number | null }>>('POST', `/quests/${id}/complete`),
  uncomplete: (id: number) => req<Res>('DELETE', `/quests/${id}/complete`),
  toggleStep: (id: number, step: number, done: boolean) => req<Res>('PATCH', `/quests/${id}/steps/${step}`, { done }),

  createGoal: (title: string) => req<Res<{ goal: { id: number } }>>('POST', '/goals', { title }),
  updateGoal: (id: number, title: string) => req<Res>('PATCH', `/goals/${id}`, { title }),
  deleteGoal: (id: number) => req<Res>('DELETE', `/goals/${id}`),

  createReward: (r: RewardInput) => req<Res>('POST', '/rewards', r),
  updateReward: (id: number, r: Partial<RewardInput>) => req<Res>('PATCH', `/rewards/${id}`, r),
  deleteReward: (id: number) => req<Res>('DELETE', `/rewards/${id}`),
  buyReward: (id: number) => req<Res<{ purchaseId: number }>>('POST', `/rewards/${id}/buy`),
  buyItem: (id: string) => req<Res<{ purchaseId: number }>>('POST', `/items/${id}/buy`),
  equip: (slot: Slot, item: string | null) => req<Res>('PUT', '/equipment', { slot, item }),
  buyFreeze: () => req<Res<{ purchaseId: number }>>('POST', '/freezes/buy'),
  cancelPurchase: (id: number) => req<Res>('DELETE', `/purchases/${id}`),

  learnSkill: (id: string) => req<Res>('POST', `/skills/${id}`),
  claimChallenge: (key: string) => req<Res<{ gained: { xp: number; gold: number } }>>('POST', `/challenges/${key}/claim`),
  claimBoss: () => req<Res<{ gained: { xp: number; gold: number } }>>('POST', '/boss/claim'),
  claimFocus: (minutes: number, startedAt: number) => req<Res<{ gained: { xp: number; gold: number }; crystal: string; levelUp: number | null }>>('POST', '/focus/claim', { minutes, startedAt }),
  claimStory: (n: number) => req<Res<{ gained: { xp: number; gold: number }; item: { id: string; slot: string; title: string } | null; unlocked: string | null; chapter: number; levelUp: number | null }>>('POST', `/story/${n}/claim`),
};

const notLocal = () => Promise.reject(new ApiError(400, 'Недоступно в версии без сервера'));

/** Те же действия поверх движка в браузере. */
const local: typeof remote = {
  register: notLocal, login: notLocal, changePassword: notLocal, deleteMe: notLocal,
  pushKey: notLocal, subscribe: notLocal, unsubscribe: notLocal,
  updateMe: async d => {
    const r = await runLocal(g => g.setUser(d));
    const u = r.state.profile.user;
    return { id: 1, name: u.name, email: '', tz: timeZone(), hero: u.hero };
  },
  state: async () => (await runLocal(() => ({}))).state,
  createQuest: q => runLocal(g => g.createQuest(q)),
  updateQuest: (id, q) => runLocal(g => g.updateQuest(id, q)),
  deleteQuest: id => runLocal(g => g.deleteQuest(id)),
  reorder: ids => runLocal(g => g.reorder(ids)),
  complete: id => runLocal(g => g.complete(id)),
  uncomplete: id => runLocal(g => g.uncomplete(id)),
  toggleStep: (id, step, done) => runLocal(g => g.toggleStep(id, step, done)),
  createGoal: title => runLocal(g => g.createGoal(title)),
  updateGoal: (id, title) => runLocal(g => g.updateGoal(id, title)),
  deleteGoal: id => runLocal(g => g.deleteGoal(id)),
  createReward: r => runLocal(g => g.createReward(r)),
  updateReward: (id, r) => runLocal(g => g.updateReward(id, r)),
  deleteReward: id => runLocal(g => g.deleteReward(id)),
  buyReward: id => runLocal(g => g.buyReward(id)),
  buyItem: id => runLocal(g => g.buyItem(id)),
  equip: (slot, item) => runLocal(g => g.equip(slot, item)),
  buyFreeze: () => runLocal(g => g.buyFreeze()),
  cancelPurchase: id => runLocal(g => g.cancelPurchase(id)),
  learnSkill: id => runLocal(g => g.learnSkill(id)),
  claimChallenge: key => runLocal(g => g.claimChallenge(key)),
  claimBoss: () => runLocal(g => g.claimBoss()),
  claimStory: n => runLocal(g => g.claimStory(n)),
  claimFocus: (minutes, startedAt) => runLocal(g => g.claimFocus(minutes, startedAt)),
};

export const api = isLocal ? local : remote;

// ---------- публичные настройки и админ-панель (только версия с сервером) ----------

export interface AppConfig { registration: boolean; announcement: string }
export const appConfig = (): Promise<AppConfig> => isLocal ? Promise.resolve(online.config) : req<AppConfig>('GET', '/auth/config');
/** В артефакте игрок — это аккаунт Claude; администратор — владелец или редактор артефакта. */
export const me = (): Promise<User | null> => isLocal
  ? Promise.resolve(online.connected ? { id: online.id!, name: '', email: '', tz: timeZone(), hero: null, role: online.admin ? 'admin' : 'user' } : null)
  : req<User>('GET', '/auth/me');

export interface AdminStats {
  users: number; newWeek: number; activeDay: number; activeWeek: number; blocked: number; storyOff: number;
  quests: number; questsDay: number;
  signups: { day: string; n: number }[]; completions: { day: string; n: number }[];
  heroes: { id: string; n: number }[];
}
export interface AdminUser {
  id: number | string; name: string; email: string; role: 'user' | 'admin'; blocked: boolean;
  createdAt: number; lastSeen: number | null; hero: string; xp: number; level: number; quests: number;
}
export interface AdminUserDetail extends Omit<AdminUser, 'quests'> {
  tz: string; story: boolean; rank: string; gold: number; streak: number; bestStreak: number; quests: number;
  stats: Record<string, number>; achievements: number; achievementsTotal: number; heroes: number; chapters: number;
  log: { type: string; id: number; title: string; amount: number; gold: number; at: number }[];
}

const remoteAdmin = {
  stats: () => req<AdminStats>('GET', '/admin/stats'),
  users: (p: { q?: string; sort?: 'new' | 'seen' | 'xp'; offset?: number }) =>
    req<{ total: number; users: AdminUser[] }>('GET', '/admin/users?' + new URLSearchParams(Object.entries(p).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))),
  user: (id: number | string) => req<AdminUserDetail>('GET', `/admin/users/${id}`),
  update: (id: number | string, patch: { role?: 'user' | 'admin'; blocked?: boolean }) => req<{ ok: true }>('PATCH', `/admin/users/${id}`, patch),
  resetPassword: (id: number | string, password: string) => req<void>('POST', `/admin/users/${id}/password`, { password }),
  remove: (id: number | string) => req<void>('DELETE', `/admin/users/${id}`),
  settings: () => req<AppConfig>('GET', '/admin/settings'),
  saveSettings: (s: Partial<AppConfig>) => req<AppConfig>('PUT', '/admin/settings', s),
};

export const admin: typeof remoteAdmin = isLocal ? onlineAdmin : remoteAdmin;

// ---------- друзья ----------

export interface Friend {
  id: number | string; name: string; hero: string; equipped: Record<string, string>; petStage: number;
  level: number; rank: string; xp: number; quests: number; streak: number;
  /** Квестов за последние 7 дней. */
  week: number;
  lastSeen: number | null;
  /** Я уже подбодрил его за последние сутки. */
  cheered: boolean;
  /** Когда он подбодрил меня (за последние сутки). */
  cheeredMe: number | null;
}
export interface FriendsState { code: string; friends: Friend[]; incoming: Friend[]; outgoing: Friend[]; suggestions: Friend[] }

const remoteFriends = {
  list: () => req<FriendsState>('GET', '/friends'),
  add: (code: string) => req<{ name: string; mutual: boolean }>('POST', '/friends', { code }),
  addById: (_id: number | string): Promise<{ name: string; mutual: boolean }> => Promise.reject(new ApiError(400, 'Добавляйте друзей по коду')),
  accept: (id: number | string) => req<{ ok: true }>('POST', `/friends/${id}/accept`),
  remove: (id: number | string) => req<void>('DELETE', `/friends/${id}`),
  cheer: (id: number | string) => req<{ ok: true }>('POST', `/friends/${id}/cheer`),
};

export const friends: typeof remoteFriends = isLocal ? onlineFriends : remoteFriends;

import type { Profile, Quest, QuestInput, Reward, RewardInput, User } from './types';
import { ApiError } from './api-error';
import { localApi } from './local/localApi';

export { ApiError };

/** Автономный режим: без сервера, расчёт в браузере (сборка `npm run build:local`). */
export const isLocal = import.meta.env.VITE_LOCAL === '1';

const TOKEN_KEY = 'questlog.token';
const BASE = (import.meta.env.VITE_API_URL ?? '') + '/api';


export const token = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* приватный режим */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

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
    if (res.status === 401 && t) { token.clear(); onUnauthorized(); }
    throw new ApiError(res.status, data.error ?? 'Ошибка сервера', data.code);
  }
  return data as T;
}

type Auth = { token: string; user: User };
type WithProfile<T = object> = T & { profile: Profile };

const remoteApi = {
  register: (email: string, password: string, name: string) =>
    req<Auth>('POST', '/auth/register', { email, password, name, tz: timeZone() }),
  login: (email: string, password: string) => req<Auth>('POST', '/auth/login', { email, password }),
  updateMe: (data: { name?: string; tz?: string; hero?: string }) => req<User>('PATCH', '/auth/me', data),
  changePassword: (current: string, next: string) => req<void>('POST', '/auth/password', { current, next }),
  deleteMe: (password: string) => req<void>('DELETE', '/auth/me', { password }),
  state: () => req<{ profile: Profile; quests: Quest[]; rewards: Reward[] }>('GET', '/state'),

  createQuest: (q: QuestInput) => req<Quest>('POST', '/quests', q),
  updateQuest: (id: number, q: Partial<QuestInput>) => req<Quest>('PATCH', `/quests/${id}`, q),
  deleteQuest: (id: number) => req<void>('DELETE', `/quests/${id}`),
  complete: (id: number) => req<WithProfile<{ quest: Quest; gained: { xp: number; gold: number; bonus: boolean }; levelUp: number | null }>>('POST', `/quests/${id}/complete`),
  uncomplete: (id: number) => req<WithProfile<{ quest: Quest }>>('DELETE', `/quests/${id}/complete`),

  createReward: (r: RewardInput) => req<Reward>('POST', '/rewards', r),
  updateReward: (id: number, r: Partial<RewardInput>) => req<Reward>('PATCH', `/rewards/${id}`, r),
  deleteReward: (id: number) => req<void>('DELETE', `/rewards/${id}`),
  buy: (id: number) => req<WithProfile<{ purchaseId: number }>>('POST', `/rewards/${id}/buy`),
  cancelPurchase: (id: number) => req<WithProfile>('DELETE', `/purchases/${id}`),
};

export const api: typeof remoteApi = isLocal ? { ...remoteApi, ...localApi } : remoteApi;

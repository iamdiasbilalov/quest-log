import { api, isLocal } from './api';

/** Поддерживает ли устройство пуш-уведомления (на iPhone — только игра, установленная на экран «Домой»). */
export function pushSupport(): { ok: boolean; why?: string } {
  if (isLocal) return { ok: false, why: 'В версии без сервера уведомления недоступны.' };
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    const ios = /iPhone|iPad/.test(navigator.userAgent);
    return { ok: false, why: ios ? 'На iPhone уведомления работают, когда игра установлена на экран «Домой» (iOS 16.4 и новее).' : 'Этот браузер не поддерживает уведомления.' };
  }
  return { ok: true };
}

function keyBytes(base64: string) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

export async function pushEnabled() {
  if (!pushSupport().ok) return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(await reg?.pushManager.getSubscription()) && Notification.permission === 'granted';
}

export async function enablePush() {
  const sup = pushSupport();
  if (!sup.ok) throw new Error(sup.why);
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Уведомления запрещены. Разрешите их в настройках iPhone → Уведомления.');
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await api.pushKey();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  await api.subscribe(sub.toJSON());
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await api.unsubscribe(sub.endpoint).catch(() => {});
  await sub.unsubscribe();
}

import { useEffect, useState, type FormEvent } from 'react';
import { api, isLocal } from '../api';
import { disablePush, enablePush, pushEnabled, pushSupport } from '../push';
import { setSound, soundOn } from '../sound';
import { Sheet } from './Sheet';
import { modeTitle } from './StoryMode';

interface Props {
  name: string;
  email?: string;
  cloud?: boolean;
  story: boolean;
  isAdmin?: boolean;
  onAdmin?: () => void;
  /** Открыть выбор режима игры (с сюжетом или без). */
  onMode: () => void;
  onRenamed: () => void;
  onLogout: () => void;
  onClose: () => void;
}

export function SettingsSheet({ name: initial, email, cloud, story, isAdmin, onAdmin, onMode, onRenamed, onLogout, onClose }: Props) {
  const [name, setName] = useState(initial);
  const [sound, setSnd] = useState(soundOn());
  const [push, setPush] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [delPass, setDelPass] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const support = pushSupport();

  useEffect(() => { pushEnabled().then(setPush).catch(() => {}); }, []);

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true); setMsg(null);
    try { const ok = await fn(); if (ok) setMsg({ text: ok, ok: true }); }
    catch (e) { setMsg({ text: (e as Error).message, ok: false }); }
    finally { setBusy(false); }
  };

  const rename = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === initial) return;
    run(async () => { await api.updateMe({ name: name.trim() }); onRenamed(); return 'Имя сохранено'; });
  };
  const togglePush = () => run(async () => {
    if (push) { await disablePush(); setPush(false); return 'Напоминания выключены'; }
    await enablePush(); setPush(true); return 'Напоминания включены';
  });
  const password = (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 6) return setMsg({ text: 'Новый пароль — минимум 6 символов', ok: false });
    run(async () => { await api.changePassword(current, next); setCurrent(''); setNext(''); return 'Пароль изменён'; });
  };
  const remove = (e: FormEvent) => {
    e.preventDefault();
    run(async () => { await api.deleteMe(delPass); onLogout(); });
  };

  return (
    <Sheet onClose={onClose}>
      <h3>Настройки</h3>
      <p className="note" style={{ marginTop: -8 }}>
        {isLocal ? (cloud ? 'Прогресс сохраняется в вашем аккаунте Claude и виден только вам.' : 'Прогресс сохраняется на этом устройстве.') : email}
      </p>

      {isAdmin && <button type="button" className="btn ghost wide admin-open" onClick={onAdmin}>Админ-панель</button>}

      <form onSubmit={rename}>
        <label htmlFor="acc-name">Имя героя</label>
        <div className="row">
          <input id="acc-name" type="text" maxLength={40} placeholder="Как зовут героя" value={name} onChange={e => setName(e.target.value)} />
          <button className="btn ghost" disabled={busy || !name.trim() || name.trim() === initial}>Сохранить</button>
        </div>
      </form>

      <button type="button" className="toggle-row nav-row" onClick={onMode}>
        <div><b>Режим игры</b><small>{story ? 'История в главах, герои приходят по сюжету' : 'Только квесты, герои открываются с уровнем'}</small></div>
        <span className="nav-val">{modeTitle(story)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      </button>
      <div className="toggle-row">
        <div><b>Звуки</b><small>Звук при выполнении, покупке и новом уровне</small></div>
        <button className={`tgl${sound ? ' on' : ''}`} role="switch" aria-checked={sound} aria-label="Звуки"
          onClick={() => { setSound(!sound); setSnd(!sound); }}><i /></button>
      </div>
      <div className="toggle-row">
        <div><b>Напоминания</b><small>{support.ok ? 'Уведомление в заданное у квеста время' : support.why}</small></div>
        <button className={`tgl${push ? ' on' : ''}`} role="switch" aria-checked={push} aria-label="Напоминания"
          disabled={!support.ok || busy} onClick={togglePush}><i /></button>
      </div>

      {!isLocal && <form onSubmit={password}>
        <label htmlFor="acc-cur">Сменить пароль</label>
        <input id="acc-cur" type="password" autoComplete="current-password" placeholder="Текущий пароль" value={current} onChange={e => setCurrent(e.target.value)} />
        <input type="password" autoComplete="new-password" placeholder="Новый пароль" aria-label="Новый пароль" style={{ marginTop: 8 }} value={next} onChange={e => setNext(e.target.value)} />
        <button className="btn ghost wide" disabled={busy || !current || !next}>Изменить пароль</button>
      </form>}

      {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}

      <div className="prow">
        <button type="button" className="btn ghost" onClick={onClose}>Закрыть</button>
        {!isLocal && <button type="button" className="btn" onClick={onLogout}>Выйти</button>}
      </div>

      {!isLocal && (!showDelete
        ? <button type="button" className="danger" onClick={() => setShowDelete(true)}>Удалить аккаунт</button>
        : <form onSubmit={remove} className="dangerzone">
          <p>Герой, квесты, цели, награды и вся история будут удалены навсегда. Введите пароль для подтверждения.</p>
          <input type="password" autoComplete="current-password" placeholder="Пароль" aria-label="Пароль для удаления" value={delPass} onChange={e => setDelPass(e.target.value)} />
          <button className="danger" disabled={busy || !delPass}>Удалить навсегда</button>
        </form>)}
    </Sheet>
  );
}

import { useState, type FormEvent } from 'react';
import { api } from '../api';
import type { User } from '../types';
import { Sheet } from './Sheet';

interface Props {
  user: User;
  local?: boolean;
  cloud?: boolean;
  onRenamed: (u: User) => void;
  onLogout: () => void;
  onDeleted: () => void;
  onClose: () => void;
}

export function AccountSheet({ user, local, cloud, onRenamed, onLogout, onDeleted, onClose }: Props) {
  const [name, setName] = useState(user.name);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [delPass, setDelPass] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true); setMsg(null);
    try { const ok = await fn(); if (ok) setMsg({ text: ok, ok: true }); }
    catch (e) { setMsg({ text: (e as Error).message, ok: false }); }
    finally { setBusy(false); }
  };

  const rename = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === user.name) return;
    run(async () => { onRenamed(await api.updateMe({ name: name.trim() })); return 'Имя сохранено'; });
  };
  const password = (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 6) return setMsg({ text: 'Новый пароль — минимум 6 символов', ok: false });
    run(async () => { await api.changePassword(current, next); setCurrent(''); setNext(''); return 'Пароль изменён'; });
  };
  const remove = (e: FormEvent) => {
    e.preventDefault();
    run(async () => { await api.deleteMe(delPass); onDeleted(); });
  };

  return (
    <Sheet onClose={onClose}>
      <h3>Аккаунт</h3>
      <p className="note" style={{ marginTop: -8 }}>
        {local ? (cloud ? 'Прогресс сохраняется в вашем аккаунте Claude и виден только вам.' : 'Прогресс сохраняется на этом устройстве.') : user.email}
      </p>

      <form onSubmit={rename}>
        <label htmlFor="acc-name">Имя героя</label>
        <div className="row">
          <input id="acc-name" type="text" maxLength={40} value={name} onChange={e => setName(e.target.value)} />
          <button className="btn ghost" disabled={busy || !name.trim() || name.trim() === user.name}>Сохранить</button>
        </div>
      </form>

      {!local && <form onSubmit={password}>
        <label htmlFor="acc-cur">Сменить пароль</label>
        <input id="acc-cur" type="password" autoComplete="current-password" placeholder="Текущий пароль" value={current} onChange={e => setCurrent(e.target.value)} />
        <input type="password" autoComplete="new-password" placeholder="Новый пароль" aria-label="Новый пароль" style={{ marginTop: 8 }}
          value={next} onChange={e => setNext(e.target.value)} />
        <button className="btn ghost wide" disabled={busy || !current || !next}>Изменить пароль</button>
      </form>}

      {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}

      <div className="prow">
        <button type="button" className="btn ghost" onClick={onClose}>Закрыть</button>
        {!local && <button type="button" className="btn" onClick={onLogout}>Выйти</button>}
      </div>

      {!local && (!showDelete
        ? <button type="button" className="danger" onClick={() => setShowDelete(true)}>Удалить аккаунт</button>
        : (
          <form onSubmit={remove} className="dangerzone">
            <p>Герой, квесты, награды и вся история будут удалены навсегда. Введите пароль для подтверждения.</p>
            <input type="password" autoComplete="current-password" placeholder="Пароль" aria-label="Пароль для удаления"
              value={delPass} onChange={e => setDelPass(e.target.value)} />
            <button className="danger" disabled={busy || !delPass}>Удалить навсегда</button>
          </form>
        ))}
    </Sheet>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { admin, isLocal, type AdminStats, type AdminUser, type AdminUserDetail, type AppConfig } from '../api';
import { STATS } from '../types';
import { Avatar, heroById } from './Avatar';
import { Sheet } from './Sheet';

/** Админ-панель: сводка, игроки и настройки. Открывается из настроек у администраторов. */
export function AdminPanel({ myId, onClose }: { myId?: number | string; onClose: () => void }) {
  const [view, setView] = useState<'stats' | 'users' | 'settings'>('stats');
  return (
    <div className="admin">
      <header className="admin-top">
        <div className="wrap">
          <button type="button" className="admin-back" onClick={onClose}>← К игре</button>
          <h1>Админ-панель</h1>
        </div>
      </header>
      <main className="wrap">
        <div className="seg" role="tablist">
          {([['stats', 'Обзор'], ['users', 'Игроки'], ['settings', 'Настройки']] as const).map(([k, n]) => (
            <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{n}</button>
          ))}
        </div>
        {view === 'stats' && <StatsView />}
        {view === 'users' && <UsersView myId={myId} />}
        {view === 'settings' && <SettingsView />}
      </main>
    </div>
  );
}

// ---------- обзор ----------

function StatsView() {
  const [s, setS] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { admin.stats().then(setS).catch(e => setError(e.message)); }, []);
  if (error) return <p className="err">{error}</p>;
  if (!s) return <p className="note">Загрузка…</p>;
  const maxHero = Math.max(1, ...s.heroes.map(h => h.n));
  return <>
    <div className="tiles">
      <Tile label="Игроков" value={s.users} sub={`+${s.newWeek} за неделю`} />
      <Tile label="Заходили сегодня" value={s.activeDay} sub={`${s.activeWeek} за неделю`} />
      <Tile label="Квестов за сутки" value={s.questsDay} sub={`${s.quests} всего`} />
      <Tile label="Без сюжета" value={s.storyOff} sub={s.blocked ? `заблокировано: ${s.blocked}` : 'никто не заблокирован'} />
    </div>
    <Bars title="Регистрации" unit="рег." data={s.signups} />
    <Bars title="Выполненные квесты" unit="квест." data={s.completions} />
    <section className="panel-card">
      <h3>Кем играют</h3>
      <ul className="hbars">
        {s.heroes.map(h => (
          <li key={h.id} title={`${heroById(h.id).name}: ${h.n}`}>
            <span className="hb-ava"><Avatar hero={h.id} level={1} progress={0} ring={false} /></span>
            <span className="hb-name">{heroById(h.id).name}</span>
            <span className="hb-track"><i style={{ width: `${(h.n / maxHero) * 100}%` }} /></span>
            <b>{h.n}</b>
          </li>
        ))}
      </ul>
    </section>
  </>;
}

function Tile({ label, value, sub }: { label: string; value: number; sub: string }) {
  return <div className="tile"><small>{label}</small><b>{value}</b><span>{sub}</span></div>;
}

const shortDay = (d: string) => `${+d.slice(8, 10)}.${d.slice(5, 7)}`;

/** Столбики по дням за 2 недели: одна серия, подписи — только максимум и края оси. */
function Bars({ title, unit, data }: { title: string; unit: string; data: { day: string; n: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.n));
  const total = data.reduce((a, d) => a + d.n, 0);
  return (
    <section className="panel-card">
      <div className="pc-head"><h3>{title}</h3><span>{total} за 14 дней</span></div>
      <div className="vbars" role="img" aria-label={`${title} по дням: ${data.map(d => `${shortDay(d.day)} — ${d.n}`).join(', ')}`}>
        <span className="vb-max">{max}</span>
        {data.map(d => (
          <div key={d.day} className="vb" title={`${shortDay(d.day)}: ${d.n} ${unit}`}>
            <i style={{ height: `${(d.n / max) * 100}%` }} className={d.n ? '' : 'zero'} />
          </div>
        ))}
      </div>
      <div className="vb-axis"><span>{shortDay(data[0].day)}</span><span>{shortDay(data[data.length - 1].day)}</span></div>
    </section>
  );
}

// ---------- игроки ----------

export function ago(ts: number | null) {
  if (!ts) return 'никогда';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 2) return 'только что';
  if (m < 60) return `${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} дн назад`;
  return new Date(ts).toLocaleDateString('ru-RU');
}

function UsersView({ myId }: { myId?: number | string }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'new' | 'seen' | 'xp'>('new');
  const [list, setList] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<number | string | null>(null);

  const load = useCallback(async (offset = 0) => {
    try {
      const r = await admin.users({ q, sort, offset });
      setTotal(r.total);
      setList(prev => offset ? [...prev, ...r.users] : r.users);
      setError('');
    } catch (e) { setError((e as Error).message); }
  }, [q, sort]);
  useEffect(() => { const t = setTimeout(() => load(0), 250); return () => clearTimeout(t); }, [load]);

  return <>
    <div className="row admin-filters">
      <input type="search" placeholder="Имя или email" aria-label="Поиск игроков" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Сортировка" value={sort} onChange={e => setSort(e.target.value as typeof sort)}>
        <option value="new">Новые</option>
        <option value="seen">Недавно заходили</option>
        <option value="xp">По опыту</option>
      </select>
    </div>
    <p className="note">Найдено: {total}</p>
    {error && <p className="err">{error}</p>}
    <ul className="ulist">
      {list.map(u => (
        <li key={u.id}>
          <button type="button" onClick={() => setOpen(u.id)}>
            <span className="ul-ava"><Avatar hero={u.hero} level={u.level} progress={0} ring={false} /></span>
            <span className="ul-main">
              <b>{u.name}{u.id === myId && <em className="tag">вы</em>}{u.role === 'admin' && <em className="tag gold">админ</em>}{u.blocked && <em className="tag red">заблокирован</em>}</b>
              {u.email && <small>{isLocal ? `Аккаунт Claude: ${u.email}` : u.email}</small>}
              <small>Ур. {u.level} · {u.quests} квест. · был {ago(u.lastSeen)}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
    {list.length < total && <button type="button" className="btn ghost wide" onClick={() => load(list.length)}>Показать ещё</button>}
    {open !== null && <UserSheet id={open} me={open === myId} onClose={() => setOpen(null)} onChanged={() => load(0)} />}
  </>;
}

function UserSheet({ id, me, onClose, onChanged }: { id: number | string; me: boolean; onClose: () => void; onChanged: () => void }) {
  const [u, setU] = useState<AdminUserDetail | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pass, setPass] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  const reload = useCallback(() => admin.user(id).then(setU).catch(e => setMsg({ text: e.message, ok: false })), [id]);
  useEffect(() => { reload(); }, [reload]);

  const act = async (fn: () => Promise<unknown>, ok: string, close = false) => {
    setBusy(true); setMsg(null);
    try { await fn(); onChanged(); if (close) return onClose(); await reload(); setMsg({ text: ok, ok: true }); }
    catch (e) { setMsg({ text: (e as Error).message, ok: false }); }
    finally { setBusy(false); }
  };
  const reset = (e: FormEvent) => {
    e.preventDefault();
    act(() => admin.resetPassword(id, pass), `Пароль изменён. Сообщите игроку новый пароль: ${pass}`).then(() => setPass(''));
  };

  return (
    <Sheet onClose={onClose}>
      {!u ? <p className="note">{msg?.text ?? 'Загрузка…'}</p> : <>
        <div className="picked">
          <div className="picked-ava"><Avatar hero={u.hero} level={u.level} progress={0} ring={false} /></div>
          <div>
            <b className="display">{u.name}</b>
            {u.email && <p>{isLocal ? `Аккаунт Claude: ${u.email}` : u.email}</p>}
            <small>{u.role === 'admin' ? 'Администратор' : 'Игрок'}{u.blocked ? ' · заблокирован' : ''} · {heroById(u.hero).name}</small>
          </div>
        </div>
        <dl className="facts">
          <div><dt>Уровень</dt><dd>{u.level} · {u.rank}</dd></div>
          <div><dt>Опыт / монеты</dt><dd>{u.xp} XP · {u.gold}</dd></div>
          <div><dt>Квестов</dt><dd>{u.quests}</dd></div>
          <div><dt>Серия</dt><dd>{u.streak} дн. (лучшая {u.bestStreak})</dd></div>
          <div><dt>Сюжет</dt><dd>{u.story ? `${u.chapters} глав, героев ${u.heroes} из 10` : `выключен · героев ${u.heroes} из 10`}</dd></div>
          <div><dt>Достижения</dt><dd>{u.achievements} из {u.achievementsTotal}</dd></div>
          <div><dt>Характеристики</dt><dd>{STATS.map(s => `${s.name} ${u.stats[s.key] ?? 0}`).join(' · ')}</dd></div>
          <div><dt>Регистрация</dt><dd>{new Date(u.createdAt).toLocaleDateString('ru-RU')}</dd></div>
          <div><dt>Был в игре</dt><dd>{ago(u.lastSeen)}</dd></div>
          <div><dt>Часовой пояс</dt><dd>{u.tz}</dd></div>
        </dl>
        {isLocal && <p className="note">Квесты и история игрока видны только ему самому. Здесь — только сводка.</p>}
        {u.log.length > 0 && <details className="ulog">
          <summary>Последние действия</summary>
          <ul>{u.log.map(l => <li key={l.type + l.id}><span>{l.title}</span><small>{l.gold < 0 ? `${l.gold} мон.` : `+${l.amount} XP`} · {ago(l.at)}</small></li>)}</ul>
        </details>}

        {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}

        {!me && <div className="prow">
          <button type="button" className="btn ghost" disabled={busy}
            onClick={() => act(() => admin.update(id, { blocked: !u.blocked }), u.blocked ? 'Игрок разблокирован' : 'Игрок заблокирован')}>
            {u.blocked ? 'Разблокировать' : 'Заблокировать'}
          </button>
          {!isLocal && <button type="button" className="btn ghost" disabled={busy}
            onClick={() => act(() => admin.update(id, { role: u.role === 'admin' ? 'user' : 'admin' }), u.role === 'admin' ? 'Права администратора сняты' : 'Теперь это администратор')}>
            {u.role === 'admin' ? 'Снять админа' : 'Сделать админом'}
          </button>}
        </div>}
        {!isLocal && <form onSubmit={reset}>
          <label htmlFor="adm-pass">Новый пароль игроку</label>
          <div className="row">
            <input id="adm-pass" type="text" minLength={6} autoComplete="off" placeholder="Минимум 6 символов" value={pass} onChange={e => setPass(e.target.value)} />
            <button className="btn ghost" disabled={busy || pass.length < 6}>Сбросить</button>
          </div>
        </form>}
        {!me && (!confirmDel
          ? <button type="button" className="danger" onClick={() => setConfirmDel(true)}>{isLocal ? 'Убрать из списка' : 'Удалить игрока'}</button>
          : <div className="dangerzone">
            <p>{isLocal ? `Игрок «${u.name}» пропадёт из списка, пока снова не зайдёт в игру. Его прогресс останется у него.` : `Игрок «${u.name}» и вся его история будут удалены навсегда.`}</p>
            <div className="prow" style={{ marginTop: 0 }}>
              <button type="button" className="btn ghost" onClick={() => setConfirmDel(false)}>Отмена</button>
              <button type="button" className="btn" disabled={busy} onClick={() => act(() => admin.remove(id), '', true)}>Удалить</button>
            </div>
          </div>)}
        <div className="prow"><button type="button" className="btn ghost" onClick={onClose}>Закрыть</button></div>
      </>}
    </Sheet>
  );
}

// ---------- настройки ----------

function SettingsView() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { admin.settings().then(c => { setCfg(c); setText(c.announcement); }).catch(e => setMsg({ text: e.message, ok: false })); }, []);

  const save = async (patch: Partial<AppConfig>, ok: string) => {
    setBusy(true); setMsg(null);
    try { const c = await admin.saveSettings(patch); setCfg(c); setText(c.announcement); setMsg({ text: ok, ok: true }); }
    catch (e) { setMsg({ text: (e as Error).message, ok: false }); }
    finally { setBusy(false); }
  };
  if (!cfg) return msg ? <p className="err">{msg.text}</p> : <p className="note">Загрузка…</p>;

  return <>
    <div className="toggle-row">
      <div><b>{isLocal ? 'Набор новых игроков' : 'Регистрация открыта'}</b><small>{isLocal ? 'Когда выключено, новые люди увидят «набор закрыт». Те, кто уже играет, продолжают как обычно' : 'Когда выключено, новые игроки не смогут создать аккаунт. Вход работает как обычно'}</small></div>
      <button type="button" className={`tgl${cfg.registration ? ' on' : ''}`} role="switch" aria-checked={cfg.registration} aria-label={isLocal ? 'Набор новых игроков' : 'Регистрация открыта'}
        disabled={busy} onClick={() => save({ registration: !cfg.registration }, cfg.registration ? 'Регистрация закрыта' : 'Регистрация открыта')}><i /></button>
    </div>
    <label htmlFor="adm-ann">Объявление для всех игроков</label>
    <textarea id="adm-ann" rows={3} maxLength={300} placeholder="Например: в субботу обновление, игра будет недоступна 10 минут" value={text} onChange={e => setText(e.target.value)} />
    <p className="note">Показывается вверху вкладки «Квесты». Игрок может его скрыть. {300 - text.length} символов осталось.</p>
    <div className="prow">
      <button type="button" className="btn ghost" disabled={busy || !cfg.announcement} onClick={() => save({ announcement: '' }, 'Объявление убрано')}>Убрать</button>
      <button type="button" className="btn" disabled={busy || text.trim() === cfg.announcement} onClick={() => save({ announcement: text }, 'Объявление опубликовано')}>Опубликовать</button>
    </div>
    {msg && <p className={msg.ok ? 'ok' : 'err'} role="status">{msg.text}</p>}
  </>;
}

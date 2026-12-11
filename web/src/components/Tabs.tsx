import { useState, type ReactNode } from 'react';
import { DIFFICULTIES, STATS, type Profile, type Quest, type Reward } from '../types';

type Filter = 'active' | 'daily' | 'done';

export function QuestsTab({ quests, busy, onAdd, onToggle, onEdit }: {
  quests: Quest[]; busy: Set<number>;
  onAdd: () => void; onToggle: (q: Quest, el: HTMLElement) => void; onEdit: (q: Quest) => void;
}) {
  const [filter, setFilter] = useState<Filter>('active');
  const shown = quests.filter(q => filter === 'active' ? !q.done : filter === 'daily' ? q.daily : q.done);
  const empty = {
    active: 'Все квесты выполнены! Добавь новую цель и продолжай расти.',
    daily: 'Нет ежедневных квестов. Привычки дают больше всего опыта со временем.',
    done: 'Пока ничего не выполнено. Отметь первый квест!',
  }[filter];
  return (
    <section className="sec">
      <div className="shead"><h2>Квесты</h2><button className="btn" onClick={onAdd}>+ Квест</button></div>
      <div className="seg" role="tablist">
        {([['active', 'Активные'], ['daily', 'Ежедневные'], ['done', 'Готово']] as const).map(([k, n]) => (
          <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{n}</button>
        ))}
      </div>
      <div className="list">
        {shown.length === 0 && <div className="empty">{empty}</div>}
        {shown.map(q => (
          <div key={q.id} className={`item${q.done ? ' done' : ''}${busy.has(q.id) ? ' busy' : ''}`}>
            <button className="chk" aria-label={q.done ? 'Снять отметку' : 'Выполнить'} disabled={busy.has(q.id)}
              onClick={e => onToggle(q, e.currentTarget)}>
              <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#0c2a25" strokeWidth="3.5" fill="none" /></svg>
            </button>
            <div className="body">
              <div className="title">{q.title}</div>
              <div className="meta">
                <span className={`tag d${q.difficulty}`}>{DIFFICULTIES[q.difficulty].name} · +{q.xp} XP</span>
                <span>{STATS.find(s => s.key === q.stat)?.name}</span>
                {q.daily && <span>↻ каждый день</span>}
              </div>
            </div>
            <button className="more" aria-label="Изменить" onClick={() => onEdit(q)}>⋯</button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RewardsTab({ rewards, gold, onAdd, onBuy, onEdit }: {
  rewards: Reward[]; gold: number;
  onAdd: () => void; onBuy: (r: Reward, el: HTMLElement) => void; onEdit: (r: Reward) => void;
}) {
  return (
    <section className="sec">
      <div className="shead"><h2>Награды</h2><button className="btn" onClick={onAdd}>+ Награда</button></div>
      <p className="note" style={{ marginTop: -4 }}>Придумай, чем себя порадовать, и покупай за монеты из квестов.</p>
      <div className="list">
        {rewards.length === 0 && <div className="empty">Добавь награду — например, «Поход в кино» за 150 монет.</div>}
        {rewards.map(r => (
          <div key={r.id} className="item">
            <div className="body">
              <div className="title">{r.title}</div>
              <div className="meta"><span className="tag d3">{r.cost} монет</span></div>
            </div>
            <button className={`btn${gold < r.cost ? ' ghost' : ''}`} onClick={e => onBuy(r, e.currentTarget)}>Купить</button>
            <button className="more" aria-label="Изменить" onClick={() => onEdit(r)}>⋯</button>
          </div>
        ))}
      </div>
    </section>
  );
}

const fmtTime = (ts: number) => new Date(ts).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function HeroTab({ p, onLogout }: { p: Profile; onLogout: () => void }) {
  const max = Math.max(10, ...Object.values(p.stats));
  return (
    <section className="sec">
      <div className="shead"><h2>Герой</h2></div>
      <div className="grid2">
        {STATS.map(s => (
          <div className="st" key={s.key}>
            <small>{s.name}</small><b>{p.stats[s.key]}</b>
            <div className="sbar"><i style={{ width: `${(p.stats[s.key] / max) * 100}%`, background: s.color }} /></div>
          </div>
        ))}
        <div className="st"><small>Всего квестов</small><b>{p.total}</b></div>
        <div className="st"><small>Лучшая серия</small><b>{p.bestStreak} дн.</b></div>
      </div>

      <div className="shead" style={{ marginTop: 22 }}><h2>Достижения</h2></div>
      <div className="ach">
        {p.achievements.map(a => (
          <div key={a.id} className={`a${a.unlocked ? ' got' : ''}`}>
            <div className="ic">{a.icon}</div><b>{a.title}</b>{a.description}
          </div>
        ))}
      </div>

      <div className="shead" style={{ marginTop: 22 }}><h2>Журнал</h2></div>
      <ul className="log">
        {p.log.length === 0 && <li><span>Здесь появятся выполненные квесты</span><span /></li>}
        {p.log.map(e => (
          <li key={e.type + e.id}>
            <span>{e.type === 'purchase' ? '🎁 ' : ''}{e.title}</span>
            <span>{e.type === 'purchase' ? `−${e.amount} мон.` : `+${e.amount} XP`} · {fmtTime(e.at)}</span>
          </li>
        ))}
      </ul>

      <div className="account">
        <div><b>{p.user.name}</b><br /><small>{p.user.email}</small></div>
        <button className="btn ghost" onClick={onLogout}>Выйти</button>
      </div>
    </section>
  );
}

export type Tab = 'quests' | 'shop' | 'hero';

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const items: [Tab, string, ReactNode][] = [
    ['quests', 'Квесты', <svg key="q" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 9l2 2 4-4M8 16h8" /></svg>],
    ['shop', 'Награды', <svg key="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 10h16v10H4zM2 6h20v4H2zM12 6v14M12 6c-2-4-7-3-5 0M12 6c2-4 7-3 5 0" /></svg>],
    ['hero', 'Герой', <svg key="h" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></svg>],
  ];
  return (
    <nav className="tabs">
      {items.map(([k, n, icon]) => (
        <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => onChange(k)}>{icon}{n}</button>
      ))}
    </nav>
  );
}

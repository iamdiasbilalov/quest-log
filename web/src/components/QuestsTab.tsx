import { useRef, useState, type PointerEvent } from 'react';
import { api } from '../api';
import { fmtDay, useGame } from '../game';
import { FocusCard } from './Focus';
import { DIFFICULTIES, STATS, WEEKDAYS, type Profile, type Quest } from '../types';

type Filter = 'active' | 'repeat' | 'done';

export function daysLabel(days: number) {
  if (days === 127) return 'каждый день';
  if (days === 0b0011111) return 'по будням';
  if (days === 0b1100000) return 'по выходным';
  return WEEKDAYS.filter((_, i) => (days >> i) & 1).join(', ');
}

function DailyCard({ p }: { p: Profile }) {
  const { daily, chest } = p;
  return (
    <div className="cards2">
      {daily.total > 0 && (
        <div className={`daily${daily.bonusEarned ? ' earned' : ''}`}>
          <div className="daily-top">
            <b>Сегодня: {daily.done} из {daily.total}</b>
            <span>{daily.bonusEarned ? 'Бонус дня получен' : `Все — бонус +${daily.bonus.xp} XP`}</span>
          </div>
          <div className="dbar"><i style={{ width: `${(daily.done / daily.total) * 100}%` }} /></div>
        </div>
      )}
      <div className={`chest${chest ? ' open' : ''}`}>
        <ChestIcon open={!!chest} />
        <div>
          <b>Сундук дня</b>
          <small>{chest ? `Открыт: ${chest.xp ? `+${chest.xp} XP` : ''}${chest.gold ? `+${chest.gold} монет` : ''}` : 'Откроется за первый квест'}</small>
        </div>
      </div>
    </div>
  );
}

export function ChestIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 40 36" aria-hidden="true" className="chest-ic">
      <rect x="4" y="16" width="32" height="18" rx="3" fill="#a8652e" />
      {open
        ? <path d="M4 16l4-12h24l4 12z" fill="#c9843f" />
        : <path d="M4 16q0-12 16-12t16 12z" fill="#c9843f" />}
      <rect x="4" y="16" width="32" height="4" fill="#d4ad62" />
      <rect x="17" y="18" width="6" height="8" rx="1" fill="#d4ad62" />
      {open && <><circle cx="14" cy="10" r="2" fill="#d4ad62" /><circle cx="24" cy="8" r="2.5" fill="#d4ad62" /><circle cx="20" cy="12" r="1.5" fill="#f0dca8" /></>}
    </svg>
  );
}

export function QuestItem({ q, compact }: { q: Quest; compact?: boolean }) {
  const { s, busy, toggleQuest, openQuest, run } = useGame();
  const [open, setOpen] = useState(false);
  const goal = q.goalId ? s.goals.find(g => g.id === q.goalId) : null;
  const steps = q.checklist;
  const stepsDone = steps.filter(x => x.done).length;
  return (
    <div className={`item${q.done ? ' done' : ''}${busy.has(q.id) ? ' busy' : ''}${q.dueState === 'overdue' && !q.done ? ' overdue' : ''}`}>
      <div className="item-row">
        <button className="chk" aria-label={q.done ? 'Снять отметку' : 'Выполнить'} disabled={busy.has(q.id)} onClick={e => toggleQuest(q, e.currentTarget)}>
          <svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#131518" strokeWidth="3.5" fill="none" /></svg>
        </button>
        <button className="body" onClick={() => steps.length ? setOpen(!open) : openQuest(q)} aria-expanded={steps.length ? open : undefined}>
          <div className="title">{q.title}</div>
          <div className="meta">
            <span className={`tag d${q.difficulty}`}>{DIFFICULTIES[q.difficulty].name} · +{q.xp} XP</span>
            {!compact && <span>{STATS.find(x => x.key === q.stat)?.name}</span>}
            {q.daily && <span>↻ {daysLabel(q.days)}</span>}
            {q.due && <span className={q.dueState === 'overdue' && !q.done ? 'late' : ''}>{q.dueState === 'overdue' ? 'просрочен, ' : 'до '}{fmtDay(q.due)}</span>}
            {q.remindAt && <span>в {q.remindAt}</span>}
            {steps.length > 0 && <span className="tag steps">{stepsDone}/{steps.length} шагов</span>}
            {goal && !compact && <span className="tag goal">{goal.title}</span>}
            {q.streak >= 2 && <span className="tag streak">серия {q.streak}</span>}
          </div>
        </button>
        <button className="more" aria-label="Изменить" onClick={() => openQuest(q)}>⋯</button>
      </div>
      {open && steps.length > 0 && (
        <ul className="steps">
          {steps.map(st => (
            <li key={st.id}>
              <label>
                <input type="checkbox" checked={st.done} onChange={e => run(api.toggleStep(q.id, st.id, e.target.checked))} />
                <span>{st.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Режим порядка: перетаскивание за ручку (работает пальцем и мышью). */
function ReorderList({ quests, onDone }: { quests: Quest[]; onDone: (ids: number[]) => void }) {
  const [order, setOrder] = useState(quests.map(q => q.id));
  const [drag, setDrag] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const byId = new Map(quests.map(q => [q.id, q]));

  const move = (e: PointerEvent) => {
    if (drag === null || !listRef.current) return;
    const kids = [...listRef.current.children] as HTMLElement[];
    const i = order.indexOf(drag);
    const y = e.clientY;
    const prev = kids[i - 1]?.getBoundingClientRect();
    const next = kids[i + 1]?.getBoundingClientRect();
    if (prev && y < prev.top + prev.height / 2) setOrder(o => { const n = [...o]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; });
    else if (next && y > next.top + next.height / 2) setOrder(o => { const n = [...o]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; });
  };
  const shift = (i: number, d: number) => setOrder(o => {
    const j = i + d;
    if (j < 0 || j >= o.length) return o;
    const n = [...o]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });

  return (
    <>
      <p className="note">Перетаскивайте квесты за ручку ≡ или двигайте стрелками.</p>
      <div className="list" ref={listRef} onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {order.map((id, i) => (
          <div key={id} className={`item reorder${drag === id ? ' dragging' : ''}`}>
            <div className="item-row">
              <span className="handle" aria-hidden="true"
                onPointerDown={e => { (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId); setDrag(id); }}>≡</span>
              <div className="body"><div className="title">{byId.get(id)?.title}</div></div>
              <button className="more" aria-label="Выше" onClick={() => shift(i, -1)} disabled={i === 0}>↑</button>
              <button className="more" aria-label="Ниже" onClick={() => shift(i, 1)} disabled={i === order.length - 1}>↓</button>
            </div>
          </div>
        ))}
      </div>
      <div className="prow"><button className="btn" onClick={() => onDone(order)}>Готово</button></div>
    </>
  );
}

const GROUPS: { key: string; title: string; test: (q: Quest) => boolean }[] = [
  { key: 'overdue', title: 'Просрочено', test: q => q.dueState === 'overdue' },
  { key: 'today', title: 'Сегодня', test: q => q.dueState === 'today' },
  { key: 'none', title: 'Без срока', test: q => q.dueState === 'none' },
  { key: 'later', title: 'Позже', test: q => q.dueState === 'later' },
];

export function QuestsTab({ onFocus }: { onFocus?: () => void }) {
  const { s, openQuest, run } = useGame();
  const [filter, setFilter] = useState<Filter>('active');
  const [reorder, setReorder] = useState(false);
  const quests = s.quests;

  if (reorder) {
    return (
      <section className="sec">
        <div className="shead"><h2>Порядок</h2></div>
        <ReorderList quests={quests} onDone={async ids => { await run(api.reorder(ids)); setReorder(false); }} />
      </section>
    );
  }

  const active = quests.filter(q => !q.done && q.dueState !== 'off');
  const shown = filter === 'repeat' ? quests.filter(q => q.daily) : filter === 'done' ? quests.filter(q => q.done) : active;
  const empty = {
    active: 'Все квесты на сегодня выполнены! Добавь новую цель и продолжай расти.',
    repeat: 'Нет повторяющихся квестов. Привычки дают больше всего опыта со временем.',
    done: 'Пока ничего не выполнено. Отметь первый квест!',
  }[filter];

  return (
    <section className="sec">
      <div className="shead">
        <h2>Квесты</h2>
        <div className="btns">
          <button className="btn ghost" onClick={() => setReorder(true)} disabled={quests.length < 2}>Порядок</button>
          <button className="btn" onClick={() => openQuest()}>+ Квест</button>
        </div>
      </div>
      <div className="seg" role="tablist">
        {([['active', 'Активные'], ['repeat', 'Привычки'], ['done', 'Готово']] as const).map(([k, n]) => (
          <button key={k} role="tab" aria-selected={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{n}</button>
        ))}
      </div>
      {filter !== 'done' && <DailyCard p={s.profile} />}
      {filter === 'active' && onFocus && <FocusCard focus={s.focus} onOpen={onFocus} />}
      {shown.length === 0 && <div className="empty">{empty}</div>}
      {filter === 'active'
        ? GROUPS.map(g => {
          const list = shown.filter(g.test);
          if (!list.length) return null;
          return (
            <div key={g.key} className={`group g-${g.key}`}>
              <h4>{g.title} <span>{list.length}</span></h4>
              <div className="list">{list.map(q => <QuestItem key={q.id} q={q} />)}</div>
            </div>
          );
        })
        : <div className="list">{shown.map(q => <QuestItem key={q.id} q={q} />)}</div>}
      {filter === 'repeat' && shown.some(q => q.dueState === 'off') && <p className="note">Привычки, не запланированные на сегодня, не нужны для бонуса дня.</p>}
    </section>
  );
}

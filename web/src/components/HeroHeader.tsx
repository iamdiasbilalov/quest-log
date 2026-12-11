import type { Profile } from '../types';
import { Avatar, heroById } from './Avatar';

export function HeroHeader({ p, onAvatar }: { p: Profile; onAvatar: () => void }) {
  return (
    <header className="top">
      <div className="wrap">
        <div className="hrow">
          <button className="ava" onClick={onAvatar} aria-label="Сменить героя"><Avatar hero={p.user.hero} level={p.level} progress={p.xpInto / p.xpNeed} equipped={p.user.equipped} petStage={p.petStage} /></button>
          <div className="hinfo">
            <div className="rank">{p.user.name || heroById(p.user.hero).name} · {p.rank}</div>
            <h1>Уровень {p.level}</h1>
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={p.xpNeed} aria-valuenow={p.xpInto}>
              <i style={{ width: `${(p.xpInto / p.xpNeed) * 100}%` }} />
            </div>
            <div className="xpt"><span>{p.xpInto} / {p.xpNeed} XP</span><span>ещё {p.xpNeed - p.xpInto}</span></div>
          </div>
        </div>
        <div className="chips">
          <span className="chip" title="Монеты">
            <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#ffd23f" /><circle cx="10" cy="10" r="5" fill="none" stroke="#c99a00" strokeWidth="2" /></svg>
            {p.gold}
          </span>
          <span className="chip" title="Серия дней подряд">
            <svg viewBox="0 0 20 20"><path d="M10 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-6 1-9z" fill="#ff6b5a" /></svg>
            {p.streak} дн.
          </span>
          {p.freezes.owned > 0 && (
            <span className="chip" title="Заморозки серии">
              <svg viewBox="0 0 20 20"><path d="M10 2v16M3 6l14 8M17 6L3 14" stroke="#8fd3ff" strokeWidth="2.2" strokeLinecap="round" /></svg>
              {p.freezes.owned}
            </span>
          )}
          <span className="chip" title="Выполнено сегодня">
            <svg viewBox="0 0 20 20"><path d="M3 10l4 4 10-10" stroke="#7fe3c0" strokeWidth="3" fill="none" /></svg>
            {p.doneToday} сегодня
          </span>
        </div>
      </div>
    </header>
  );
}

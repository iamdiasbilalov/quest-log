import type { ReactNode } from 'react';
import { api } from '../api';
import { useGame } from '../game';
import { play } from '../sound';
import { STATS, STAT_NAMES, type Profile, type Stat } from '../types';
import { heroById } from './Avatar';

const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

function Activity({ data, today }: { data: Profile['activity']; today: string }) {
  const max = Math.max(50, ...data.map(d => d.xp));
  const week = data.slice(-7).reduce((a, d) => a + d.xp, 0);
  const prev = data.slice(0, 7).reduce((a, d) => a + d.xp, 0);
  const diff = week - prev;
  return (
    <div className="activity">
      <div className="act-head">
        <div><b className="display">{week} XP</b><small>за последние 7 дней</small></div>
        <span className={diff >= 0 ? 'up' : 'down'}>{diff >= 0 ? '+' : '−'}{Math.abs(diff)} к прошлой неделе</span>
      </div>
      <div className="bars" role="img" aria-label={`Опыт по дням за 14 дней, за неделю ${week}`}>
        {data.map(d => {
          const [y, m, dd] = d.day.split('-').map(Number);
          return (
            <div key={d.day} className={`col${d.day === today ? ' today' : ''}`} title={`${dd}.${String(m).padStart(2, '0')}: ${d.xp} XP, квестов: ${d.count}`}>
              <div className="track"><i style={{ height: `${(d.xp / max) * 100}%` }} /></div>
              <small>{WD[new Date(y, m - 1, dd).getDay()]}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const fmtTime = (ts: number) => new Date(ts).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function HeroTab({ onHero, onSettings, friends }: { onHero: () => void; onSettings: () => void; friends?: ReactNode }) {
  const { s, run, toast } = useGame();
  const p = s.profile;
  const max = Math.max(10, ...Object.values(p.stats));
  const hero = heroById(p.user.hero);
  const { skills } = p;
  return (
    <section className="sec">
      <div className="shead"><h2>Герой</h2><div className="btns"><button className="btn ghost" onClick={onHero}>Сменить героя</button><button className="btn ghost" onClick={onSettings}>Настройки</button></div></div>
      <Activity data={p.activity} today={p.today} />
      {friends}
      {p.perk && <p className="perk"><b>{hero.name}:</b> +{p.perk.percent}% опыта за квесты на «{STAT_NAMES[p.perk.stat as Stat]}»</p>}
      <div className="grid2">
        {STATS.map(st => (
          <div className={`st${p.perk?.stat === st.key ? ' fav' : ''}`} key={st.key}>
            <small>{st.name}</small><b>{p.stats[st.key]}</b>
            <div className="sbar"><i style={{ width: `${(p.stats[st.key] / max) * 100}%`, background: st.color }} /></div>
          </div>
        ))}
        <div className="st"><small>Всего квестов</small><b>{p.total}</b></div>
        <div className="st"><small>Серия / лучшая</small><b>{p.streak} / {p.bestStreak}</b></div>
      </div>

      <div className="shead" style={{ marginTop: 22 }}>
        <h2>Навыки</h2>
        <span className={`pill${skills.points ? ' hot' : ''}`}>{skills.points ? `Свободных очков: ${skills.points}` : 'Очко за каждый уровень'}</span>
      </div>
      <div className="skills">
        {skills.list.map(sk => (
          <div key={sk.id} className={`skill${sk.learned ? ' learned' : ''}${p.level < sk.level ? ' locked' : ''}`}>
            <div>
              <b>{sk.title}</b>
              <small>{sk.description}</small>
            </div>
            {sk.learned ? <span className="ok">Изучен</span>
              : p.level < sk.level ? <span className="lock">с {sk.level} ур.</span>
                : <button className="btn" disabled={!sk.available} onClick={async () => {
                  const r = await run(api.learnSkill(sk.id));
                  if (r) { play('level'); toast(`Навык изучен: ${sk.title}`); }
                }}>Изучить</button>}
          </div>
        ))}
      </div>

      <div className="shead" style={{ marginTop: 22 }}><h2>Достижения</h2><span className="note">{p.achievements.filter(a => a.unlocked).length} из {p.achievements.length}</span></div>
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
            <span className={e.type !== 'quest' && e.type !== 'purchase' ? 'bonus' : ''}>{e.type === 'purchase' ? '🎁 ' : ''}{e.title}</span>
            <span>{e.type === 'purchase' ? `−${e.amount} мон.` : e.amount ? `+${e.amount} XP` : `+${e.gold} мон.`} · {fmtTime(e.at)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

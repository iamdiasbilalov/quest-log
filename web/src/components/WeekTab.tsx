import { api } from '../api';
import { fmtDay, useGame } from '../game';
import { play } from '../sound';
import { BossArt } from './Boss';

const daysWord = (n: number) => n === 1 ? 'день' : n >= 2 && n <= 4 ? 'дня' : 'дней';

export function WeekTab() {
  const { s, run, toast } = useGame();
  const { boss, challenges, trophies, daysLeft } = s.week;
  const left = boss.hp - boss.damage;
  return (
    <section className="sec">
      <div className="shead"><h2>Неделя</h2><span className="note">{daysLeft === 0 ? 'Последний день недели' : `Осталось ${daysLeft} ${daysWord(daysLeft)}`}</span></div>

      <div className={`boss${boss.defeated ? ' won' : ''}`}>
        <div className="boss-pic"><BossArt id={boss.id} defeated={boss.defeated} /></div>
        <div className="boss-info">
          <small>Босс недели</small>
          <h3 className="display">{boss.name}</h3>
          <p className="taunt">{boss.defeated ? 'Повержен!' : `«${boss.taunt}»`}</p>
          <div className="hp" role="progressbar" aria-label="Здоровье босса" aria-valuemin={0} aria-valuemax={boss.hp} aria-valuenow={left}>
            <i style={{ width: `${(left / boss.hp) * 100}%` }} />
          </div>
          <div className="hp-t"><span>{left} / {boss.hp} HP</span><span>урон {boss.damage}</span></div>
        </div>
        <p className="boss-note">Каждое очко опыта за квесты этой недели — удар по боссу.</p>
        {boss.defeated && !boss.claimed && (
          <button className="btn wide" onClick={async () => {
            const r = await run(api.claimBoss());
            if (r) { play('chest'); toast(`Трофей получен: +${r.gained.xp} XP и ${r.gained.gold} монет`); }
          }}>Забрать трофей: +{boss.reward.xp} XP и {boss.reward.gold} монет</button>
        )}
        {boss.claimed && <p className="claimed">Трофей получен</p>}
      </div>

      <div className="shead" style={{ marginTop: 22 }}><h2>Испытания</h2></div>
      <div className="list">
        {challenges.map(c => {
          const ready = c.progress >= c.target && !c.claimed;
          return (
            <div key={c.key} className={`challenge${c.claimed ? ' claimed' : ''}`}>
              <div className="ch-top">
                <b>{c.title}</b>
                <span className="tag d3">+{c.reward.xp} XP · {c.reward.gold} мон.</span>
              </div>
              <div className="dbar"><i style={{ width: `${(c.progress / c.target) * 100}%` }} /></div>
              <div className="ch-bottom">
                <small>{c.progress} / {c.target}</small>
                {ready && <button className="btn" onClick={async () => {
                  const r = await run(api.claimChallenge(c.key));
                  if (r) { play('coin'); toast(`Испытание пройдено: +${r.gained.xp} XP`); }
                }}>Забрать</button>}
                {c.claimed && <small className="ok">Награда получена</small>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="note">Испытания и босс обновляются каждый понедельник.</p>

      {trophies.length > 0 && <>
        <div className="shead" style={{ marginTop: 22 }}><h2>Трофеи</h2></div>
        <ul className="log">{trophies.map((t, i) => <li key={i}><span>{t.title}</span><span>{fmtDay(t.day)}</span></li>)}</ul>
      </>}
    </section>
  );
}

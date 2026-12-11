import { useState, type CSSProperties, type ReactNode } from 'react';
import { api } from '../api';
import { fmtDay, useGame } from '../game';
import { play } from '../sound';
import type { Chapter } from '../types';
import { BossArt } from './Boss';
import { ItemIcon } from './Avatar';
import { Sheet } from './Sheet';
import { WeekTab } from './WeekTab';

type Gained = { xp: number; gold: number; levelUp: number | null };
type OnChapter = (n: number, end: boolean, gained?: Gained) => void;

/** Пейзаж локации главы. */
export function PlaceArt({ n }: { n: number }) {
  const scenes: Record<number, ReactNode> = {
    1: <>
      <rect width="120" height="80" fill="#ffd9b8" />
      <circle cx="92" cy="30" r="12" fill="#ffb27a" />
      <rect y="58" width="120" height="22" fill="#9ccf7a" />
      <path d="M18 58V42l12-10 12 10v16z" fill="#f4e2c8" /><path d="M14 44l16-14 16 14" stroke="#c0563a" strokeWidth="5" fill="none" />
      <rect x="26" y="48" width="8" height="10" fill="#8a5a2a" />
      <path d="M56 58V46l9-8 9 8v12z" fill="#f4e2c8" /><path d="M53 48l12-11 12 11" stroke="#c0563a" strokeWidth="4" fill="none" />
      <path d="M90 58q0-14 8-14t8 14z" fill="#5a9a4a" />
    </>,
    2: <>
      <rect width="120" height="80" fill="#cfe9d6" />
      <rect y="62" width="120" height="18" fill="#4c8a5a" />
      {[10, 34, 58, 82, 104].map((x, i) => <g key={x}>
        <rect x={x + 5} y={52 - (i % 2) * 6} width="4" height="14" fill="#6b4a2a" />
        <path d={`M${x - 4} ${56 - (i % 2) * 6}l11-${30 - (i % 2) * 4} 11 ${30 - (i % 2) * 4}z`} fill={i % 2 ? '#2f7a4a' : '#3c9a5a'} />
      </g>)}
      <path d="M0 70q30-8 60 0t60 0" stroke="#fff" strokeWidth="2" opacity=".5" fill="none" />
    </>,
    3: <>
      <rect width="120" height="80" fill="#dbe6f0" />
      <path d="M-4 80l36-56 24 32 20-26 48 50z" fill="#8aa0b8" />
      <path d="M32 24l10 16-6-2-4 6-4-6-6 2zM76 30l8 10-5-1-3 4-3-4-5 1z" fill="#fff" />
      <rect y="70" width="120" height="10" fill="#6d8299" />
    </>,
    4: <>
      <rect width="120" height="80" fill="#ffe7b0" />
      <circle cx="30" cy="26" r="13" fill="#ffb84a" />
      <path d="M0 64q30-20 60-4t60-6v26H0z" fill="#e8b04a" />
      <path d="M0 72q40-12 80 0t40-2v10H0z" fill="#d49530" />
      <path d="M88 50v-16M84 38q4-6 8 0M80 44q8-8 16 0" stroke="#5a9a4a" strokeWidth="3" fill="none" />
    </>,
    5: <>
      <rect width="120" height="80" fill="#e6f6ff" />
      <rect y="64" width="120" height="16" fill="#fff" />
      <path d="M30 64V30h12v-8h8v8h20v-8h8v8h12v34z" fill="#8fd3ff" />
      <path d="M30 30l6-10 6 10M78 30l6-10 6 10" fill="#5aa6d6" />
      <rect x="54" y="46" width="12" height="18" rx="6" fill="#2a6f9e" />
      <circle cx="14" cy="18" r="1.5" fill="#8fd3ff" /><circle cx="104" cy="12" r="1.5" fill="#8fd3ff" /><circle cx="96" cy="26" r="1" fill="#8fd3ff" />
    </>,
    6: <>
      <rect width="120" height="80" fill="#2a2450" />
      <circle cx="98" cy="18" r="8" fill="#ffd23f" opacity=".8" />
      <path d="M26 66V30l6-8 6 8v8h8V22l14-14 14 14v16h8v-8l6-8 6 8v36z" fill="#14102c" />
      <rect x="54" y="30" width="5" height="7" fill="#ffd23f" /><rect x="64" y="30" width="5" height="7" fill="#ffd23f" />
      <path d="M0 64q20-8 40 0t40 0 40 0v16H0z" fill="#8b7bf0" opacity=".55" />
      <path d="M0 72q30-6 60 0t60 0v8H0z" fill="#c9ddd6" opacity=".45" />
    </>,
  };
  return <svg viewBox="0 0 120 80" aria-hidden="true" preserveAspectRatio="xMidYMid slice">{scenes[n]}</svg>;
}

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** Текущая глава: задания, босс и награда. */
function ChapterCard({ ch, onChapter }: { ch: Chapter; onChapter: OnChapter }) {
  const { run } = useGame();
  const left = ch.boss.hp - ch.boss.damage;
  return (
    <article className="chapter" style={{ '--place': ch.color } as CSSProperties}>
      <div className="ch-banner">
        <PlaceArt n={ch.n} />
        <div className="ch-title">
          <small>Глава {roman[ch.n - 1]}</small>
          <h3 className="display">{ch.place}</h3>
        </div>
      </div>
      <div className="ch-intro-wrap">
        <p className="ch-intro">{ch.intro}</p>
        <button className="link" onClick={() => onChapter(ch.n, false)}>Читать полностью</button>
      </div>

      <ul className="objectives">
        {ch.objectives.map(o => {
          const ok = o.progress >= o.target;
          return (
            <li key={o.title} className={ok ? 'ok' : ''}>
              <span className="obj-mark" aria-hidden="true">{ok ? '✓' : ''}</span>
              <div>
                <b>{o.title}</b>
                <div className="dbar"><i style={{ width: `${(o.progress / o.target) * 100}%` }} /></div>
              </div>
              <small>{o.progress}/{o.target}</small>
            </li>
          );
        })}
      </ul>

      <div className={`ch-boss${ch.boss.defeated ? ' won' : ''}`}>
        <div className="boss-pic"><BossArt id={ch.boss.id} defeated={ch.boss.defeated} /></div>
        <div>
          <small>Босс главы</small>
          <b className="display">{ch.boss.name}</b>
          <p className="taunt">{ch.boss.defeated ? 'Повержен!' : `«${ch.boss.taunt}»`}</p>
          <div className="hp" role="progressbar" aria-label="Здоровье босса главы" aria-valuemin={0} aria-valuemax={ch.boss.hp} aria-valuenow={left}>
            <i style={{ width: `${(left / ch.boss.hp) * 100}%` }} />
          </div>
          <div className="hp-t"><span>{left} / {ch.boss.hp} HP</span></div>
        </div>
      </div>
      <p className="note">Опыт за квесты в этой главе — удары по боссу.</p>

      <div className="ch-reward">
        <ItemIcon id={ch.reward.item.id} />
        <div>
          <small>Награда главы</small>
          <b>{ch.reward.item.title}</b>
          <span>+{ch.reward.xp} XP · {ch.reward.gold} монет</span>
        </div>
      </div>
      {ch.ready && (
        <button className="btn wide" onClick={async () => {
          const r = await run(api.claimStory(ch.n));
          if (r) { play('level'); onChapter(ch.n, true, { ...r.gained, levelUp: r.levelUp }); }
        }}>Завершить главу</button>
      )}
    </article>
  );
}

/** Карта королевства: все главы по порядку. */
function StoryMap({ chapters, level, onOpen }: { chapters: Chapter[]; level: number; onOpen: (n: number) => void }) {
  return (
    <ol className="map">
      {chapters.map((ch, i) => (
        <li key={ch.n} className={`map-node ${ch.status}${i % 2 ? ' right' : ''}`} style={{ '--place': ch.color } as CSSProperties}>
          <button disabled={ch.status === 'locked'} onClick={() => onOpen(ch.n)}
            aria-label={`Глава ${ch.n}: ${ch.status === 'locked' ? 'закрыта' : ch.place}`}>
            <span className="map-pic">{ch.status === 'locked' ? <span className="map-lock">?</span> : <PlaceArt n={ch.n} />}</span>
            <span className="map-text">
              <small>Глава {roman[ch.n - 1]}</small>
              <b>{ch.status === 'locked' ? '???' : ch.place}</b>
              <em>{ch.status === 'done' ? `Пройдена ${fmtDay(ch.doneDay!)}`
                : ch.status === 'active' ? 'Ты здесь'
                : level < ch.level ? `Откроется на ${ch.level} уровне` : 'После прошлой главы'}</em>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function StoryView({ onChapter }: { onChapter: OnChapter }) {
  const { s } = useGame();
  const { chapters, current, finished } = s.story;
  const ch = chapters.find(c => c.n === current);
  const next = chapters.find(c => c.status === 'locked');
  return (
    <>
      {ch?.status === 'active' && <ChapterCard ch={ch} onChapter={onChapter} />}
      {ch?.status === 'locked' && (
        <div className="ch-wait">
          <b>Глава {roman[ch.n - 1]} впереди</b>
          <p>Она откроется на {ch.level} уровне. Сейчас у тебя {s.profile.level}-й — выполняй квесты, чтобы двигаться дальше.</p>
        </div>
      )}
      {finished && (
        <div className="ch-wait done">
          <b>Сага завершена</b>
          <p>Туман рассеян, королевство свободно. Новые главы появятся в обновлениях.</p>
        </div>
      )}
      <div className="shead" style={{ marginTop: 22 }}><h2>Карта королевства</h2></div>
      <StoryMap chapters={chapters} level={s.profile.level} onOpen={n => onChapter(n, chapters[n - 1].status === 'done')} />
      {next && !finished && <p className="note">Пройдено глав: {chapters.filter(c => c.status === 'done').length} из {chapters.length}.</p>}
    </>
  );
}

/** Вкладка «Поход»: сюжет и неделя. */
export function AdventureTab({ onChapter }: { onChapter: OnChapter }) {
  const { s } = useGame();
  const [view, setView] = useState<'story' | 'week'>('story');
  const weekReady = s.week.challenges.some(c => c.progress >= c.target && !c.claimed) || (s.week.boss.defeated && !s.week.boss.claimed);
  const storyReady = s.story.chapters.some(c => c.ready);
  return (
    <section className="sec">
      <div className="shead"><h2>Поход</h2></div>
      <div className="seg" role="tablist">
        {([['story', 'Сюжет', storyReady], ['week', 'Неделя', weekReady]] as const).map(([k, n, dot]) => (
          <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>
            {n}{dot && <i className="seg-dot" aria-label="есть что забрать" />}
          </button>
        ))}
      </div>
      {view === 'story' ? <StoryView onChapter={onChapter} /> : <WeekTab />}
    </section>
  );
}

/** Окно главы: вступление или (после прохождения) развязка и награда. */
export function ChapterSheet({ ch, end, gained, onClose }: {
  ch: Chapter; end: boolean; gained?: Gained; onClose: () => void;
}) {
  return (
    <Sheet onClose={onClose}>
      <div className="ch-sheet" style={{ '--place': ch.color } as CSSProperties}>
        <div className="ch-banner big">
          <PlaceArt n={ch.n} />
          <div className="ch-title">
            <small>Глава {roman[ch.n - 1]}{end ? ' · пройдена' : ''}</small>
            <h3 className="display">{ch.place}</h3>
          </div>
        </div>
        {end ? <>
          <p className="story-text">{ch.outro}</p>
          <div className="ch-reward">
            <ItemIcon id={ch.reward.item.id} />
            <div>
              <small>{gained ? 'Получено' : 'Награда'}</small>
              <b>{ch.reward.item.title}</b>
              <span>+{ch.reward.xp} XP · {ch.reward.gold} монет{gained?.levelUp ? ` · уровень ${gained.levelUp}!` : ''}</span>
            </div>
          </div>
          {gained && <p className="note">Предмет уже надет на героя. Снять его можно в магазине, раздел «Снаряжение».</p>}
        </> : <>
          <p className="story-text">{ch.intro}</p>
          <div className="ch-boss-mini">
            <div className="boss-pic"><BossArt id={ch.boss.id} defeated={false} /></div>
            <p><small>Здесь правит</small><b>{ch.boss.name}</b><em>«{ch.boss.taunt}»</em></p>
          </div>
        </>}
        <div className="prow"><button className="btn" onClick={onClose}>{end ? 'Дальше' : 'В путь'}</button></div>
      </div>
    </Sheet>
  );
}

import { useState, type CSSProperties, type ReactNode } from 'react';
import { api } from '../api';
import { fmtDay, useGame } from '../game';
import { play } from '../sound';
import type { Chapter } from '../types';
import { BossArt } from './Boss';
import { Avatar, ItemIcon, heroById } from './Avatar';
import { Sheet } from './Sheet';
import { WeekTab } from './WeekTab';

type Gained = { xp: number; gold: number; levelUp: number | null };
type OnChapter = (n: number, end: boolean, gained?: Gained) => void;

/** Пейзаж локации главы. */
export function PlaceArt({ scene, time = 0 }: { scene: string; time?: number }) {
  const scenes: Record<string, ReactNode> = {
    village: <>
      <rect width="120" height="80" fill="#ffd9b8" />
      <circle cx="92" cy="30" r="12" fill="#ffb27a" />
      <rect y="58" width="120" height="22" fill="#9ccf7a" />
      <path d="M18 58V42l12-10 12 10v16z" fill="#f4e2c8" /><path d="M14 44l16-14 16 14" stroke="#c0563a" strokeWidth="5" fill="none" />
      <rect x="26" y="48" width="8" height="10" fill="#8a5a2a" />
      <path d="M56 58V46l9-8 9 8v12z" fill="#f4e2c8" /><path d="M53 48l12-11 12 11" stroke="#c0563a" strokeWidth="4" fill="none" />
      <path d="M90 58q0-14 8-14t8 14z" fill="#5a9a4a" />
    </>,
    forest: <>
      <rect width="120" height="80" fill="#cfe9d6" />
      <rect y="62" width="120" height="18" fill="#4c8a5a" />
      {[10, 34, 58, 82, 104].map((x, i) => <g key={x}>
        <rect x={x + 5} y={52 - (i % 2) * 6} width="4" height="14" fill="#6b4a2a" />
        <path d={`M${x - 4} ${56 - (i % 2) * 6}l11-${30 - (i % 2) * 4} 11 ${30 - (i % 2) * 4}z`} fill={i % 2 ? '#2f7a4a' : '#3c9a5a'} />
      </g>)}
      <path d="M0 70q30-8 60 0t60 0" stroke="#fff" strokeWidth="2" opacity=".5" fill="none" />
    </>,
    mountains: <>
      <rect width="120" height="80" fill="#dbe6f0" />
      <path d="M-4 80l36-56 24 32 20-26 48 50z" fill="#8aa0b8" />
      <path d="M32 24l10 16-6-2-4 6-4-6-6 2zM76 30l8 10-5-1-3 4-3-4-5 1z" fill="#fff" />
      <rect y="70" width="120" height="10" fill="#6d8299" />
    </>,
    desert: <>
      <rect width="120" height="80" fill="#ffe7b0" />
      <circle cx="30" cy="26" r="13" fill="#ffb84a" />
      <path d="M0 64q30-20 60-4t60-6v26H0z" fill="#e8b04a" />
      <path d="M0 72q40-12 80 0t40-2v10H0z" fill="#d49530" />
      <path d="M88 50v-16M84 38q4-6 8 0M80 44q8-8 16 0" stroke="#5a9a4a" strokeWidth="3" fill="none" />
    </>,
    ice: <>
      <rect width="120" height="80" fill="#e6f6ff" />
      <rect y="64" width="120" height="16" fill="#fff" />
      <path d="M30 64V30h12v-8h8v8h20v-8h8v8h12v34z" fill="#8fd3ff" />
      <path d="M30 30l6-10 6 10M78 30l6-10 6 10" fill="#5aa6d6" />
      <rect x="54" y="46" width="12" height="18" rx="6" fill="#2a6f9e" />
      <circle cx="14" cy="18" r="1.5" fill="#8fd3ff" /><circle cx="104" cy="12" r="1.5" fill="#8fd3ff" /><circle cx="96" cy="26" r="1" fill="#8fd3ff" />
    </>,
    castle: <>
      <rect width="120" height="80" fill="#2a2450" />
      <circle cx="98" cy="18" r="8" fill="#ffd23f" opacity=".8" />
      <path d="M26 66V30l6-8 6 8v8h8V22l14-14 14 14v16h8v-8l6-8 6 8v36z" fill="#14102c" />
      <rect x="54" y="30" width="5" height="7" fill="#ffd23f" /><rect x="64" y="30" width="5" height="7" fill="#ffd23f" />
      <path d="M0 64q20-8 40 0t40 0 40 0v16H0z" fill="#8b7bf0" opacity=".55" />
      <path d="M0 72q30-6 60 0t60 0v8H0z" fill="#c9ddd6" opacity=".45" />
    </>,
    roofs: <>
      <rect width="120" height="80" fill="#2c3a66" />
      <circle cx="94" cy="18" r="9" fill="#fff3b0" />
      <circle cx="20" cy="12" r="1" fill="#fff" /><circle cx="60" cy="8" r="1" fill="#fff" /><circle cx="74" cy="22" r="1" fill="#fff" />
      <path d="M0 50l20-14 20 14v30H0z" fill="#3d2f4f" /><path d="M36 56l22-16 22 16v24H36z" fill="#4a3a5e" />
      <path d="M76 48l22-14 22 14v32H76z" fill="#3d2f4f" />
      <rect x="10" y="56" width="7" height="8" fill="#ffd23f" /><rect x="52" y="62" width="7" height="8" fill="#ffd23f" /><rect x="96" y="56" width="7" height="8" fill="#ffd23f" />
      <rect x="62" y="40" width="5" height="10" fill="#2a2240" />
    </>,
    tower: <>
      <rect width="120" height="80" fill="#d8d0f5" />
      <rect y="66" width="120" height="14" fill="#8a9a6a" />
      <path d="M46 70V26h28v44z" fill="#8b7bf0" /><path d="M42 28l18-22 18 22z" fill="#5a4ab8" />
      <circle cx="60" cy="40" r="5" fill="#fff3b0" /><rect x="56" y="54" width="8" height="16" rx="4" fill="#3a2f6b" />
      <path d="M60 6l1.5 3 3 .5-2 2 .5 3-3-1.5-3 1.5.5-3-2-2 3-.5z" fill="#ffd23f" />
      <circle cx="22" cy="20" r="1.5" fill="#8b7bf0" /><circle cx="96" cy="30" r="2" fill="#8b7bf0" />
    </>,
    bamboo: <>
      <rect width="120" height="80" fill="#e8f2dc" />
      <circle cx="86" cy="26" r="14" fill="#ff8a7a" opacity=".8" />
      {[8, 22, 34, 96, 108].map((x, i) => <g key={x}>
        <rect x={x} y={i % 2 ? 4 : 0} width="5" height="80" fill={i % 2 ? '#6fae5a' : '#4c8a3a'} />
        <path d={`M${x} 24h5M${x} 46h5M${x} 64h5`} stroke="#2f6a2a" strokeWidth="1.5" />
        <path d={`M${x + 5} ${20 + i * 4}q8-2 12 4`} stroke="#4c8a3a" strokeWidth="2" fill="none" />
      </g>)}
      <path d="M50 70l10-14 10 14z" fill="#e0435a" /><rect x="52" y="70" width="16" height="10" fill="#8a5a2a" />
    </>,
    sea: <>
      <rect width="120" height="80" fill="#bfe6ff" />
      <circle cx="24" cy="20" r="10" fill="#ffd23f" />
      <path d="M84 40q4-10 10-12 4 6 2 12z" fill="#5a9a4a" /><path d="M78 44q10-6 26 0v4H78z" fill="#e8c98a" />
      <path d="M40 52l2-26 14 24z" fill="#fff" /><path d="M42 26v28" stroke="#6b4a2a" strokeWidth="2" />
      <path d="M30 54h30l-4 8H34z" fill="#8a5a2a" />
      <path d="M0 60q10-4 20 0t20 0 20 0 20 0 20 0 20 0v20H0z" fill="#2a7fb0" />
      <path d="M0 68q10-4 20 0t20 0 20 0 20 0 20 0 20 0" stroke="#bfe6ff" strokeWidth="2" fill="none" opacity=".6" />
    </>,
    lab: <>
      <rect width="120" height="80" fill="#dbe9f2" />
      <rect y="62" width="120" height="18" fill="#7d8d98" />
      <rect x="10" y="20" width="30" height="42" rx="3" fill="#4f5d6a" /><rect x="14" y="24" width="22" height="14" rx="2" fill="#7fe3c0" />
      <circle cx="19" cy="46" r="3" fill="#ff6b5a" /><circle cx="29" cy="46" r="3" fill="#ffd23f" />
      <circle cx="78" cy="38" r="16" fill="none" stroke="#4f5d6a" strokeWidth="6" />
      {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x="75" y="18" width="6" height="6" fill="#4f5d6a" transform={`rotate(${i * 60} 78 38)`} />)}
      <circle cx="78" cy="38" r="5" fill="#4fb3e8" />
      <path d="M100 62V44h12v18M104 44v-6h4v6" fill="#9aa9b4" />
    </>,
  };
  const tint = ['', '#ff8a3d', '#1a1440'][time];
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {scenes[scene] ?? scenes.village}
      <rect width="120" height="80" fill="#1a1418" opacity=".38" />
      {tint && <rect width="120" height="80" fill={tint} opacity={time === 2 ? 0.32 : 0.16} />}
    </svg>
  );
}

/** Имя героя в винительном падеже: «играть за Мага». */
export const heroAcc = (id: string) => ({
  knight: 'Рыцаря', mage: 'Мага', archer: 'Лучницу', ninja: 'Ниндзя', viking: 'Викинга',
  druid: 'Друидку', samurai: 'Самурая', pirate: 'Пиратку', robot: 'Робота', cat: 'Кота-странника',
} as Record<string, string>)[id] ?? id;

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** У героев-спутников все главы в одной местности: день, вечер, ночь. */
const sceneTime = (ch: Chapter, hero: string) => hero === 'knight' ? 0 : Math.min(2, ch.n - 1);

/** Текущая глава: задания, босс и награда. */
function ChapterCard({ ch, onChapter }: { ch: Chapter; onChapter: OnChapter }) {
  const { s, run } = useGame();
  const left = ch.boss.hp - ch.boss.damage;
  const newHero = ch.reward.hero ? heroById(ch.reward.hero) : null;
  return (
    <article className="chapter" style={{ '--place': ch.color } as CSSProperties}>
      <div className="ch-banner">
        <PlaceArt scene={ch.scene} time={sceneTime(ch, s.story.hero)} />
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
      <p className="note">Опыт за квесты, выполненные за этого героя, — удары по боссу.</p>

      <div className="ch-reward">
        {ch.reward.item ? <ItemIcon id={ch.reward.item.id} /> : newHero ? <span className="mystery">?</span> : <ChestBadge />}
        <div>
          <small>Награда главы</small>
          <b>{ch.reward.item?.title ?? (newHero ? 'Новый герой в отряд' : 'Опыт и монеты')}</b>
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

const ChestBadge = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#1c2026" />
    <rect x="11" y="18" width="22" height="14" rx="2" fill="#b07a3a" /><path d="M11 20q11-10 22 0z" fill="#8a5a2a" /><rect x="20" y="22" width="4" height="5" fill="#ffd23f" /></svg>
);

/** Карта сюжета героя: все главы по порядку. */
function StoryMap({ chapters, hero, level, onOpen }: { chapters: Chapter[]; hero: string; level: number; onOpen: (n: number) => void }) {
  return (
    <ol className="map">
      {chapters.map((ch, i) => (
        <li key={ch.n} className={`map-node ${ch.status}${i % 2 ? ' right' : ''}`} style={{ '--place': ch.color } as CSSProperties}>
          <button disabled={ch.status === 'locked'} onClick={() => onOpen(ch.n)}
            aria-label={`Глава ${ch.n}: ${ch.status === 'locked' ? 'закрыта' : ch.place}`}>
            <span className="map-pic">{ch.status === 'locked' ? <span className="map-lock">?</span> : <PlaceArt scene={ch.scene} time={sceneTime(ch, hero)} />}</span>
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

/** Отряд: открытые герои и те, кого ещё предстоит встретить. */
function Roster({ onHero }: { onHero: (id: string) => void }) {
  const { s } = useGame();
  const p = s.profile;
  const name = (id: string) => heroById(id).name;
  const open = s.story.roster.filter(r => r.unlocked).length;
  return (
    <>
      <div className="shead" style={{ marginTop: 22 }}><h2>Отряд</h2><span className="note">{open} из {s.story.roster.length}</span></div>
      <div className="roster">
        {[...s.story.roster].sort((a, b) => +b.playing - +a.playing || +b.unlocked - +a.unlocked).map(r => (
          <button key={r.id} className={`member${r.playing ? ' playing' : ''}${r.unlocked ? '' : ' locked'}`}
            disabled={!r.unlocked || r.playing} onClick={() => onHero(r.id)}
            aria-label={r.unlocked ? `${name(r.id)}: ${r.playing ? 'играешь сейчас' : 'играть за этого героя'}` : 'Герой ещё не встречен'}>
            <span className="member-ava">
              <Avatar hero={r.id} level={p.level} progress={0} ring={false} equipped={r.playing ? p.user.equipped : undefined} petStage={p.petStage} />
              {r.ready && <i className="dot" aria-hidden="true" />}
            </span>
            <b>{r.unlocked ? name(r.id) : '???'}</b>
            <small>{r.playing ? 'Играешь'
              : r.unlocked ? (r.done === r.total ? 'История пройдена' : `Глава ${r.done + 1} из ${r.total}`)
              : r.source ? `${name(r.source.by)}, гл. ${roman[r.source.chapter - 1]}` : 'Скоро'}</small>
          </button>
        ))}
      </div>
      <p className="note">Каждый герой — своя история. Она продвигается, только пока играешь за этого героя. Уровень, монеты и снаряжение общие.</p>
    </>
  );
}

export function StoryView({ onChapter, onHero }: { onChapter: OnChapter; onHero: (id: string) => void }) {
  const { s } = useGame();
  const { chapters, current, finished, hero, title } = s.story;
  const ch = chapters.find(c => c.n === current);
  const h = heroById(hero);
  return (
    <>
      <div className="arc-head">
        <span className="arc-ava"><Avatar hero={hero} level={s.profile.level} progress={0} ring={false} /></span>
        <div>
          <small>История героя · {h.name}</small>
          <b className="display">{title}</b>
          <span>Пройдено глав: {chapters.filter(c => c.status === 'done').length} из {chapters.length}</span>
        </div>
      </div>
      {ch?.status === 'active' && <ChapterCard ch={ch} onChapter={onChapter} />}
      {ch?.status === 'locked' && (
        <div className="ch-wait">
          <b>Глава {roman[ch.n - 1]} впереди</b>
          <p>Она откроется на {ch.level} уровне. Сейчас у тебя {s.profile.level}-й — выполняй квесты, чтобы двигаться дальше.</p>
        </div>
      )}
      {finished && (
        <div className="ch-wait done">
          <b>История пройдена</b>
          <p>{hero === 'knight'
            ? 'Туман рассеян, и в Ясность пришла весна. Сыграй за других героев — у каждого своя часть этой истории.'
            : `${h.name} прошёл свой путь до конца. Выбери в отряде героя, чья история ещё не рассказана.`}</p>
        </div>
      )}
      <div className="shead" style={{ marginTop: 22 }}><h2>Карта пути</h2></div>
      <StoryMap chapters={chapters} hero={hero} level={s.profile.level} onOpen={n => onChapter(n, chapters[n - 1].status === 'done')} />
      <Roster onHero={onHero} />
    </>
  );
}

/** Вкладка «Поход»: сюжет и неделя. */
export function AdventureTab({ onChapter, onHero }: { onChapter: OnChapter; onHero: (id: string) => void }) {
  const { s } = useGame();
  const [view, setView] = useState<'story' | 'week'>('story');
  const weekReady = s.week.challenges.some(c => c.progress >= c.target && !c.claimed) || (s.week.boss.defeated && !s.week.boss.claimed);
  const storyReady = s.story.roster.some(r => r.ready);
  return (
    <section className="sec">
      <div className="shead"><h2>Поход</h2></div>
      {!s.story.enabled ? <WeekTab /> : <>
      <div className="seg" role="tablist">
        {([['story', 'Сюжет', storyReady], ['week', 'Неделя', weekReady]] as const).map(([k, n, dot]) => (
          <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>
            {n}{dot && <i className="seg-dot" aria-label="есть что забрать" />}
          </button>
        ))}
      </div>
      {view === 'story' ? <StoryView onChapter={onChapter} onHero={onHero} /> : <WeekTab />}
      </>}
    </section>
  );
}

/** Окно главы: вступление или (после прохождения) развязка, награда и новый герой. */
export function ChapterSheet({ ch, hero, end, gained, onPlay, onSkip, onClose }: {
  ch: Chapter; hero: string; end: boolean; gained?: Gained; onPlay: (id: string) => void;
  /** Самое первое вступление: можно сразу отказаться от сюжета. */
  onSkip?: () => void; onClose: () => void;
}) {
  const newHero = end && ch.reward.hero ? heroById(ch.reward.hero) : null;
  return (
    <Sheet onClose={onClose}>
      <div className="ch-sheet" style={{ '--place': ch.color } as CSSProperties}>
        <div className="ch-banner big">
          <PlaceArt scene={ch.scene} time={sceneTime(ch, hero)} />
          <div className="ch-title">
            <small>{heroById(hero).name} · глава {roman[ch.n - 1]}{end ? ' · пройдена' : ''}</small>
            <h3 className="display">{ch.place}</h3>
          </div>
        </div>
        {end ? <>
          <p className="story-text">{ch.outro}</p>
          <div className="ch-reward">
            {ch.reward.item ? <ItemIcon id={ch.reward.item.id} /> : <ChestBadge />}
            <div>
              <small>{gained ? 'Получено' : 'Награда'}</small>
              <b>{ch.reward.item?.title ?? 'Опыт и монеты'}</b>
              <span>+{ch.reward.xp} XP · {ch.reward.gold} монет{gained?.levelUp ? ` · уровень ${gained.levelUp}!` : ''}</span>
            </div>
          </div>
          {newHero && (
            <div className="new-hero">
              <span className="new-hero-ava"><Avatar hero={newHero.id} level={1} progress={0} ring={false} /></span>
              <div>
                <small>{gained ? 'Новый герой в отряде!' : 'Присоединился к отряду'}</small>
                <b className="display">{newHero.name}</b>
                <span>{newHero.tagline} Своя история уже ждёт.</span>
              </div>
            </div>
          )}
          {gained && ch.reward.item && <p className="note">Предмет уже надет на героя. Снять его можно в магазине, раздел «Снаряжение».</p>}
        </> : <>
          <p className="story-text">{ch.intro}</p>
          <div className="ch-boss-mini">
            <div className="boss-pic"><BossArt id={ch.boss.id} defeated={false} /></div>
            <p><small>Здесь правит</small><b>{ch.boss.name}</b><em>«{ch.boss.taunt}»</em></p>
          </div>
        </>}
        <div className="prow">
          {newHero && gained ? <>
            <button className="btn ghost" onClick={onClose}>Позже</button>
            <button className="btn" onClick={() => onPlay(newHero.id)}>Играть за {heroAcc(newHero.id)}</button>
          </> : <>
            {onSkip && <button className="btn ghost" onClick={onSkip}>Играть без сюжета…</button>}
            <button className="btn" onClick={onClose}>{end ? 'Дальше' : 'В путь'}</button>
          </>}
        </div>
        {onSkip && <p className="note">Режим игры можно сменить в любой момент в настройках — прогресс сохранится.</p>}
      </div>
    </Sheet>
  );
}

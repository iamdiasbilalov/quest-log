/**
 * Фокус: выбираешь время, кладёшь телефон — и пока ты не уходишь из игры, растёт кристалл.
 * Ушёл в другое приложение дольше чем на несколько секунд — Туман забирает кристалл.
 * Сессия хранится в localStorage, поэтому переживает перезагрузку страницы.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { play } from '../sound';
import type { GameState } from '../types';

type CrystalId = 'shard' | 'crystal' | 'druse' | 'heart';
type Focus = GameState['focus'];

const KEY = 'questlog.focus';
const LOST_KEY = 'questlog.focus.lost';
/** Сколько можно отсутствовать без потери кристалла: на случай звонка или случайного свайпа. */
const GRACE = 10_000;

export const CRYSTAL_INFO: Record<CrystalId, { name: string; grew: string; fresh: string; color: string; light: string; dark: string }> = {
  shard: { name: 'Осколок', grew: 'Осколок вырос!', fresh: 'В гроте новый осколок', color: '#58b4a2', light: '#a6e6d8', dark: '#2c6e62' },
  crystal: { name: 'Кристалл', grew: 'Кристалл вырос!', fresh: 'В гроте новый кристалл', color: '#6fa3dc', light: '#bcd9f6', dark: '#33598a' },
  druse: { name: 'Друза', grew: 'Друза выросла!', fresh: 'В гроте новая друза', color: '#9b7fd4', light: '#d4c4f4', dark: '#58428c' },
  heart: { name: 'Сердце горы', grew: 'Сердце горы выросло!', fresh: 'В гроте новое сердце горы', color: '#e0b25e', light: '#fae3b0', dark: '#91672a' },
};
const crystalFor = (m: number): CrystalId => m >= 90 ? 'heart' : m >= 60 ? 'druse' : m >= 30 ? 'crystal' : 'shard';
const reward = (m: number) => { const k = m >= 60 ? 1.25 : 1; return { xp: Math.round(m * k), gold: Math.round((m / 2) * k) }; };
const COUNT: Record<CrystalId, number> = { shard: 1, crystal: 3, druse: 5, heart: 7 };
const SPIKES = [
  { x: 100, w: 34, h: 112, a: 0 }, { x: 81, w: 24, h: 74, a: -20 }, { x: 121, w: 26, h: 80, a: 17 },
  { x: 65, w: 17, h: 50, a: -36 }, { x: 137, w: 19, h: 56, a: 33 }, { x: 90, w: 14, h: 42, a: -7 }, { x: 111, w: 14, h: 46, a: 9 },
];

export const fmtMin = (m: number) => m < 60 ? `${m} мин` : m % 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m / 60} ч`;

/** Кристалл на камне. progress 0…1 — насколько вырос; dead — забран Туманом. */
export function Crystal({ kind, progress, dead = false, uid }: { kind: CrystalId; progress: number; dead?: boolean; uid: string }) {
  const c = dead ? { color: '#5b5f66', light: '#8a8e95', dark: '#34373c' } : CRYSTAL_INFO[kind];
  const n = COUNT[kind];
  const p = Math.max(0, Math.min(1, progress));
  const base = 150;
  return (
    <svg viewBox="0 0 200 200" className="crystal-art" aria-hidden="true">
      <defs>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={c.color} stopOpacity={dead ? 0 : 0.15 + 0.45 * p} />
          <stop offset="1" stopColor={c.color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="102" r="96" fill={`url(#glow-${uid})`} />
      {SPIKES.slice(0, n).map((sp, i) => {
        const at = (i * 0.7) / n;
        const g = i === 0 ? 0.14 + 0.86 * p : Math.max(0, (p - at) / (1 - at));
        if (g <= 0) return null;
        const h = sp.h * g, w = sp.w * (0.55 + 0.45 * g), x = sp.x, hw = w / 2;
        const shoulder = base - h * 0.74, tip = base - h;
        return (
          <g key={i} transform={`rotate(${sp.a} ${x} ${base})`}>
            <path d={`M${x - hw} ${base}V${shoulder}L${x} ${tip}V${base}Z`} fill={c.light} />
            <path d={`M${x} ${base}V${tip}L${x + hw} ${shoulder}V${base}Z`} fill={c.color} />
            <path d={`M${x + hw * 0.45} ${base}V${shoulder + 4}`} stroke={c.dark} strokeWidth="1.4" opacity=".55" />
            <path d={`M${x - hw * 0.6} ${base - 4}V${shoulder + 3}`} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity={dead ? 0.15 : 0.45} />
            {dead && <path d={`M${x - hw * 0.8} ${shoulder + h * 0.2}l${hw * 0.6} ${h * 0.12}l-${hw * 0.3} ${h * 0.14}l${hw} ${h * 0.1}`} stroke="#1a1c20" strokeWidth="1.6" fill="none" />}
          </g>
        );
      })}
      {kind === 'heart' && p >= 1 && !dead && <circle cx="100" cy="84" r="8" fill="#fff8e0" opacity=".9" className="heart-core" />}
      <path d="M44 150C52 140 70 136 100 136S148 140 156 150C150 162 128 168 100 168S50 162 44 150Z" fill="#2a2d33" />
      <path d="M44 150C52 140 70 136 100 136S148 140 156 150C140 146 122 144 100 144S60 146 44 150Z" fill="#3a3e46" />
      <circle cx="58" cy="160" r="4" fill="#25282d" /><circle cx="146" cy="158" r="3" fill="#25282d" />
    </svg>
  );
}

interface Session { minutes: number; startedAt: number; beat: number }
type Phase = { kind: 'setup' } | { kind: 'run'; s: Session } | { kind: 'done'; s: Session } | { kind: 'lost'; s: Session; away: number } | { kind: 'claimed'; s: Session; xp: number; gold: number };

const readSession = (): Session | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && typeof s.startedAt === 'number' && typeof s.minutes === 'number' ? s : null;
  } catch { return null; }
};
const saveSession = (s: Session | null) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* ignore */ } };
/** Есть ли незаконченная сессия — тогда экран фокуса открывается сам. */
export const hasFocusSession = () => !!readSession();

const today = () => new Date().toLocaleDateString('sv');
function lostToday(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOST_KEY) ?? 'null');
    return v?.day === today() && Array.isArray(v.list) ? v.list : [];
  } catch { return []; }
}
function addLost(minutes: number) {
  try { localStorage.setItem(LOST_KEY, JSON.stringify({ day: today(), list: [...lostToday(), minutes] })); } catch { /* ignore */ }
}

/** Состояние сессии по времени: забрал ли Туман, вырос ли кристалл. */
function judge(s: Session, now: number): Phase {
  const end = s.startedAt + s.minutes * 60_000;
  const away = now - s.beat;
  if (away > GRACE && s.beat < end) return { kind: 'lost', s, away };
  return now >= end ? { kind: 'done', s } : { kind: 'run', s };
}

const QUOTES = [
  'Свет кристалла держит Туман на расстоянии.',
  'Пока ты здесь, Туман не подойдёт ближе.',
  'Камень растёт медленно. Ты тоже.',
  'Каждая минута — ещё одна грань.',
  'Отложи телефон. Кристалл присмотрит за временем.',
];

interface Props {
  focus: Focus;
  onClose: () => void;
  onClaimed: (r: { state: GameState; levelUp: number | null }) => void;
  toast: (t: string) => void;
}

export function FocusScreen({ focus, onClose, onClaimed, toast }: Props) {
  const [minutes, setMinutes] = useState(() => { try { return Number(localStorage.getItem('questlog.focus.min')) || 30; } catch { return 30; } });
  const [phase, setPhase] = useState<Phase>(() => { const s = readSession(); return s ? judge(s, Date.now()) : { kind: 'setup' }; });
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [lost, setLost] = useState(lostToday);
  const wake = useRef<{ release(): Promise<void> } | null>(null);
  const running = phase.kind === 'run';

  // Потерянный кристалл запоминаем один раз.
  const lostSaved = useRef<number | null>(null);
  useEffect(() => {
    if (phase.kind !== 'lost' || lostSaved.current === phase.s.startedAt) return;
    lostSaved.current = phase.s.startedAt;
    saveSession(null);
    addLost(phase.s.minutes);
    setLost(lostToday());
    play('crack');
  }, [phase]);

  const lock = useCallback(async () => {
    try { wake.current = await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; }
    catch { wake.current = null; }
  }, []);
  const unlock = useCallback(() => { wake.current?.release().catch(() => {}); wake.current = null; }, []);

  // Пульс: пока страница на экране, отмечаем «я здесь». Пропуск дольше GRACE — значит, уходили.
  useEffect(() => {
    if (!running) return;
    void lock();
    const tick = () => {
      if (document.hidden) return;
      const s = readSession();
      if (!s) return;
      const t = Date.now();
      const next = judge(s, t);
      if (next.kind === 'run') saveSession({ ...s, beat: t });
      else if (next.kind === 'done') { saveSession({ ...s, beat: t }); play('grow'); }
      setNow(t);
      if (next.kind !== 'run') setPhase(next.kind === 'done' ? { kind: 'done', s: { ...s, beat: t } } : next);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    const onVis = () => { if (!document.hidden) { tick(); void lock(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); unlock(); };
  }, [running, lock, unlock]);

  const start = () => {
    const t = Date.now();
    const s = { minutes, startedAt: t, beat: t };
    saveSession(s);
    try { localStorage.setItem('questlog.focus.min', String(minutes)); } catch { /* ignore */ }
    setNow(t);
    setPhase({ kind: 'run', s });
    play('complete');
  };

  const claim = async (s: Session) => {
    setBusy(true);
    try {
      const r = await api.claimFocus(s.minutes, s.startedAt);
      saveSession(null);
      play('chest');
      setPhase({ kind: 'claimed', s, ...r.gained });
      onClaimed(r);
    } catch (e) {
      const msg = (e as Error).message;
      // Уже засчитан (например, с другого устройства) — просто закрываем сессию.
      if (/уже в гроте/.test(msg)) { saveSession(null); setPhase({ kind: 'setup' }); }
      toast(msg);
    } finally { setBusy(false); }
  };

  const giveUp = () => {
    if (phase.kind !== 'run') return;
    if (!confirm('Сдаться? Кристалл рассыплется, и Туман заберёт его.')) return;
    setPhase({ kind: 'lost', s: phase.s, away: 0 });
  };

  const kind = crystalFor(phase.kind === 'setup' ? minutes : phase.s.minutes);
  const info = CRYSTAL_INFO[kind];

  if (phase.kind === 'setup') {
    const r = reward(minutes);
    return (
      <div className="focus-screen">
        <div className="focus-top">
          <button type="button" className="back" onClick={onClose}>‹ Назад</button>
        </div>
        <h2 className="display">Фокус</h2>
        <p className="focus-lead">Отложи телефон и не уходи из игры. Пока тебя нет в других приложениях, растёт кристалл.</p>
        <div className="focus-stage"><Crystal kind={kind} progress={1} uid="pick" /></div>
        <p className="focus-kind" style={{ color: info.color }}>{info.name}</p>
        <div className="focus-mins" role="radiogroup" aria-label="Длительность">
          {focus.minutes.map(m => (
            <button key={m} type="button" role="radio" aria-checked={m === minutes} className={m === minutes ? 'on' : ''} onClick={() => setMinutes(m)}>{m < 60 ? m : `${m / 60} ч`}{m < 60 && <small>мин</small>}</button>
          ))}
        </div>
        <p className="focus-reward">Награда: +{r.xp} XP · +{r.gold} монет{minutes >= 60 ? ' · бонус за долгий фокус' : ''}</p>
        <button type="button" className="btn wide focus-go" onClick={start}>Посадить кристалл</button>
        <p className="note center-note">Экран не будет гаснуть. Выйдешь в другое приложение больше чем на 10 секунд — Туман заберёт кристалл.</p>
        <Grot focus={focus} lost={lost} />
      </div>
    );
  }

  const s = phase.s;
  const total = s.minutes * 60_000;
  const left = Math.max(0, s.startedAt + total - now);
  const progress = phase.kind === 'run' ? 1 - left / total : phase.kind === 'lost' ? Math.max(0.35, Math.min(1, (s.beat - s.startedAt) / total)) : 1;
  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const R = 118, L = 2 * Math.PI * R;

  return (
    <div className={`focus-screen run ${phase.kind}`}>
      <div className="fog" style={{ opacity: phase.kind === 'lost' ? 0.95 : 0.85 - 0.6 * progress }} aria-hidden="true"><i /><i /><i /></div>
      <div className="focus-stage big">
        <svg viewBox="0 0 260 260" className="focus-ring" aria-hidden="true">
          <circle cx="130" cy="130" r={R} fill="none" stroke="#ffffff14" strokeWidth="6" />
          <circle cx="130" cy="130" r={R} fill="none" stroke={phase.kind === 'lost' ? '#5b5f66' : info.color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={L} strokeDashoffset={L * (1 - progress)} transform="rotate(-90 130 130)" />
        </svg>
        <Crystal kind={kind} progress={progress} dead={phase.kind === 'lost'} uid="run" />
      </div>

      {phase.kind === 'run' && <>
        <p className="focus-time" role="timer" aria-live="off">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</p>
        <p className="focus-lead">{QUOTES[Math.floor((now - s.startedAt) / 120_000) % QUOTES.length]}</p>
        <button type="button" className="btn ghost wide" onClick={giveUp}>Сдаться</button>
      </>}

      {phase.kind === 'done' && <>
        <h2 className="display">{info.grew}</h2>
        <p className="focus-lead">{fmtMin(s.minutes)} фокуса. Туман отступил.</p>
        <button type="button" className="btn wide focus-go" disabled={busy} onClick={() => claim(s)}>Забрать в грот · +{reward(s.minutes).xp} XP</button>
      </>}

      {phase.kind === 'claimed' && <>
        <h2 className="display">{info.fresh}</h2>
        <p className="focus-lead">+{phase.xp} XP · +{phase.gold} монет</p>
        <button type="button" className="btn wide" onClick={() => setPhase({ kind: 'setup' })}>Ещё один</button>
        <button type="button" className="btn ghost wide" onClick={onClose}>Готово</button>
      </>}

      {phase.kind === 'lost' && <>
        <h2 className="display">Туман забрал кристалл</h2>
        <p className="focus-lead">{phase.away > 0 ? `Ты был в другом приложении ${phase.away < 120_000 ? `${Math.round(phase.away / 1000)} сек` : fmtMin(Math.round(phase.away / 60_000))}.` : 'Ты сдался.'} Ничего — посади новый.</p>
        <button type="button" className="btn wide" onClick={() => setPhase({ kind: 'setup' })}>Попробовать снова</button>
        <button type="button" className="btn ghost wide" onClick={onClose}>Назад</button>
      </>}
    </div>
  );
}

function Grot({ focus, lost }: { focus: Focus; lost: number[] }) {
  return (
    <div className="grot">
      <div className="shead"><h3>Грот</h3><span className="note">{focus.total ? `кристаллов: ${focus.total}` : 'пока пусто'}</span></div>
      <div className="grot-stats">
        <div><b>{fmtMin(focus.today)}</b><small>сегодня</small></div>
        <div><b>{fmtMin(focus.week)}</b><small>за 7 дней</small></div>
        <div><b>{fmtMin(focus.totalMinutes)}</b><small>всего</small></div>
      </div>
      {(focus.recent.length > 0 || lost.length > 0) ? (
        <ul className="grot-list">
          {lost.map((m, i) => <li key={`l${i}`} className="dead" title={`Забран Туманом, ${m} мин`}><Crystal kind={crystalFor(m)} progress={0.6} dead uid={`l${i}`} /><small>{m}′</small></li>)}
          {focus.recent.map(c => <li key={c.id} title={`${CRYSTAL_INFO[c.crystal].name}, ${fmtMin(c.minutes)}`}><Crystal kind={c.crystal} progress={1} uid={`g${c.id}`} /><small>{c.minutes}′</small></li>)}
        </ul>
      ) : <p className="note">Здесь будут стоять выращенные кристаллы.</p>}
      {lost.length > 0 && <p className="note">Тусклые осколки — то, что сегодня забрал Туман.</p>}
    </div>
  );
}

/** Карточка на вкладке «Квесты». */
export function FocusCard({ focus, onOpen }: { focus: Focus; onOpen: () => void }) {
  const last = focus.recent[0];
  return (
    <button type="button" className="focus-card" onClick={onOpen}>
      <span className="fc-art"><Crystal kind={last?.crystal ?? 'crystal'} progress={1} uid="card" /></span>
      <span className="fc-main">
        <b>Фокус</b>
        <small>{focus.today ? `Сегодня ${fmtMin(focus.today)} без телефона` : 'Отложи телефон — вырасти кристалл'}</small>
      </span>
      <span className="fc-go">Начать</span>
    </button>
  );
}

import type { ReactNode } from 'react';

/**
 * Десять героев. У каждого своя внешность и оружие; с уровнем растёт снаряжение:
 * 4+ — золотая отделка, 7+ — наплечники, 10+ — звезда героя, 13+ — сияние.
 */

export interface HeroDef {
  id: string;
  name: string;
  tagline: string;
  stat: 'body' | 'mind' | 'spirit' | 'skill';
  skin: string;
  body: string;
  legs: string;
  arms?: string;
  robe?: boolean;
  /** Слой за персонажем: плащ, оружие за спиной, хвост, волосы. */
  back?: ReactNode;
  /** Своя голова вместо обычной (у робота). */
  head?: ReactNode;
  /** Слой поверх: шлем, лицо, предметы в руках. */
  front?: ReactNode;
}

const BLADE = '#dfe8ee';
const WOOD = '#8a5a32';
const GOLD = '#ffd23f';
const INK = '#0c2a25';

export const HEROES: HeroDef[] = [
  {
    id: 'knight', name: 'Рыцарь', tagline: 'Щит и меч. Не отступает.', stat: 'body',
    skin: '#f2c9a0', body: '#8a99a3', legs: '#4a5560',
    front: <>
      <rect x="54" y="52" width="12" height="30" fill="#3a8fd0" />
      <path d="M44 34a16 16 0 0 1 32 0v4H44z" fill="#b9c6cf" />
      <rect x="44" y="34" width="32" height="4" fill="#8a99a3" />
      <path d="M60 22c3-9 12-12 17-9-7 2-11 6-13 11z" fill="#ff6b5a" />
      <path d="M24 58h20v14c0 8-10 13-10 13s-10-5-10-13z" fill="#3a8fd0" stroke={GOLD} strokeWidth="2" />
      <path d="M34 62v16M28 68h12" stroke={GOLD} strokeWidth="2" />
      <rect x="86" y="38" width="5" height="34" fill={BLADE} />
      <path d="M86 38l2.5-5 2.5 5z" fill={BLADE} />
      <rect x="81" y="72" width="15" height="4" fill={GOLD} />
      <rect x="86" y="76" width="5" height="8" fill="#5a3a22" />
    </>,
  },
  {
    id: 'mage', name: 'Маг', tagline: 'Знание — его сила.', stat: 'mind',
    skin: '#f2c9a0', body: '#6b5bd6', legs: '#4a3db0', robe: true,
    back: <>
      <rect x="28" y="30" width="4" height="62" rx="2" fill={WOOD} />
      <circle cx="30" cy="27" r="9" fill="#8fd3ff" opacity=".35" />
      <circle cx="30" cy="27" r="6" fill="#8fd3ff" />
      <circle cx="28" cy="25" r="2" fill="#fff" />
    </>,
    front: <>
      <path d="M48 44q12 18 24 0v5q-12 16-24 0z" fill="#eef2f5" />
      <ellipse cx="60" cy="29" rx="21" ry="4.5" fill="#4a3db0" />
      <path d="M46 29L63 3l11 26z" fill="#6b5bd6" />
      <circle cx="62" cy="17" r="2.5" fill={GOLD} />
      <circle cx="56" cy="24" r="1.5" fill={GOLD} />
      <path d="M44 74h32" stroke={GOLD} strokeWidth="2" />
    </>,
  },
  {
    id: 'archer', name: 'Лучница', tagline: 'Видит цель — попадает.', stat: 'skill',
    skin: '#e8b48a', body: '#3f7a4a', legs: '#5a3a22',
    back: <>
      <g transform="rotate(18 72 56)">
        <rect x="68" y="40" width="9" height="26" rx="2" fill={WOOD} />
        <path d="M70 40v-8M73 40v-10M76 40v-7" stroke="#eef2f5" strokeWidth="2" />
        <path d="M68.5 32l1.5-3 1.5 3M71.5 30l1.5-3 1.5 3" fill="#ff6b5a" />
      </g>
    </>,
    front: <>
      <path d="M42 42a18 18 0 0 1 36 0v10h-4V42a14 14 0 0 0-28 0v10h-4z" fill="#2f8f5b" />
      <path d="M46 30a15 15 0 0 1 28 0c-6-3-22-3-28 0z" fill="#2f8f5b" />
      <path d="M88 38q16 24 0 48" stroke={WOOD} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M88 38v48" stroke="#eef2f5" strokeWidth="1.2" />
      <path d="M44 66h32" stroke="#2f8f5b" strokeWidth="3" />
    </>,
  },
  {
    id: 'ninja', name: 'Ниндзя', tagline: 'Тихо делает невозможное.', stat: 'skill',
    skin: '#f2c9a0', body: '#2b2f3a', legs: '#1d2028', arms: '#2b2f3a',
    back: <>
      <g transform="rotate(-38 60 66)">
        <rect x="57" y="34" width="5" height="44" fill={BLADE} />
        <rect x="55" y="76" width="9" height="3" fill={GOLD} />
        <rect x="57" y="79" width="5" height="12" fill="#1a1a1a" />
      </g>
    </>,
    front: <>
      <path d="M45 35a15 15 0 0 1 30 0v1H45z" fill="#2b2f3a" />
      <path d="M45 42h30v2a15 15 0 0 1-30 0z" fill="#2b2f3a" />
      <rect x="44" y="31" width="32" height="4" fill="#ff6b5a" />
      <path d="M76 32l12-5-3 7 5 3-14-2z" fill="#ff6b5a" />
      <g transform="translate(86 72)">
        <path d="M0-7l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={BLADE} />
        <circle r="1.5" fill="#2b2f3a" />
      </g>
    </>,
  },
  {
    id: 'viking', name: 'Викинг', tagline: 'Сила, упорство, ни шагу назад.', stat: 'body',
    skin: '#f2c9a0', body: '#7a4a2a', legs: '#4a5560',
    front: <>
      <path d="M44 52h32v8H44z" fill="#c9b79a" />
      <path d="M46 42q14 22 28 0v7q-14 18-28 0z" fill="#e07b2a" />
      <path d="M44 34a16 16 0 0 1 32 0z" fill="#8a99a3" />
      <rect x="44" y="31" width="32" height="4" fill="#b9c6cf" />
      <path d="M45 31q-11-4-9-17 4 10 11 13z" fill="#f3ead8" />
      <path d="M75 31q11-4 9-17-4 10-11 13z" fill="#f3ead8" />
      <rect x="86" y="44" width="4" height="42" rx="1" fill={WOOD} />
      <path d="M90 45q13 2 13 14-7-3-13 2z" fill="#b9c6cf" />
      <path d="M86 45q-9 2-9 11 5-2 9 1z" fill="#8a99a3" />
    </>,
  },
  {
    id: 'druid', name: 'Друидка', tagline: 'Растёт каждый день.', stat: 'spirit',
    skin: '#f2c9a0', body: '#4f9d5a', legs: '#2f6b3a', robe: true,
    back: <>
      <path d="M43 38q0-19 17-19t17 19v26h-6V44H49v20h-6z" fill="#8a4a22" />
      <rect x="28" y="34" width="4" height="58" rx="2" fill="#6b4a2a" />
      <ellipse cx="26" cy="34" rx="5" ry="3" fill="#7fe3c0" transform="rotate(-30 26 34)" />
      <ellipse cx="35" cy="31" rx="5" ry="3" fill="#7fe3c0" transform="rotate(30 35 31)" />
      <ellipse cx="30" cy="27" rx="3" ry="5" fill="#4f9d5a" />
    </>,
    front: <>
      <path d="M45 32q15-10 30 0" stroke="#8a4a22" strokeWidth="5" fill="none" />
      {[46, 53, 60, 67, 74].map((x, i) => (
        <ellipse key={x} cx={x} cy={i === 2 ? 22 : 25 + Math.abs(2 - i)} rx="3.5" ry="5" fill={i % 2 ? '#7fe3c0' : '#4f9d5a'} transform={`rotate(${(i - 2) * 20} ${x} 26)`} />
      ))}
      <circle cx="52" cy="45" r="2" fill="#ff9d91" opacity=".7" />
      <circle cx="68" cy="45" r="2" fill="#ff9d91" opacity=".7" />
      <path d="M44 70h32" stroke="#7fe3c0" strokeWidth="2" />
    </>,
  },
  {
    id: 'samurai', name: 'Самурай', tagline: 'Путь — это дисциплина.', stat: 'spirit',
    skin: '#f2c9a0', body: '#c94436', legs: '#2b2f3a',
    front: <>
      <path d="M44 58h32M44 64h32" stroke="#8f2a20" strokeWidth="2" />
      <path d="M36 52h12l-2 8H34zM72 52h12l2 8H74z" fill="#8f2a20" />
      <path d="M45 34a15 15 0 0 1 30 0q-6-4-15-4t-15 4z" fill="#1a1a1a" />
      <circle cx="60" cy="20" r="5" fill="#1a1a1a" />
      <rect x="57" y="23" width="6" height="3" fill="#c94436" />
      <g transform="rotate(22 88 74)">
        <rect x="86" y="32" width="4" height="42" fill={BLADE} />
        <path d="M86 32l2-4 2 4z" fill={BLADE} />
        <rect x="82" y="73" width="12" height="3" fill={GOLD} />
        <rect x="86" y="76" width="4" height="11" fill="#1a1a1a" />
      </g>
    </>,
  },
  {
    id: 'pirate', name: 'Пиратка', tagline: 'Свои правила, свой курс.', stat: 'skill',
    skin: '#d9a07a', body: '#f3ead8', legs: '#2b3f5c',
    back: <path d="M44 34q-4 14 0 26h6V38zM76 34q4 14 0 26h-6V38z" fill="#5a2a1a" />,
    front: <>
      <path d="M44 52h8v30h-8zM68 52h8v30h-8z" fill="#c94436" />
      <rect x="52" y="37" width="7" height="6" rx="1" fill="#1a1a1a" />
      <path d="M45 33l30 9" stroke="#1a1a1a" strokeWidth="1.5" />
      <path d="M38 31q22-20 44 0-22-6-44 0z" fill="#1a1a1a" />
      <path d="M40 31q20-7 40 0" stroke={GOLD} strokeWidth="1.5" fill="none" />
      <circle cx="60" cy="22" r="2.5" fill="#eef2f5" />
      <path d="M88 44q9 15 2 30h-4q5-14-2-30z" fill={BLADE} />
      <path d="M82 74q6-4 12 0v4h-12z" fill={GOLD} />
      <rect x="86" y="78" width="4" height="7" fill="#5a3a22" />
    </>,
  },
  {
    id: 'robot', name: 'Робот', tagline: 'Оптимизирует всё подряд.', stat: 'mind',
    skin: '#b9c6cf', body: '#8a99a3', legs: '#5d6b75', arms: '#b9c6cf',
    head: <>
      <path d="M60 24V14" stroke="#8a99a3" strokeWidth="2" />
      <circle cx="60" cy="12" r="3" fill="#ff6b5a" />
      <rect x="44" y="23" width="32" height="28" rx="7" fill="#b9c6cf" />
      <rect x="48" y="31" width="24" height="9" rx="4.5" fill={INK} />
      <rect x="52" y="34" width="5" height="3" rx="1" fill="#7fe3c0" />
      <rect x="63" y="34" width="5" height="3" rx="1" fill="#7fe3c0" />
      <path d="M53 45h14M56 43v4M60 43v4M64 43v4" stroke="#5d6b75" strokeWidth="1.5" />
      <rect x="41" y="32" width="3" height="8" rx="1" fill="#8a99a3" />
      <rect x="76" y="32" width="3" height="8" rx="1" fill="#8a99a3" />
    </>,
    front: <>
      <circle cx="60" cy="62" r="4" fill="#7fe3c0" />
      <circle cx="60" cy="62" r="7" fill="none" stroke="#5d6b75" strokeWidth="1.5" />
      <rect x="76" y="64" width="18" height="9" rx="2" fill="#5d6b75" />
      <rect x="92" y="66" width="4" height="5" fill="#7fe3c0" />
    </>,
  },
  {
    id: 'cat', name: 'Кот-странник', tagline: 'Любопытство ведёт вперёд.', stat: 'spirit',
    skin: '#f2a65a', body: '#4fb3e8', legs: '#2b3f5c', arms: '#f2a65a',
    back: <path d="M74 86q22 0 18-22-2-8 4-12" stroke="#f2a65a" strokeWidth="6" fill="none" strokeLinecap="round" />,
    front: <>
      <path d="M46 30l2-14 10 9zM74 30l-2-14-10 9z" fill="#f2a65a" />
      <path d="M48 27l1-7 5 5zM72 27l-1-7-5 5z" fill="#ffb8a8" />
      <path d="M52 32l3 3M68 32l-3 3" stroke="#c97a3a" strokeWidth="2" />
      <path d="M58 44l2 2 2-2z" fill="#ff7a8a" />
      <path d="M44 44h9M44 47l9-1M76 44h-9M76 47l-9-1" stroke="#7a4a22" strokeWidth="1" />
      <path d="M44 52h32l-4 10H48z" fill="#2f86c0" />
      <rect x="87" y="52" width="4" height="22" fill={BLADE} />
      <rect x="83" y="72" width="12" height="3" fill={GOLD} />
      <rect x="87" y="75" width="4" height="7" fill="#5a3a22" />
    </>,
  },
];

export const heroById = (id?: string | null) => HEROES.find(h => h.id === id) ?? HEROES[0];

const CAPES: Record<string, { fill: string; edge?: string; stars?: boolean }> = {
  'cape-red': { fill: '#d64545' },
  'cape-night': { fill: '#22324d', stars: true },
  'cape-royal': { fill: '#6b5bd6', edge: GOLD },
  'cape-gold': { fill: '#ffc21a', edge: '#fff3b0' },
  'cape-wind': { fill: '#5fa8d3', edge: '#e6f6ff', stars: true },
};
const AURAS: Record<string, string> = { 'aura-forest': '#7fe3c0', 'aura-frost': '#8fd3ff', 'aura-flame': '#ff8a3d', 'aura-mirage': '#ffd27a' };
const FRAMES: Record<string, string> = { 'frame-silver': '#c9d6df', 'frame-ruby': '#e0435a', 'frame-rainbow': 'url(#rainbow)', 'frame-dawn': '#ffb27a', 'frame-legend': 'url(#legend)' };

/** Питомцы (растут вместе с серией дней: stage 0–2). */
function Pet({ id, stage, x = 22, y = 90 }: { id: string; stage: number; x?: number; y?: number }) {
  const k = [0.8, 1, 1.18][stage];
  const body = {
    'pet-slime': <>
      <path d="M-9 6q0-14 9-14t9 14z" fill="#7fe3c0" />
      <ellipse cx="-3" cy="-1" rx="2.5" ry="3" fill="#fff" /><ellipse cx="3" cy="-1" rx="2.5" ry="3" fill="#fff" />
      <circle cx="-3" cy="0" r="1.3" fill={INK} /><circle cx="3" cy="0" r="1.3" fill={INK} />
      <ellipse cx="-5" cy="-5" rx="2" ry="1" fill="#fff" opacity=".6" />
    </>,
    'pet-owl': <>
      <ellipse cx="0" cy="0" rx="8" ry="9" fill="#9a6a3a" />
      <ellipse cx="0" cy="3" rx="5" ry="5" fill="#e8c9a0" />
      <path d="M-7-7l2-4 3 3zM7-7l-2-4-3 3z" fill="#9a6a3a" />
      <circle cx="-3.5" cy="-3" r="3" fill="#fff" /><circle cx="3.5" cy="-3" r="3" fill="#fff" />
      <circle cx="-3.5" cy="-3" r="1.5" fill={INK} /><circle cx="3.5" cy="-3" r="1.5" fill={INK} />
      <path d="M-1 0l1 2 1-2z" fill={GOLD} />
    </>,
    'pet-fox': <>
      <path d="M6 4q12 0 10-10-3 6-10 4z" fill="#f2a65a" /><path d="M14-5q1 2-1 3l-2-2z" fill="#fff" />
      <ellipse cx="0" cy="3" rx="7" ry="5" fill="#f2a65a" />
      <circle cx="-2" cy="-4" r="6" fill="#f2a65a" />
      <path d="M-7-7l1-6 4 4zM3-7l-1-6-4 4z" fill="#f2a65a" />
      <path d="M-6-2q4 5 8 0z" fill="#fff" />
      <circle cx="-4.5" cy="-5" r="1" fill={INK} /><circle cx="0.5" cy="-5" r="1" fill={INK} /><circle cx="-2" cy="-2" r="1" fill={INK} />
    </>,
    'pet-wisp': <>
      <circle cx="0" cy="0" r="9" fill="#bdf5c8" opacity=".35" />
      <path d="M0-10q7 6 6 12a6 6 0 0 1-12 0q-1-6 6-12z" fill="#9be8a8" />
      <path d="M0-4q3 3 3 6a3 3 0 0 1-6 0q0-3 3-6z" fill="#fff8c4" />
      <circle cx="-2" cy="1" r="1" fill={INK} /><circle cx="2" cy="1" r="1" fill={INK} />
    </>,
    'pet-yeti': <>
      <ellipse cx="0" cy="2" rx="8" ry="8" fill="#f2f6fa" />
      <path d="M-8 0q-3 4 0 6M8 0q3 4 0 6" stroke="#dfe8ee" strokeWidth="3" fill="none" />
      <ellipse cx="0" cy="0" rx="5" ry="4" fill="#8fd3ff" />
      <circle cx="-2" cy="-1" r="1" fill={INK} /><circle cx="2" cy="-1" r="1" fill={INK} />
      <path d="M-2 2q2 1.5 4 0" stroke={INK} strokeWidth="1" fill="none" />
      <path d="M-6-6l-1-3 3 1zM6-6l1-3-3 1z" fill="#f2f6fa" />
    </>,
    'pet-dragon': <>
      <path d="M-4-2q-12-8-10 4 4-3 10 0zM4-2q12-8 10 4-4-3-10 0z" fill="#9b7bf0" />
      <ellipse cx="0" cy="2" rx="7" ry="7" fill="#6b5bd6" />
      <ellipse cx="0" cy="4" rx="4" ry="4" fill="#c9b8ff" />
      <path d="M-4-6l-1-4 3 2zM4-6l1-4-3 2z" fill={GOLD} />
      <circle cx="-2.5" cy="-1" r="1.3" fill={GOLD} /><circle cx="2.5" cy="-1" r="1.3" fill={GOLD} />
    </>,
  }[id];
  if (!body) return null;
  return (
    <g transform={`translate(${x} ${y - 8 * k}) scale(${k})`}>
      <ellipse cx="0" cy={10} rx="9" ry="2" fill="#000" opacity=".3" />
      {body}
      {stage === 2 && <path d="M10-12l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill={GOLD} />}
    </g>
  );
}

export interface AvatarProps {
  level: number;
  progress: number;
  hero?: string | null;
  ring?: boolean;
  equipped?: Partial<Record<string, string>>;
  petStage?: number;
}

export function Avatar({ level, progress, hero, ring = true, equipped = {}, petStage = 0 }: AvatarProps) {
  const h = heroById(hero);
  const tier = Math.min(4, Math.floor((level - 1) / 3));
  const R = 52;
  const C = 2 * Math.PI * R;
  const arms = h.arms ?? h.skin;
  const cape = equipped.cape ? CAPES[equipped.cape] : undefined;
  const aura = equipped.aura ? AURAS[equipped.aura] : undefined;
  const frame = equipped.frame ? FRAMES[equipped.frame] : undefined;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6b5a" /><stop offset=".33" stopColor="#ffd23f" />
          <stop offset=".66" stopColor="#7fe3c0" /><stop offset="1" stopColor="#6b5bd6" />
        </linearGradient>
        <linearGradient id="legend" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd23f" /><stop offset=".5" stopColor="#8b7bf0" /><stop offset="1" stopColor="#ffd23f" /></linearGradient>
        {aura && <radialGradient id={`aura-${equipped.aura}`}><stop offset=".45" stopColor={aura} stopOpacity=".55" /><stop offset="1" stopColor={aura} stopOpacity="0" /></radialGradient>}
      </defs>
      <circle cx="60" cy="60" r={R} fill="#0a2a25" stroke={frame ?? (ring ? '#1d5a50' : 'none')} strokeWidth="8" />
      {ring && (
        <circle cx="60" cy="60" r={R} fill="none" stroke={GOLD} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))}
          transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .6s' }} opacity={frame ? 0.9 : 1} />
      )}
      {tier >= 4 && <circle cx="60" cy="58" r="44" fill={GOLD} opacity=".16" />}
      {aura && <>
        <circle cx="60" cy="60" r="46" fill={`url(#aura-${equipped.aura})`} />
        <circle cx="30" cy="34" r="2" fill={aura} /><circle cx="92" cy="44" r="1.6" fill={aura} /><circle cx="88" cy="84" r="2.2" fill={aura} />
      </>}
      <ellipse cx="60" cy="96" rx="22" ry="4" fill="#000" opacity=".3" />
      {cape && <>
        <path d="M42 52h36l10 42H32z" fill={cape.fill} />
        {cape.edge && <path d="M32 94h56" stroke={cape.edge} strokeWidth="3" />}
        {cape.stars && <><circle cx="38" cy="86" r="1.2" fill="#fff" /><circle cx="82" cy="80" r="1" fill="#fff" /><circle cx="84" cy="90" r="1.2" fill={GOLD} /></>}
      </>}
      {h.back}
      {h.robe
        ? <path d="M44 52h32l6 42H38z" fill={h.body} />
        : <>
          <rect x="48" y="78" width="9" height="16" rx="2" fill={h.legs} />
          <rect x="63" y="78" width="9" height="16" rx="2" fill={h.legs} />
          <rect x="44" y="52" width="32" height="30" rx="6" fill={h.body} />
          <rect x="44" y="74" width="32" height="5" fill="#5a3a22" />
          <rect x="57" y="74" width="6" height="5" fill={GOLD} />
        </>}
      <rect x="36" y="54" width="8" height="20" rx="4" fill={arms} />
      <rect x="76" y="54" width="8" height="20" rx="4" fill={arms} />
      {h.head ?? <>
        <circle cx="60" cy="38" r="15" fill={h.skin} />
        <rect x="53" y="37" width="4" height="5" rx="1" fill={INK} />
        <rect x="63" y="37" width="4" height="5" rx="1" fill={INK} />
        <path d="M55 46q5 3.5 10 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      </>}
      {tier >= 1 && <path d={h.robe ? 'M39 90h42' : 'M44 81h32'} stroke={GOLD} strokeWidth="2.5" />}
      {h.front}
      {tier >= 2 && <path d="M34 54q4-6 12-4l-2 7h-10zM86 54q-4-6-12-4l2 7h10z" fill={GOLD} stroke="#c99a00" strokeWidth="1" />}
      {tier >= 3 && <path d="M96 22l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" fill={GOLD} />}
      {tier >= 4 && <>
        <circle cx="24" cy="40" r="1.8" fill={GOLD} />
        <circle cx="100" cy="76" r="1.5" fill={GOLD} />
      </>}
      {equipped.pet && <Pet id={equipped.pet} stage={petStage} />}
    </svg>
  );
}

/** Маленькая иконка предмета для магазина. */
export function ItemIcon({ id }: { id: string }) {
  const slot = id.split('-')[0];
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#0a2a25" stroke={slot === 'frame' ? FRAMES[id] : 'none'} strokeWidth="4" />
      <defs><linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff6b5a" /><stop offset=".33" stopColor="#ffd23f" /><stop offset=".66" stopColor="#7fe3c0" /><stop offset="1" stopColor="#6b5bd6" />
      </linearGradient><linearGradient id="legend" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd23f" /><stop offset=".5" stopColor="#8b7bf0" /><stop offset="1" stopColor="#ffd23f" /></linearGradient></defs>
      {slot === 'pet' && <g transform="translate(22 22) scale(1.35) translate(-22 -22)"><Pet id={id} stage={1} x={22} y={30} /></g>}
      {slot === 'cape' && <path d="M14 10h16l6 26H8z" fill={CAPES[id].fill} stroke={CAPES[id].edge ?? 'none'} strokeWidth="2" />}
      {slot === 'aura' && <><circle cx="22" cy="22" r="13" fill={AURAS[id]} opacity=".45" /><circle cx="22" cy="22" r="7" fill={AURAS[id]} /></>}
      {slot === 'frame' && <circle cx="22" cy="22" r="9" fill="#174640" />}
    </svg>
  );
}

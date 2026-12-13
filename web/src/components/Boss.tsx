import type { ReactNode } from 'react';
import { Face, SHOULDERS, SHOULDER_SHADE, light, shade } from './Avatar';

/**
 * Боссы — в той же манере, что и портреты героев: свет слева сверху, тень справа,
 * приглушённые цвета и светящиеся глаза. Каждый в медальоне со своим отсветом.
 * Человекоподобные (джинн, королева, повелитель) — бюстом, как герои; остальные — существа.
 */
const INK = '#120d10';
const GOLD = '#c9a25a';

/** Светящийся глаз существа: ореол, радужка и зрачок-щель. */
const glowEye = (x: number, y: number, c: string, rx = 3.2, ry = 1.9, slit = true) => (
  <g key={`${x}${y}`}>
    <ellipse cx={x} cy={y} rx={rx * 2.2} ry={ry * 2.6} fill={c} opacity=".18" />
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c} />
    {slit ? <rect x={x - 0.5} y={y - ry + 0.3} width="1" height={ry * 2 - 0.6} rx=".5" fill={INK} /> : <circle cx={x} cy={y} r={ry * 0.5} fill={INK} />}
    <circle cx={x - rx * 0.4} cy={y - ry * 0.35} r=".55" fill="#fff" opacity=".8" />
  </g>
);

interface BossDef { glow: string; bg: string; art: ReactNode }

const ART: Record<string, BossDef> = {
  // ---------- боссы недели ----------
  /** Лень: тяжёлая фигура в капюшоне, глаза едва приоткрыты. */
  sloth: { glow: '#7a5fa8', bg: '#1c1724', art: <>
    <path d="M12 124C10 92 22 66 40 54Q60 44 80 54C98 66 110 92 108 124Z" fill="#4a4258" />
    {shade('M60 48Q72 48 80 54C98 66 110 92 108 124H60Z', 0.22)}
    {light('M20 104C22 84 30 68 42 58', 0.18, 1.6)}
    <path d="M38 64Q36 34 60 30Q86 32 92 48Q98 58 104 60Q96 66 88 58Q84 66 82 72Z" fill="#544a66" />
    {shade('M60 30Q86 32 92 48Q98 58 104 60Q96 66 88 58Q84 66 82 72L76 60Q72 40 60 36Z', 0.2)}
    <ellipse cx="60" cy="64" rx="17" ry="18" fill="#17121e" />
    <path d="M45 66Q60 52 75 66" fill="none" stroke="#2a2235" strokeWidth="3" />
    <ellipse cx="52.5" cy="66" rx="6" ry="3.4" fill="#b593ef" opacity=".18" />
    <ellipse cx="67.5" cy="66" rx="6" ry="3.4" fill="#b593ef" opacity=".18" />
    <path d="M49 66Q52.5 68.6 56 66Z" fill="#c9a8ff" /><path d="M64 66Q67.5 68.6 71 66Z" fill="#c9a8ff" />
    <path d="M48.6 65.6Q52.5 64.4 56.4 65.6M63.6 65.6Q67.5 64.4 71.4 65.6" stroke="#6d5a8a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    <path d="M30 104Q40 96 50 104Q46 110 38 110Z" fill="#3d3649" /><path d="M90 104Q80 96 70 104Q74 110 82 110Z" fill="#3d3649" />
    <path d="M84 30h6l-6 6h6M94 20h4l-4 4h4" fill="none" stroke="#b9a0e0" strokeWidth="1.3" strokeLinejoin="round" opacity=".55" />
  </> },

  /** Хаос: грозовой вихрь с десятком злых глаз и молниями. */
  chaos: { glow: '#b8323f', bg: '#1f1216', art: <>
    {[[36, 58, 20], [58, 44, 22], [82, 56, 20], [46, 78, 22], [76, 80, 22], [60, 66, 24]].map(([x, y, r], i) =>
      <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#4a1a22' : '#561f28'} />)}
    <path d="M60 66m-20 0a20 20 0 1 1 22 20M60 66m-12 0a12 12 0 1 1 13 12" fill="none" stroke="#8e2a36" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
    {light('M22 56Q24 38 42 36Q48 26 60 24', 0.16, 2)}
    {shade('M84 36Q104 46 100 66Q102 92 78 100Q90 80 86 60Q86 46 78 38Z', 0.25)}
    {glowEye(50, 58, '#f2c45a', 3.6, 2.1)}{glowEye(70, 52, '#f2c45a', 2.6, 1.6)}
    {glowEye(62, 74, '#f2c45a', 4.2, 2.4)}{glowEye(40, 76, '#e8894a', 2.2, 1.4)}{glowEye(84, 70, '#e8894a', 2.2, 1.4)}
    <path d="M30 92l-6 12 6-2-4 12M92 90l5 10-5-1 3 11M58 98l-3 10 4-1-2 9" fill="none" stroke="#e8c56a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
  </> },

  /** Сомнение: тень в плаще и бледная маска с трещиной. */
  doubt: { glow: '#5f6b80', bg: '#16181e', art: <>
    <path d="M14 124Q18 80 36 54Q46 36 60 34Q74 36 84 54Q102 80 106 124Z" fill="#23252e" />
    {shade('M60 34Q74 36 84 54Q102 80 106 124H60Z', 0.3)}
    {light('M22 110Q26 80 40 58', 0.12, 1.6)}
    <path d="M44 60Q42 26 60 24Q78 26 76 60Z" fill="#191b22" />
    <path d="M47 48Q47 33 60 33Q73 33 73 48Q73 62 60 70Q47 62 47 48Z" fill="#d8d2c4" />
    {shade('M66 34Q73 38 73 48Q73 62 60 70Q68 60 68 48Q68 40 66 34Z', 0.2)}
    <path d="M51 48Q54.5 45.8 58 48Q54.5 50.4 51 48Z" fill={INK} />
    <path d="M62 48Q65.5 45.8 69 48Q65.5 50.4 62 48Z" fill={INK} />
    <circle cx="54.5" cy="48" r="1.1" fill="#9fb3c8" /><circle cx="65.5" cy="48" r="1.1" fill="#9fb3c8" />
    <path d="M56 60Q60 58.6 64 60" stroke="#8a8478" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    <path d="M58 33l-2 6 3 3-4 5 2 3" fill="none" stroke="#3a3630" strokeWidth="1" strokeLinejoin="round" />
    <path d="M48 98Q52 86 60 88Q68 86 72 98" fill="none" stroke="#cfc8b8" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M52 92v8M57 89v10M63 89v10M68 92v8" stroke="#cfc8b8" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M86 30Q92 22 88 16" fill="none" stroke="#9aa5b8" strokeWidth="1.4" opacity=".35" />
  </> },

  /** Бесконечная лента: парящее зеркало с гипнотическим глазом и свитком без конца. */
  scroll: { glow: '#3f8fa8', bg: '#121a1e', art: <>
    <path d="M44 84C30 92 74 96 58 104S28 112 46 124" fill="none" stroke="#d8c9a4" strokeWidth="9" strokeLinecap="round" />
    <path d="M44 84C30 92 74 96 58 104S28 112 46 124" fill="none" stroke="#000" strokeWidth="9" strokeLinecap="round" opacity=".15" strokeDasharray="2 10" />
    <path d="M40 88h10M54 99h10M36 112h10" stroke="#7a6a4c" strokeWidth="1" opacity=".7" />
    <rect x="34" y="18" width="52" height="68" rx="7" fill="#2a2620" />
    <rect x="34" y="18" width="52" height="68" rx="7" fill="none" stroke={GOLD} strokeWidth="2" />
    {shade('M74 18H79Q86 18 86 25V79Q86 86 79 86H74Z', 0.25)}
    <rect x="40" y="25" width="40" height="54" rx="3" fill="#1d4a58" />
    <circle cx="60" cy="50" r="16" fill="#2f7f96" opacity=".5" />
    {[14, 11, 8, 5].map((r, i) => <circle key={r} cx="60" cy="50" r={r} fill={i % 2 ? '#1d4a58' : '#6cc6dc'} />)}
    <circle cx="60" cy="50" r="2.6" fill={INK} /><circle cx="58.6" cy="48.6" r=".9" fill="#fff" />
    <path d="M44 70h32M44 74h22" stroke="#6cc6dc" strokeWidth="1.6" strokeLinecap="round" opacity=".55" />
    {light('M42 27Q41 40 42 54', 0.25, 1.4)}
    <circle cx="60" cy="21.5" r="1.4" fill={GOLD} />
  </> },

  /** Туман: клубящийся дух с пустыми глазами и длинными руками-дымами. */
  fog: { glow: '#7f9aa0', bg: '#161b1d', art: <>
    <path d="M30 76Q14 74 6 86M90 76Q106 72 114 84" fill="none" stroke="#7d8b91" strokeWidth="7" strokeLinecap="round" opacity=".55" />
    <path d="M10 86l-4 4M12 88l-2 6M110 84l5 3M108 87l3 6" stroke="#7d8b91" strokeWidth="2" strokeLinecap="round" opacity=".55" />
    {[[60, 50, 24, '#7d8b91'], [40, 66, 20, '#6f7d84'], [80, 66, 20, '#6f7d84'], [60, 84, 26, '#66737a'], [36, 92, 16, '#5d6a71'], [84, 94, 16, '#5d6a71']].map(([x, y, r, c], i) =>
      <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={c as string} opacity=".92" />)}
    {light('M40 46Q44 30 60 26', 0.25, 2)}
    {shade('M76 34Q88 44 86 60Q102 66 100 84Q98 102 84 110Q92 92 86 80Q78 70 80 58Q80 44 76 34Z', 0.22)}
    <path d="M48 56Q53 50 58 56Q53 59 48 56Z" fill="#101416" /><path d="M62 56Q67 50 72 56Q67 59 62 56Z" fill="#101416" />
    <ellipse cx="53" cy="55.4" rx="2" ry="1.2" fill="#dff1f3" /><ellipse cx="67" cy="55.4" rx="2" ry="1.2" fill="#dff1f3" />
    <ellipse cx="60" cy="68" rx="4.5" ry="6" fill="#101416" opacity=".85" />
    <path d="M20 108Q40 102 60 108T100 106" fill="none" stroke="#9fb0b5" strokeWidth="2.4" strokeLinecap="round" opacity=".4" />
  </> },

  /** Пожиратель времени: голова-циферблат с треснувшим стеклом и зубастой пастью. */
  clock: { glow: '#b07a34', bg: '#1d1712', art: <>
    {[[24, 40, 12], [98, 70, 10]].map(([x, y, r]) => <g key={x}>
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={x - 2} y={y - r - 3} width="4" height="5" fill="#6d5a3a" transform={`rotate(${i * 45} ${x} ${y})`} />)}
      <circle cx={x} cy={y} r={r} fill="#6d5a3a" /><circle cx={x} cy={y} r={r * 0.35} fill="#2a2218" />
    </g>)}
    <path d="M22 124Q22 96 40 88H80Q98 96 98 124Z" fill="#3a332c" />
    {shade('M60 88H80Q98 96 98 124H60Z', 0.25)}
    {[34, 50, 70, 86].map(x => <circle key={x} cx={x} cy={x < 60 ? 100 : 100} r="1.6" fill="#8a7550" />)}
    <path d="M52 88v-6h16v6" fill="#2e2822" />
    <circle cx="60" cy="50" r="33" fill="#8f6c34" /><circle cx="60" cy="50" r="29" fill="#e2d4b4" />
    {shade('M76 25Q89 35 89 50Q89 72 66 79Q82 68 82 50Q82 34 76 25Z', 0.18)}
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x="59.2" y="23" width="1.6" height={i % 3 ? 3 : 5} fill="#5a4626" transform={`rotate(${i * 30} 60 50)`} />)}
    <path d="M44 40L56 46M76 40L64 46" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    {glowEye(51, 47, '#f08a3a', 3, 2.4, false)}{glowEye(69, 47, '#f08a3a', 3, 2.4, false)}
    <path d="M44 60Q60 74 76 60Q60 66 44 60Z" fill="#2a1a12" />
    <path d="M47 61l2 4 2-3 2 4 2-3 2 4 2-3 2 4 2-3 2 4 2-3 2 4 2-3" fill="none" stroke="#efe6d0" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M70 24l-6 14 6 4-8 12M38 58l8-2 4 6" fill="none" stroke="#fff" strokeWidth=".9" opacity=".55" />
    {light('M34 38Q38 26 50 22', 0.35, 1.6)}
  </> },

  // ---------- боссы сюжета ----------
  /** Гоблин-старьёвщик: сгорбленный, в капюшоне, с мешком чужих брошенных дел. */
  goblin: { glow: '#6f8a3a', bg: '#171a12', art: <>
    <path d="M70 52Q74 30 92 32Q110 36 106 60Q104 80 86 80Q70 76 70 52Z" fill="#6e5236" />
    {shade('M92 32Q110 36 106 60Q104 80 86 80Q100 66 98 50Q96 38 92 32Z', 0.25)}
    <path d="M78 48h10v8H78z" fill="#8a6c48" /><path d="M78 48l10 8M88 48l-10 8" stroke="#4a3624" strokeWidth=".8" />
    <path d="M90 30Q92 24 96 26" fill="none" stroke="#c9a77a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M22 124Q22 90 40 76Q50 70 60 70Q70 70 80 76Q98 90 98 124Z" fill="#3e3226" />
    {shade('M60 70Q70 70 80 76Q98 90 98 124H60Z', 0.25)}
    <path d="M40 78L84 112" stroke="#5a4430" strokeWidth="3.2" />
    <path d="M42 50L16 38Q26 50 42 58Z" fill="#7c8a46" /><path d="M78 50l26-12q-10 12-26 20z" fill="#7c8a46" />
    <path d="M40 51L24 43Q30 50 40 55Z" fill="#5a6430" /><path d="M80 51l16-8q-6 7-16 12z" fill="#4a5228" />
    <path d="M42 52Q42 30 60 30Q78 30 78 52Q78 66 60 72Q42 66 42 52Z" fill="#7c8a46" />
    {shade('M66 31Q78 36 78 52Q78 66 60 72Q72 62 72 50Q72 38 66 31Z', 0.22)}
    <path d="M38 56Q34 24 60 22Q86 24 82 56Q78 38 60 36Q42 38 38 56Z" fill="#2f261d" />
    {light('M42 44Q44 30 56 26', 0.2, 1.4)}
    <path d="M48 46l9 3M72 46l-9 3" stroke="#2a2a14" strokeWidth="2.2" strokeLinecap="round" />
    {glowEye(53, 51, '#e8c04a', 3, 1.8)}{glowEye(67, 51, '#e8c04a', 3, 1.8)}
    <path d="M59 52Q63 60 69 63Q63 65 58 61Z" fill="#8c9a50" />
    {shade('M63 56Q66 61 69 63Q64 64 61 62Z', 0.25)}
    <path d="M50 64Q60 70 70 64" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M53 65.4l1.2 2.4 1.2-2M64 66l1.2 2 1.2-2.4" fill="#efe6d0" stroke="#efe6d0" strokeWidth=".6" />
    <path d="M32 100Q28 96 30 92M28 100l-4 2" stroke="#7c8a46" strokeWidth="3" strokeLinecap="round" fill="none" />
  </> },

  /** Паучиха-ткачиха: бледная, с глазами-росинками, на паутине из недоговорённых слов. */
  spider: { glow: '#7d6a9a', bg: '#18151e', art: <>
    <g stroke="#cfc8d8" strokeWidth=".7" fill="none" opacity=".28">
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M60 46L${60 + Math.cos(a) * 70} ${46 + Math.sin(a) * 70}`} />; })}
      {[14, 26, 40, 54].map(r => <polygon key={r} points={Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return `${60 + Math.cos(a) * r},${46 + Math.sin(a) * r}`; }).join(' ')} />)}
    </g>
    <path d="M60 0V38" stroke="#d8d0e0" strokeWidth=".9" />
    {[-1, 1].map(k => [0, 1, 2, 3].map(i => {
      const kx = 60 + k * (22 + i * 5), ky = 30 + i * 12, fx = 60 + k * (34 + i * 6), fy = 66 + i * 12;
      return <g key={`${k}${i}`}>
        <path d={`M${60 + k * 8} ${54 + i * 3}L${kx} ${ky}L${fx} ${fy}`} fill="none" stroke="#4a3f5c" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M${60 + k * 8} ${54 + i * 3}L${kx} ${ky}`} fill="none" stroke="#a89cc0" strokeWidth="1" opacity=".7" />
      </g>;
    }))}
    <ellipse cx="60" cy="80" rx="18" ry="20" fill="#a99fb8" />
    {shade('M66 61Q78 68 78 80Q78 96 64 100Q72 90 72 80Q72 68 66 61Z', 0.25)}
    {light('M46 74Q48 64 56 61', 0.3, 1.6)}
    <path d="M60 70l5 7-5 7-5-7z" fill="#5a3550" /><path d="M60 86l4 5-4 5-4-5z" fill="#5a3550" />
    <ellipse cx="60" cy="54" rx="12" ry="10" fill="#b8afc6" />
    {shade('M64 45Q72 48 72 54Q72 62 62 64Q68 58 68 54Q68 48 64 45Z', 0.2)}
    {[[55, 52, 2.6], [65, 52, 2.6], [51, 48, 1.4], [69, 48, 1.4], [57, 47, 1.2], [63, 47, 1.2]].map(([x, y, r]) =>
      <g key={`${x}${y}`}><circle cx={x} cy={y} r={r * 2} fill="#9fe3ff" opacity=".18" /><circle cx={x} cy={y} r={r} fill="#9fe3ff" /><circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.32} fill="#fff" /></g>)}
    <path d="M56 60Q55 66 58 68M64 60Q65 66 62 68" fill="none" stroke="#e8e0d0" strokeWidth="2" strokeLinecap="round" />
  </> },

  /** Каменный страж: присел «на минутку» и окаменел. Мох, трещины, тлеющие глаза. */
  troll: { glow: '#8a6a3a', bg: '#17181b', art: <>
    <path d="M6 124Q6 84 28 66Q42 56 60 56Q78 56 92 66Q114 84 114 124Z" fill="#6b707a" />
    {shade('M60 56Q78 56 92 66Q114 84 114 124H60Z', 0.24)}
    {light('M14 104Q18 80 34 66', 0.2, 2)}
    <path d="M40 74Q60 66 80 74" fill="none" stroke="#575b64" strokeWidth="2" />
    <path d="M30 82l8 6-2 8M88 78l-6 8 4 6M58 92l2 8-4 6" fill="none" stroke="#3e424a" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M58 92l2 8-4 6" fill="none" stroke="#f0a640" strokeWidth=".9" opacity=".7" />
    <path d="M20 74Q28 64 40 66Q34 72 24 78Z" fill="#5d6f3a" /><path d="M84 64Q96 64 102 74Q92 72 86 70Z" fill="#4e5e30" />
    <path d="M44 52Q44 32 60 32Q76 32 76 52Q76 64 60 68Q44 64 44 52Z" fill="#7b808a" />
    {shade('M66 33Q76 38 76 52Q76 64 60 68Q70 60 70 52Q70 40 66 33Z', 0.24)}
    <path d="M48 36Q56 28 66 32Q60 34 52 40Z" fill="#5d6f3a" />
    <path d="M44 47Q60 40 76 47V51Q60 45 44 51Z" fill="#555a63" />
    {glowEye(53, 52, '#f0a640', 3.2, 1.1, false)}{glowEye(67, 52, '#f0a640', 3.2, 1.1, false)}
    <path d="M60 52l-2 6h4z" fill="#5f646d" />
    <path d="M51 62Q60 65 69 62" fill="none" stroke="#2e3036" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M53 62.6l1 -3 1.2 3M65 62.6l1-3 1.2 3" fill="#d8d2c4" />
    <ellipse cx="26" cy="110" rx="12" ry="9" fill="#757a84" /><ellipse cx="94" cy="110" rx="12" ry="9" fill="#62666f" />
    <path d="M20 106h12M88 106h12" stroke="#4e525a" strokeWidth="1.2" />
  </> },

  /** Джинн отсрочек: вежливая улыбка, чалма с рубином, вместо ног — дым. */
  djinn: { glow: '#3f8fa8', bg: '#121a1f', art: <>
    <path d="M28 72Q30 36 60 34Q90 36 92 72" fill="#2a5f70" opacity=".5" />
    <path d={SHOULDERS} fill="#4f97a8" />
    <path d={SHOULDER_SHADE} fill="#000" opacity=".2" />
    <path d="M36 122L44 90Q52 86 54 92L50 122ZM84 122L76 90Q68 86 66 92L70 122Z" fill="#6b2a3a" />
    <path d="M44 90L36 122M76 90L84 122" stroke={GOLD} strokeWidth="1.6" />
    <path d="M20 112Q40 100 60 110T100 108L112 124H8Z" fill="#2a5f70" opacity=".9" />
    <path d="M14 116Q34 106 50 114M70 112Q88 104 106 114" fill="none" stroke="#7cc4d4" strokeWidth="1.4" opacity=".4" strokeLinecap="round" />
    <Face skin="#4f97a8" eye="#f2c14e" brow="#16303a" lip="#24505c" smirk stern />
    <path d="M57 68Q60 76 63 68Q60 70 57 68Z" fill="#16303a" />
    <circle cx="44.6" cy="56" r="2.2" fill="none" stroke={GOLD} strokeWidth="1.1" /><circle cx="75.4" cy="56" r="2.2" fill="none" stroke={GOLD} strokeWidth="1.1" />
    <path d="M40 42Q36 20 60 18Q84 20 80 42Q72 32 60 33Q48 32 40 42Z" fill="#e8dcc4" />
    {shade('M66 19Q84 22 80 42Q76 34 70 32Q72 24 66 19Z', 0.18)}
    <path d="M42 36Q56 26 78 34M44 30Q58 22 74 26" fill="none" stroke="#b8a888" strokeWidth="1.2" />
    <path d="M60 24l4 5-4 6-4-6z" fill="#a8232f" /><path d="M60 24l4 5-4 1z" fill="#d84a54" />
    <path d="M62 24Q68 10 74 8Q70 16 64 26" fill={GOLD} />
    {light('M43 38Q42 26 52 21', 0.3, 1.4)}
  </> },

  /** Королева стужи: красивая и неподвижная, ледяная корона и воротник из сосулек. */
  queen: { glow: '#5aa6d6', bg: '#121a22', art: <>
    <path d="M26 88L20 42l12 26 2-34 10 30 6-38 10 32 10-32 6 38 10-30 2 34 12-26-6 46Z" fill="#9fcde6" opacity=".75" />
    <path d="M42 84V48Q42 24 60 24Q78 24 78 48V84Q72 88 68 82Q66 66 64 52H56Q54 66 52 82Q48 88 42 84Z" fill="#e8eef4" />
    {shade('M66 25Q78 30 78 48V84Q72 88 68 82Q66 66 64 52Z', 0.12)}
    <path d={SHOULDERS} fill="#cfe0ea" />
    <path d={SHOULDER_SHADE} fill="#000" opacity=".16" />
    <path d="M40 86L60 112L80 86Q70 92 60 92Q50 92 40 86Z" fill="#a8d4ec" />
    <path d="M60 98l5 7-5 7-5-7z" fill="#7fd0ff" /><path d="M60 98l5 7-5 1z" fill="#c8ecff" />
    <path d="M24 104l10-6M96 104l-10-6" stroke="#fff" strokeWidth="1.2" opacity=".5" strokeLinecap="round" />
    <Face skin="#dfe6ee" eye="#5ec8ff" brow="#b8cfde" lip="#7f9ab6" female stern />
    <path d="M46 34Q60 28 74 34L72 40Q60 34 48 40Z" fill="#e8eef4" />
    <path d="M47 30l3-14 4 10 6-16 6 16 4-10 3 14Q60 26 47 30Z" fill="#bfe8ff" stroke="#fff" strokeWidth=".8" />
    <path d="M60 10l2 12h-4z" fill="#fff" opacity=".7" />
    {[[22, 30], [98, 36], [16, 60], [104, 64], [88, 18]].map(([x, y]) => <path key={x} d={`M${x - 3} ${y}h6M${x} ${y - 3}v6`} stroke="#c8ecff" strokeWidth="1" opacity=".6" />)}
  </> },

  /** Повелитель тумана — магистр Аларик, ставший туманом. Глаза светятся, края фигуры тают. */
  lord: { glow: '#6a5ac0', bg: '#15131e', art: <>
    <path d="M30 80Q26 30 60 22Q94 30 90 80Q84 64 80 46Q72 34 60 34Q48 34 40 46Q36 64 30 80Z" fill="#3c3752" />
    {shade('M60 22Q94 30 90 80Q84 64 80 46Q72 34 60 34Z', 0.2)}
    <path d={SHOULDERS} fill="#4b4660" />
    <path d={SHOULDER_SHADE} fill="#000" opacity=".22" />
    <path d="M14 120Q18 100 36 92L44 120ZM106 120Q102 100 84 92L76 120Z" fill="#5a5470" />
    <path d="M36 92L44 120M84 92L76 120" stroke="#8f86a8" strokeWidth="1" opacity=".7" />
    <circle cx="60" cy="106" r="7" fill="none" stroke={GOLD} strokeWidth="1.6" opacity=".7" />
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x="59.4" y="95" width="1.2" height="3" fill={GOLD} opacity=".7" transform={`rotate(${i * 45} 60 106)`} />)}
    <path d="M57 99l3 6-2 4 3 5" fill="none" stroke="#15131e" strokeWidth="1.4" />
    <Face skin="#a7a3b5" eye="#d0c4ff" brow="#e6e2ec" lip="#6e6880" old stern />
    <path d="M48 62Q50 92 60 100Q70 92 72 62Q66 70 60 70Q54 70 48 62Z" fill="#dcd8e4" opacity=".92" />
    <path d="M54 72Q56 86 60 94M66 72Q64 86 60 94" fill="none" stroke="#a7a3b5" strokeWidth=".8" opacity=".7" />
    <path d="M54 63.4Q60 61.6 66 63.4" fill="none" stroke="#dcd8e4" strokeWidth="2.6" strokeLinecap="round" />
    <ellipse cx="53.5" cy="49.3" rx="5" ry="3.4" fill="#c8b8ff" opacity=".3" /><ellipse cx="66.5" cy="49.3" rx="5" ry="3.4" fill="#c8b8ff" opacity=".3" />
    {[[22, 96, 18], [98, 92, 16], [36, 30, 10], [86, 26, 12], [60, 116, 22]].map(([x, y, r], i) =>
      <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.45} fill="#b9b4cc" opacity=".16" />)}
    <path d="M18 84Q8 70 16 56M102 80Q112 66 104 52" fill="none" stroke="#b9b4cc" strokeWidth="3" strokeLinecap="round" opacity=".22" />
  </> },
};

export function BossArt({ id, defeated }: { id: string; defeated: boolean }) {
  const a = ART[id] ?? ART.sloth;
  const g = `boss-glow-${id}`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={defeated ? 'boss-art defeated' : 'boss-art'}>
      <defs>
        <radialGradient id={g} cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor={a.glow} stopOpacity=".55" />
          <stop offset="1" stopColor={a.glow} stopOpacity="0" />
        </radialGradient>
        <clipPath id="boss-clip"><circle cx="60" cy="60" r="55" /></clipPath>
      </defs>
      <circle cx="60" cy="60" r="56" fill={a.bg} />
      <g clipPath="url(#boss-clip)" className="boss-body">
        <circle cx="60" cy="54" r="56" fill={`url(#${g})`} />
        {a.art}
      </g>
      <circle cx="60" cy="60" r="56" fill="none" stroke="#3a2a2e" strokeWidth="2.4" />
      <circle cx="60" cy="60" r="53.6" fill="none" stroke={GOLD} strokeWidth=".7" opacity=".45" />
      {defeated && <path d="M28 92L92 28" stroke="#c43a48" strokeWidth="3.4" strokeLinecap="round" opacity=".9" />}
    </svg>
  );
}

/** Все боссы — для галереи. */
export const BOSS_IDS = Object.keys(ART);

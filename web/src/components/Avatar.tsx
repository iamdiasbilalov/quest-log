import type { ReactNode } from 'react';

/**
 * Десять героев — портреты по пояс. Свет падает слева сверху: у каждой формы есть
 * основной цвет, теневая сторона справа и светлая кромка слева.
 * С уровнем растёт снаряжение: 4+ — латунная окантовка, 7+ — наплечники,
 * 10+ — фибула героя, 13+ — сияние за головой.
 */

export interface HeroDef {
  id: string;
  name: string;
  tagline: string;
  stat: 'body' | 'mind' | 'spirit' | 'skill';
  /** Фон портрета. */
  bg: string;
  /** Слой за плечами (оружие, капюшон, волосы). */
  back?: ReactNode;
  /** Сам портрет. */
  art: ReactNode;
}

const GOLD = '#d4ad62';
const INK = '#15110e';
const STEEL = '#9aa5ae';

// ---------- общие части портрета ----------

/** Тень на правой стороне формы и светлая кромка слева. */
export const shade = (d: string, o = 0.24) => <path d={d} fill="#000" opacity={o} />;
export const light = (d: string, o = 0.22, w = 1.4) => <path d={d} fill="none" stroke="#fff" strokeWidth={w} strokeLinecap="round" opacity={o} />;

export const SHOULDERS = 'M8 122C10 100 27 88 48 84H72C93 88 110 100 112 122Z';
export const SHOULDER_SHADE = 'M60 84H72C93 88 110 100 112 122H60Z';
const MALE = 'M45 48C45 34 51 27 60 27S75 34 75 48C75 60 69 70 60 73C51 70 45 60 45 48Z';
const FEMALE = 'M46 48C46 34 52 28 60 28S74 34 74 48C74 59 68 68 60 71C52 68 46 59 46 48Z';
const FACE_SHADE = 'M65 28C71 31 75 38 75 48C75 60 69 70 60 73C66 66 69 57 68.5 47C68 38 67 32 65 28Z';

interface FaceProps {
  skin: string; eye: string; brow: string; lip?: string;
  female?: boolean; stern?: boolean; old?: boolean; smirk?: boolean;
}

function Eye({ x, eye, female }: { x: number; eye: string; female?: boolean }) {
  return (
    <g>
      <path d={`M${x - 3.4} 49.4Q${x} 46.6 ${x + 3.4} 49.4Q${x} 51.6 ${x - 3.4} 49.4Z`} fill="#efe8de" />
      <circle cx={x} cy="49.3" r="1.75" fill={eye} />
      <circle cx={x} cy="49.3" r=".85" fill={INK} />
      <circle cx={x - 0.6} cy="48.7" r=".45" fill="#fff" />
      <path d={`M${x - 3.6} 49.3Q${x} 46.2 ${x + 3.6} 49.3`} fill="none" stroke={INK} strokeWidth={female ? 1.3 : 1.05} strokeLinecap="round" />
      {female && <path d={`M${x + (x < 60 ? -3.6 : 3.6)} 49.3l${x < 60 ? -1.2 : 1.2} -.9`} stroke={INK} strokeWidth=".9" strokeLinecap="round" />}
    </g>
  );
}

/** Шея, уши, лицо и черты лица. */
export function Face({ skin, eye, brow, lip = '#9a5a4c', female, stern, old, smirk }: FaceProps) {
  const face = female ? FEMALE : MALE;
  return (
    <g>
      <path d="M52 64V83Q60 89 68 83V64Z" fill={skin} />
      {shade('M52 69Q60 79 68 69V77Q60 84 52 77Z', 0.3)}
      {shade('M63 66H68V83Q65 86 63 86Z', 0.16)}
      <ellipse cx="45" cy="51" rx="2.8" ry="4.6" fill={skin} />
      <ellipse cx="75" cy="51" rx="2.8" ry="4.6" fill={skin} />
      {shade('M74.5 47.5Q76.8 51 74.6 54.6', 0.3)}
      <path d={face} fill={skin} />
      {shade(FACE_SHADE, 0.18)}
      {light('M48 45C48 37 51.5 32 56 30', 0.28)}
      <ellipse cx="51.5" cy="57.5" rx="3.6" ry="2" fill="#d9725f" opacity={female ? 0.22 : 0.1} />
      <ellipse cx="68.5" cy="57.5" rx="3.6" ry="2" fill="#d9725f" opacity={female ? 0.18 : 0.08} />
      <Eye x={53.5} eye={eye} female={female} />
      <Eye x={66.5} eye={eye} female={female} />
      <path d={stern ? 'M49.5 44.2Q53.5 44 57.5 46' : 'M49.5 45Q53.2 42.8 57.2 44.4'} fill="none" stroke={brow} strokeWidth={female ? 1.5 : old ? 2.4 : 2} strokeLinecap="round" />
      <path d={stern ? 'M62.5 46Q66.5 44 70.5 44.2' : 'M62.8 44.4Q66.8 42.8 70.5 45'} fill="none" stroke={brow} strokeWidth={female ? 1.5 : old ? 2.4 : 2} strokeLinecap="round" />
      <path d="M60.6 50.5Q61.8 55.5 62.6 58.4Q61 60 58.4 59.1" fill="none" stroke="#000" strokeWidth="1" strokeLinecap="round" opacity=".28" />
      {light('M59.4 52Q58.9 55.5 58.6 57.4', 0.2, 0.9)}
      {old && <>
        <path d="M53 37.5Q60 35.8 67 37.5M54.5 40Q60 38.8 65.5 40" fill="none" stroke="#000" strokeWidth=".7" opacity=".22" />
        <path d="M50.5 52.6Q53.5 54 56.5 52.6M63.5 52.6Q66.5 54 69.5 52.6" fill="none" stroke="#000" strokeWidth=".7" opacity=".25" />
      </>}
      <path d={smirk ? 'M55.5 64.2Q60 65.6 64.8 62.8' : 'M55.6 64Q60 65.3 64.4 64'} fill="none" stroke={lip} strokeWidth={female ? 1.5 : 1.2} strokeLinecap="round" />
      {female && <path d="M56.6 64.6Q60 67.4 63.4 64.6Z" fill={lip} opacity=".55" />}
      {light('M57.5 66.3Q60 67.1 62.5 66.3', 0.22, 0.9)}
    </g>
  );
}

/** Рукоять меча над плечом. */
const Hilt = ({ x, y, flip, color = '#3a2418', guard = STEEL }: { x: number; y: number; flip?: boolean; color?: string; guard?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${flip ? -18 : 18})`}>
    <rect x="-1.8" y="-14" width="3.6" height="14" rx="1" fill={color} />
    <path d="M-1.8 -11h3.6M-1.8 -7.5h3.6M-1.8 -4h3.6" stroke="#000" strokeWidth=".6" opacity=".4" />
    <circle cx="0" cy="-15.5" r="2.4" fill={guard} />
    <rect x="-8" y="0" width="16" height="2.6" rx="1.2" fill={guard} />
    {light('M-7 .6H6', 0.4, 0.7)}
  </g>
);

// ---------- герои ----------

export const HEROES: HeroDef[] = [
  {
    id: 'knight', name: 'Рыцарь', tagline: 'Щит и меч. Не отступает.', stat: 'body', bg: '#26303b',
    back: <Hilt x={87} y={92} />,
    art: <>
      <path d={SHOULDERS} fill="#7f8b96" />
      {shade(SHOULDER_SHADE, 0.26)}
      <path d="M44 96Q60 102 76 96L80 122H40Z" fill="#203a63" />
      {shade('M60 99Q68 99 76 96L80 122H60Z', 0.25)}
      <path d="M52 110L60 104L68 110V114L60 108L52 114Z" fill="#c9d1d8" />
      <path d="M11 113C13 97 25 88 42 85C40 96 33 105 22 113Z" fill="#a7b2bb" />
      {light('M14 108C17 97 26 90 39 87', 0.4)}
      <path d="M109 113C107 97 95 88 78 85C80 96 87 105 98 113Z" fill="#7a8590" />
      <path d="M45 79Q60 87 75 79L77 91Q60 99 43 91Z" fill="#8c98a2" />
      {shade('M60 85Q68 84 75 79L77 91Q68 96 60 96Z', 0.22)}
      {light('M45 81Q52 85 58 86', 0.35)}
      <Face skin="#e2ae8a" eye="#5b7a99" brow="#3b2a20" stern />
      <path d="M47 56C49 66 54 71 60 73C66 71 71 66 73 56C70 62 66 66 60 66.5C54 66 50 62 47 56Z" fill="#3b2a20" opacity=".2" />
      <path d="M45 45C44 30 52 24 61 24S77 30 76 43C72 36 66 33 59 34C53 35 48 39 45 45Z" fill="#3b2a20" />
      <path d="M45 45C45 38 47 34 50 31C48 36 48 41 48 46Z" fill="#3b2a20" />
      {light('M52 29.5Q58 26.6 66 28.6', 0.25, 1.2)}
      <path d="M50.6 41.6L53.8 47" stroke="#b47460" strokeWidth=".9" strokeLinecap="round" />
    </>,
  },
  {
    id: 'mage', name: 'Маг', tagline: 'Знание — его сила.', stat: 'mind', bg: '#1e2a3f',
    back: <>
      <path d="M36 64C32 38 43 17 60 16S88 38 84 64L82 86H38Z" fill="#26355c" />
      <circle cx="33" cy="39" r="10" fill="#8fd3e8" opacity=".2" />
      <path d="M31.6 48H34.4L35.6 122H31.6Z" fill="#4a3020" />
      {light('M32.6 52V120', 0.2, 0.8)}
      <path d="M33 30L37.4 39L33 49L28.6 39Z" fill="#7cc4dc" />
      <path d="M33 30L37.4 39L33 49Z" fill="#000" opacity=".22" />
      <path d="M33 32.4L30.4 39" stroke="#fff" strokeWidth=".9" opacity=".7" />
    </>,
    art: <>
      <path d={SHOULDERS} fill="#2b3b66" />
      {shade(SHOULDER_SHADE, 0.3)}
      {light('M12 112C15 99 26 90 42 86', 0.18)}
      <path d="M42 86Q60 101 78 86" fill="none" stroke="#c4ccd6" strokeWidth="2.4" />
      <path d="M46 92Q60 104 74 92" fill="none" stroke="#c4ccd6" strokeWidth=".8" strokeDasharray="2 2" opacity=".7" />
      <Face skin="#e2bc9e" eye="#6b8ea6" brow="#d6d0c6" old />
      <path d="M45 46C43 52 43 58 45 62L47 60C46 55 46 50 47 47ZM75 46C77 52 77 58 75 62L73 60C74 55 74 50 73 47Z" fill="#cfc9bf" />
      <path d="M47 56C48 66 53 72 60 73C67 72 72 66 73 56C75 70 70 88 60 99C50 88 45 70 47 56Z" fill="#d8d2c8" />
      {shade('M62 72C67 70 72 64 73 56C75 70 70 88 60 99C64 88 64 80 62 72Z', 0.18)}
      <path d="M53 70Q55 82 58 92M60 74V96M66 70Q65 82 62 92" fill="none" stroke="#a9a298" strokeWidth=".7" />
      <path d="M52.6 61.2Q56.5 58.6 60 60.8Q63.5 58.6 67.4 61.2Q64 65.4 60 63.4Q56 65.4 52.6 61.2Z" fill="#e9e5de" />
      <path d="M41 51C41 30 50 21 60 21S79 30 79 51H76C75 36 68 28.5 60 28.5S45 36 44 51Z" fill="#2b3b66" />
      {shade('M60 21C70 21 79 30 79 51H76C75 36 68 28.5 60 28.5Z', 0.22)}
      {light('M44 46C45 34 51 26 59 24', 0.2)}
      <circle cx="60" cy="96" r="3.2" fill="#7cc4dc" />
      <circle cx="59" cy="95" r="1" fill="#fff" opacity=".8" />
    </>,
  },
  {
    id: 'archer', name: 'Лучница', tagline: 'Видит цель — попадает.', stat: 'skill', bg: '#22301f',
    back: <>
      <path d="M83 50L94 54L88 90L77 86Z" fill="#6b4428" />
      {shade('M89 52L94 54L88 90L84 89Z', 0.3)}
      {[0, 1, 2].map(i => <g key={i} transform={`translate(${84 + i * 3.6} ${46 + i * 1.4}) rotate(${12 + i * 4})`}>
        <path d="M0 0L-2.2 -9L1.8 -1Z" fill={i === 1 ? '#a8322e' : '#e7e0d2'} />
        <path d="M0 0L2.4 -9.4L-1.4 -1Z" fill={i === 1 ? '#7d2420' : '#c9c1b2'} />
      </g>)}
      <path d="M45 46C42 60 44 76 50 82H70C76 76 78 60 75 46Z" fill="#7d3519" />
      <path d="M36 66C34 40 44 20 60 19S86 40 84 66L82 86H38Z" fill="#2d4a2d" />
    </>,
    art: <>
      <path d={SHOULDERS} fill="#5a3d27" />
      {shade(SHOULDER_SHADE, 0.28)}
      <path d="M8 122C10 100 27 88 46 84L53 98L44 122Z" fill="#2f4d2f" />
      <path d="M112 122C110 100 93 88 74 84L67 98L76 122Z" fill="#253f25" />
      {light('M12 112C15 99 27 90 44 86', 0.2)}
      <path d="M36 92L86 122H77L34 99Z" fill="#3a2516" />
      <rect x="52.5" y="104" width="6" height="5" rx="1" fill="none" stroke={GOLD} strokeWidth="1.2" transform="rotate(31 55.5 106.5)" />
      <Face skin="#efc4a2" eye="#4f7a45" brow="#7a3416" lip="#b0544f" female />
      {[[50, 55.5], [52.5, 54.6], [51.2, 57.6], [68, 55.4], [69.8, 57.2], [67, 57.6]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".45" fill="#a0583a" opacity=".6" />)}
      <path d="M46 46C45 32 52 26 60 26S75 32 74 44C70 37 63 33 56 35C51 37 48 41 46 46Z" fill="#7d3519" />
      {light('M53 30.4Q59 27.6 67 30', 0.3, 1.1)}
      {[0, 1, 2, 3, 4].map(i => <g key={i}>
        <ellipse cx={47.6 - i * 0.8} cy={63 + i * 6.6} rx="3.6" ry="4" fill="#7d3519" />
        {light(`M${45.4 - i * 0.8} ${61.4 + i * 6.6}Q${47 - i * 0.8} ${60 + i * 6.6} ${49 - i * 0.8} ${61 + i * 6.6}`, 0.3, 0.8)}
      </g>)}
      <path d="M41 52C40 32 49 22 60 22S80 32 79 52H76.5C76 36 69 28 60 28S44 36 43.5 52Z" fill="#2f4d2f" />
      {shade('M60 22C71 22 80 32 79 52H76.5C76 36 69 28 60 28Z', 0.25)}
    </>,
  },
  {
    id: 'ninja', name: 'Ниндзя', tagline: 'Тихо делает невозможное.', stat: 'skill', bg: '#1d2128',
    back: <>
      <Hilt x={33} y={92} flip color="#24262c" guard="#3c3f46" />
      <path d="M77 41Q91 43 99 53Q90 48 78 46Z" fill="#6a1f2a" />
      <path d="M77 44Q88 50 92 60Q84 53 77 48Z" fill="#561923" />
    </>,
    art: <>
      <path d={SHOULDERS} fill="#262a31" />
      {shade(SHOULDER_SHADE, 0.3)}
      {light('M12 112C15 99 27 90 44 86', 0.14)}
      <path d="M45 84L60 105L75 84" fill="none" stroke="#3b4049" strokeWidth="2.4" />
      <path d="M20 104Q30 96 42 92M100 104Q90 96 78 92" fill="none" stroke="#1a1d22" strokeWidth="1.4" />
      <Face skin="#d6a27a" eye="#5a3b22" brow="#15161a" stern />
      <path fillRule="evenodd" d="M42 50C41 31 50 23 60 23S79 31 78 50V76C70 81 50 81 42 76ZM47 44.2Q60 41.6 73 44.2L73 54.6Q60 56.6 47 54.6Z" fill="#1e2126" />
      {shade('M60 23C70 23 79 31 78 50V76C72 79 66 80 60 80V56.6Q66 56 73 54.6V44.2Q66 43 60 42.6Z', 0.22)}
      {light('M45 46C45 34 51 27 58 25', 0.16)}
      <path d="M50 64Q60 68 70 64M48 70Q60 74 72 70" fill="none" stroke="#000" strokeWidth=".8" opacity=".35" />
      <path d="M42 39.5Q60 35.5 78 39.5L78 43.5Q60 39.5 42 43.5Z" fill="#6a1f2a" />
      <rect x="55" y="37" width="10" height="5.6" rx="1" fill="#8a949c" />
      {light('M56 38.2H64', 0.5, 0.7)}
    </>,
  },
  {
    id: 'viking', name: 'Викинг', tagline: 'Сила, упорство, ни шагу назад.', stat: 'body', bg: '#2a2722',
    back: <path d="M4 122C5 96 21 81 46 79H74C99 81 115 96 116 122Z" fill="#5f4d3a" />,
    art: <>
      <path d={SHOULDERS} fill="#56402d" />
      {shade(SHOULDER_SHADE, 0.28)}
      <path d="M28 93C35 82 48 80 60 84C72 80 85 82 92 93C82 97 71 92 60 97C49 92 38 97 28 93Z" fill="#8a7357" />
      {[30, 38, 46, 54, 62, 70, 78, 86].map(x => <path key={x} d={`M${x} ${92 - (x > 56 ? (88 - x) / 8 : (x - 28) / 8)}l2 4`} stroke="#5f4d3a" strokeWidth="1.2" strokeLinecap="round" />)}
      {shade('M60 84C72 80 85 82 92 93C82 97 71 92 60 97Z', 0.2)}
      <circle cx="60" cy="104" r="4" fill="none" stroke="#a7aeb5" strokeWidth="1.6" />
      <Face skin="#ebbd9a" eye="#5f9fc4" brow="#a85a26" stern />
      <path d="M43 44C40 54 40 66 44 75L47 73C45 63 45 53 46 46ZM77 44C80 54 80 66 76 75L73 73C75 63 75 53 74 46Z" fill="#b5602c" />
      <path d="M45 53C46 66 52 74 60 76C68 74 74 66 75 53C78 67 76 85 66 97L60 92L54 97C44 85 42 67 45 53Z" fill="#b5602c" />
      {shade('M64 75C70 72 74 64 75 53C78 67 76 85 66 97L63 94C68 84 67 80 64 75Z', 0.2)}
      <path d="M50 72Q53 82 56 92M60 77V91M70 72Q67 82 64 92" fill="none" stroke="#7d3e18" strokeWidth=".8" />
      {light('M48 66Q50 74 54 80', 0.25, 1)}
      <path d="M51.6 62Q56 58.4 60 61Q64 58.4 68.4 62Q65 66.8 60 64.2Q55 66.8 51.6 62Z" fill="#c76e34" />
      <circle cx="56.6" cy="93" r="1.6" fill="#a7aeb5" /><circle cx="63.4" cy="93" r="1.6" fill="#a7aeb5" />
      <path d="M42.5 45C42.5 28 51 21 60 21S77.5 28 77.5 45Z" fill="#6c737b" />
      {shade('M60 21C69 21 77.5 28 77.5 45H60Z', 0.24)}
      {light('M46 40C46 30 52 24 58 23', 0.3)}
      <path d="M59 21.5V45" stroke="#565c64" strokeWidth="1.6" />
      <path d="M42 42H78V47H42Z" fill="#555b63" />
      <path d="M58.4 45H61.6L61.1 57H58.9Z" fill="#60676f" />
      {[46, 52, 68, 74].map(x => <circle key={x} cx={x} cy="44.5" r=".9" fill="#c2c8cd" />)}
    </>,
  },
  {
    id: 'druid', name: 'Друидка', tagline: 'Растёт каждый день.', stat: 'spirit', bg: '#222a1c',
    back: <path d="M44 44C39 58 37 78 41 94H79C83 78 81 58 76 44Z" fill="#33201a" />,
    art: <>
      <path d={SHOULDERS} fill="#46533a" />
      {shade(SHOULDER_SHADE, 0.28)}
      {[[18, 104, -30], [27, 96, -20], [37, 91, -8], [83, 91, 8], [93, 96, 20], [102, 104, 30]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 -7C5 -4 5 4 0 7C-5 4 -5 -4 0 -7Z" fill={i % 2 ? '#6c8a3c' : '#55702f'} />
          <path d="M0 -6V6" stroke="#3c4f22" strokeWidth=".6" />
        </g>
      ))}
      <path d="M46 92Q53 100 60 98Q67 100 74 92" fill="none" stroke="#9aa86a" strokeWidth=".9" strokeDasharray="1.6 1.6" />
      <rect x="57.5" y="99" width="5" height="9" rx="2.5" fill="#6b4a2a" />
      <Face skin="#c48a66" eye="#b8862c" brow="#2a1912" lip="#8e4a40" female />
      <path d="M50 55.5L53 60M52.5 55L55 58.6M70 55.5L67 60M67.5 55L65 58.6" stroke="#ece4cf" strokeWidth=".8" strokeLinecap="round" opacity=".8" />
      <circle cx="60" cy="41" r=".9" fill="#ece4cf" opacity=".85" />
      <path d="M46 47C46 32 52 27 60 27S74 32 74 47C70 38 64 32.5 60 33.6C56 32.5 50 38 46 47Z" fill="#33201a" />
      {light('M50 35Q54 30 59 29', 0.22, 1)}
      <path d="M45 38Q60 33.4 75 38" fill="none" stroke="#6b4a2a" strokeWidth="1.8" />
      <path d="M47 37L44 28L41 25M44 28L47 24M73 37L76 28L79 25M76 28L73 24" fill="none" stroke="#6b4a2a" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M52 35.4C54 31.6 58 31.6 58 35C55.6 36.2 53.6 36.2 52 35.4ZM68 35.4C66 31.6 62 31.6 62 35C64.4 36.2 66.4 36.2 68 35.4Z" fill="#6c8a3c" />
    </>,
  },
  {
    id: 'samurai', name: 'Самурай', tagline: 'Путь — это дисциплина.', stat: 'spirit', bg: '#2a1f22',
    back: <Hilt x={87} y={92} color="#1d1b1f" guard="#8a7a52" />,
    art: <>
      <path d={SHOULDERS} fill="#2a2a30" />
      {shade(SHOULDER_SHADE, 0.26)}
      <path d="M48 84L60 101L72 84" fill="none" stroke="#e7e0d3" strokeWidth="3" />
      <path d="M44 86L60 106L76 86" fill="none" stroke="#141418" strokeWidth="2.4" />
      <path d="M9 116C11 99 24 89 42 86L46 104C34 106 21 110 9 116Z" fill="#8a2230" />
      <path d="M111 116C109 99 96 89 78 86L74 104C86 106 99 110 111 116Z" fill="#6c1a25" />
      {[0, 1, 2, 3].map(i => <g key={i}>
        <path d={`M${11 + i * 1.2} ${112 - i * 5}Q${27} ${103 - i * 5} ${44 - i * 0.4} ${101 - i * 4.4}`} fill="none" stroke="#d6c7a4" strokeWidth=".8" />
        <path d={`M${109 - i * 1.2} ${112 - i * 5}Q${93} ${103 - i * 5} ${76 + i * 0.4} ${101 - i * 4.4}`} fill="none" stroke="#b8a986" strokeWidth=".8" />
      </g>)}
      {light('M13 108C16 98 26 91 40 88', 0.3)}
      <Face skin="#dcae86" eye="#3a2a20" brow="#141418" stern />
      <path d="M55.4 61.6Q58 60.6 60 61.6Q62 60.6 64.6 61.6" fill="none" stroke="#141418" strokeWidth=".9" opacity=".7" />
      <path d="M45 46C45 30 52 25 60 25S75 30 75 46C72 39 66 36 60 36S48 39 45 46Z" fill="#141418" />
      <path d="M45 46C44 50 44 54 45 56L46.6 54C46 51 46 48 46.8 46ZM75 46C76 50 76 54 75 56L73.4 54C74 51 74 48 73.2 46Z" fill="#141418" />
      {light('M51 31Q56 27.4 63 28', 0.18, 1.1)}
      <path d="M56 26L57 19H63L64 26Z" fill="#141418" />
      <rect x="55.4" y="21.6" width="9.2" height="2.4" rx="1" fill="#e7e0d3" />
    </>,
  },
  {
    id: 'pirate', name: 'Пиратка', tagline: 'Свои правила, свой курс.', stat: 'skill', bg: '#2c1d1f',
    back: <>
      <path d="M40 46C33 62 35 82 42 92H78C85 82 87 62 80 46Z" fill="#221612" />
      {[[40, 70], [38, 80], [42, 88], [80, 70], [82, 80], [78, 88]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.4" fill="#221612" />)}
    </>,
    art: <>
      <path d={SHOULDERS} fill="#6a1c25" />
      {shade(SHOULDER_SHADE, 0.3)}
      {light('M12 112C15 99 27 90 44 86', 0.2)}
      <path d="M46 84L56 112L48 122H36Z" fill="#541520" />
      <path d="M74 84L64 112L72 122H84Z" fill="#431019" />
      <path d="M46 84L56 112M74 84L64 112" stroke={GOLD} strokeWidth="1" />
      <path d="M52 83Q60 94 68 83L66 97Q60 101 54 97Z" fill="#e8e1d3" />
      <path d="M54 88Q60 92 66 88M55 92Q60 96 65 92" fill="none" stroke="#bfb6a5" strokeWidth=".7" />
      {[104, 114].map(y => <g key={y}><circle cx="47" cy={y} r="1.6" fill={GOLD} /><circle cx="73" cy={y} r="1.6" fill={GOLD} /></g>)}
      <Face skin="#b67852" eye="#7a5a2a" brow="#1f1410" lip="#8a3a34" female smirk />
      <circle cx="69.6" cy="60.2" r=".55" fill="#3a2016" />
      <circle cx="45" cy="57.5" r="2.4" fill="none" stroke={GOLD} strokeWidth="1" />
      <path d="M45 41Q60 37 75 41L76 46Q60 41.6 44 46Z" fill="#9a2a2a" />
      <path d="M45 44C42 52 43 60 46 64L47.4 61C46 56 46 50 46.6 46Z" fill="#221612" />
      <path d="M44 38C46 23 74 23 76 38Z" fill="#1f1a1a" />
      {shade('M60 26.6C68 26.6 75 30 76 38H60Z', 0.24)}
      <path d="M31 39C38 31 49 34 60 28C71 34 82 31 89 39C82 42 76 36 70 39C66 35 54 35 50 39C44 36 38 42 31 39Z" fill="#241e1e" />
      <path d="M31 39C38 31 49 34 60 28C71 34 82 31 89 39" fill="none" stroke={GOLD} strokeWidth="1.1" />
      {light('M36 36C42 32 50 33 58 29.6', 0.18, 1)}
    </>,
  },
  {
    id: 'robot', name: 'Робот', tagline: 'Оптимизирует всё подряд.', stat: 'mind', bg: '#1c2830',
    back: <>
      <path d="M42.5 45L39 33M77.5 45L81 33" stroke="#7d8892" strokeWidth="1.6" />
      <circle cx="39" cy="32" r="2.2" fill="#5ad1e0" /><circle cx="81" cy="32" r="2.2" fill="#5ad1e0" />
      <circle cx="39" cy="32" r="4.4" fill="#5ad1e0" opacity=".22" /><circle cx="81" cy="32" r="4.4" fill="#5ad1e0" opacity=".22" />
    </>,
    art: <>
      <path d={SHOULDERS} fill="#76818c" />
      {shade(SHOULDER_SHADE, 0.28)}
      <path d="M14 112C16 98 27 90 43 86L46 98C35 101 24 106 14 112Z" fill="#8d98a2" />
      <path d="M106 112C104 98 93 90 77 86L74 98C85 101 96 106 106 112Z" fill="#69737d" />
      {light('M16 108C19 98 28 91 41 88', 0.35)}
      <path d="M40 98H80M46 98V122M74 98V122" stroke="#5a646e" strokeWidth="1" />
      {[[22, 106], [32, 98], [88, 98], [98, 106]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#c3cad0" />)}
      <circle cx="60" cy="108" r="6.5" fill="#1b2229" />
      <circle cx="60" cy="108" r="4" fill="#5ad1e0" />
      <circle cx="58.6" cy="106.6" r="1.2" fill="#fff" opacity=".8" />
      <rect x="51" y="70" width="5" height="16" rx="1.5" fill="#5f6973" /><rect x="64" y="70" width="5" height="16" rx="1.5" fill="#4f5861" />
      {light('M52.2 72V84', 0.35, 0.8)}
      <path d="M44 31Q44 24 51 24H69Q76 24 76 31V61Q76 70 68 72H52Q44 70 44 61Z" fill="#a1acb6" />
      {shade('M60 24H69Q76 24 76 31V61Q76 70 68 72H60Z', 0.24)}
      {light('M47 58V32Q47 27 52 26.6', 0.4)}
      <path d="M44 38H76M60 24V38" stroke="#7d8892" strokeWidth=".8" />
      <rect x="40.5" y="44" width="4" height="10" rx="1.5" fill="#7d8892" /><rect x="75.5" y="44" width="4" height="10" rx="1.5" fill="#66717b" />
      <rect x="46.5" y="42.5" width="27" height="11" rx="5.5" fill="#141b21" />
      <ellipse cx="53.5" cy="48" rx="3.4" ry="2.4" fill="#5ad1e0" />
      <ellipse cx="66.5" cy="48" rx="3.4" ry="2.4" fill="#5ad1e0" />
      <ellipse cx="52.6" cy="47.2" rx="1" ry=".7" fill="#fff" opacity=".85" /><ellipse cx="65.6" cy="47.2" rx="1" ry=".7" fill="#fff" opacity=".85" />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={52 + i * 3.4} y="60" width="1.8" height="6" rx=".9" fill="#5a646e" />)}
      {[[48, 28], [72, 28], [48, 67], [72, 67]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" fill="#d5dbe0" />)}
    </>,
  },
  {
    id: 'cat', name: 'Кот-странник', tagline: 'Любопытство ведёт вперёд.', stat: 'spirit', bg: '#24292e',
    back: <path d="M38 88C34 74 40 64 50 62H70C80 64 86 74 82 88Z" fill="#2f3b42" />,
    art: <>
      <path d={SHOULDERS} fill="#36444c" />
      {shade(SHOULDER_SHADE, 0.28)}
      {light('M12 112C15 99 27 90 44 86', 0.2)}
      <path d="M40 80Q60 92 80 80L82 90Q60 102 38 90Z" fill="#963a2e" />
      {shade('M60 87Q71 86 80 80L82 90Q71 97 60 97Z', 0.24)}
      <path d="M66 92L70 112L64 110L62 92Z" fill="#7d2f25" />
      {[64, 66.5, 69].map(x => <path key={x} d={`M${x} 110.5v4`} stroke="#7d2f25" strokeWidth="1" />)}
      <circle cx="50" cy="98" r="2.6" fill={GOLD} />
      <path d="M44 42L44 23L57 32Z" fill="#cf7f35" />
      <path d="M76 42L76 23L63 32Z" fill="#b86c2a" />
      <path d="M46 36L46 27L53 31.6Z" fill="#e3a49a" /><path d="M74 36L74 27L67 31.6Z" fill="#cf9086" />
      <path d="M42 52C42 38 50 30 60 30S78 38 78 52C78 64 70 72 60 72S42 64 42 52Z" fill="#d98a3c" />
      {shade('M64 30.6C72 32.6 78 40 78 52C78 64 70 72 60 72C68 66 71 58 70.6 49C70.2 40 67.6 34 64 30.6Z', 0.18)}
      {light('M45 48C45 40 49 34 55 32', 0.3)}
      <path d="M56 31.6L57.6 38M60 31V38.6M64 31.6L62.4 38M43 48L49 50M42.6 53L48.6 53.4M77 48L71 50M77.4 53L71.4 53.4" stroke="#8f4a1a" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M50 60C50 54 55 53 60 56C65 53 70 54 70 60C70 66 65 69 60 69S50 66 50 60Z" fill="#f1e4d2" />
      <path d="M57.6 57.6H62.4L60 60.4Z" fill="#c9787a" />
      <path d="M60 60.4V62.6M60 62.6Q58 64.6 56.4 63.6M60 62.6Q62 64.6 63.6 63.6" fill="none" stroke="#5a2d1c" strokeWidth=".9" strokeLinecap="round" />
      {[52.5, 67.5].map(x => <g key={x}>
        <ellipse cx={x} cy="49.5" rx="4" ry="3.6" fill="#9cc25a" />
        <ellipse cx={x} cy="49.5" rx="1" ry="3.1" fill={INK} />
        <circle cx={x - 1.3} cy="48.2" r=".8" fill="#fff" />
        <path d={`M${x - 4.2} 48.6Q${x} 45.2 ${x + 4.2} 48.6`} fill="none" stroke="#5a2d1c" strokeWidth="1" />
      </g>)}
      <path d="M48 61L36 59M48 63.4L36 64.6M72 61L84 59M72 63.4L84 64.6" stroke="#f4ede2" strokeWidth=".6" opacity=".8" />
    </>,
  },
];

export const heroById = (id?: string | null) => HEROES.find(h => h.id === id) ?? HEROES[0];

const CAPES: Record<string, { fill: string; edge?: string; stars?: boolean }> = {
  'cape-red': { fill: '#8e2a2a' },
  'cape-night': { fill: '#1d2638', stars: true },
  'cape-royal': { fill: '#2c3d6e', edge: GOLD },
  'cape-gold': { fill: '#a87c34', edge: '#ead29a' },
  'cape-wind': { fill: '#4b7a92', edge: '#d9e6ee', stars: true },
};
const AURAS: Record<string, string> = { 'aura-forest': '#6fbf8a', 'aura-frost': '#8fc6e4', 'aura-flame': '#e0763a', 'aura-mirage': '#e3c27a' };
const FRAMES: Record<string, string> = { 'frame-silver': '#b9c2c9', 'frame-ruby': '#a3243a', 'frame-rainbow': 'url(#rainbow)', 'frame-dawn': '#d99a6c', 'frame-legend': 'url(#legend)' };

/** Питомцы (растут вместе с серией дней: stage 0–2). */
function Pet({ id, stage, x = 22, y = 90 }: { id: string; stage: number; x?: number; y?: number }) {
  const k = [0.8, 1, 1.18][stage];
  const sh = (d: string) => <path d={d} fill="#000" opacity=".22" />;
  const hi = (d: string) => <path d={d} fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" opacity=".45" />;
  const body = {
    'pet-slime': <>
      <path d="M-9 6C-9 -2 -5 -8 0 -8S9 -2 9 6Z" fill="#5fae86" opacity=".94" />
      {sh('M2 -7.6C6 -6 9 -1 9 6H2C4 2 4 -3 2 -7.6Z')}
      {hi('M-6 0C-6 -4 -4 -6 -2 -6.6')}
      <circle cx="-2.6" cy="-.4" r="1" fill={INK} /><circle cx="2.6" cy="-.4" r="1" fill={INK} />
      <path d="M-1.4 2.4Q0 3.2 1.4 2.4" stroke={INK} strokeWidth=".7" fill="none" />
    </>,
    'pet-owl': <>
      <ellipse cx="0" cy="1" rx="7.5" ry="9" fill="#7a5634" />
      <path d="M-6 -7L-4.5 -11.5L-2 -7.6ZM6 -7L4.5 -11.5L2 -7.6Z" fill="#7a5634" />
      <path d="M-5.6 -4C-5.6 -7.4 5.6 -7.4 5.6 -4C5.6 0 0 1.6 0 1.6S-5.6 0 -5.6 -4Z" fill="#cdb08a" />
      {sh('M2 -8C6 -6 7.5 -2 7.5 1C7.5 6 4 10 0 10C3 6 4 0 2 -8Z')}
      <circle cx="-2.6" cy="-3.6" r="2" fill="#e0a43a" /><circle cx="2.6" cy="-3.6" r="2" fill="#e0a43a" />
      <circle cx="-2.6" cy="-3.6" r="1" fill={INK} /><circle cx="2.6" cy="-3.6" r="1" fill={INK} />
      <path d="M-.8 -1.6L0 .6L.8 -1.6Z" fill="#3a2a1a" />
      <path d="M-3.4 4l1.2 1.4M0 4.6l1.2 1.4M3 4l1.2 1.4" stroke="#4e3520" strokeWidth=".7" />
      {hi('M-6 2C-6 -2 -5 -5 -3.6 -7')}
    </>,
    'pet-fox': <>
      <path d="M5 7C12 8 14.4 1 11.4 -5C10.4 0 8 2.6 5 3Z" fill="#c4682c" />
      <path d="M11.4 -5C12.8 -3 12.6 -.6 10.8 .6L9.4 -2Z" fill="#efe6d8" />
      <path d="M-6 9.5C-7 2 -4 -2 0 -2S6 2 5 9.5Z" fill="#c4682c" />
      <path d="M-3 9.5C-3 4 -1.4 1 .6 1S3 5 2 9.5Z" fill="#efe6d8" />
      <path d="M-6 -6C-6 -10 -2 -11 0 -9C2 -11 6 -10 6 -6C6 -3 3 -1 0 -1S-6 -3 -6 -6Z" fill="#c4682c" />
      <path d="M-5.6 -8L-5.2 -13.4L-2 -9.8ZM5.6 -8L5.2 -13.4L2 -9.8Z" fill="#c4682c" />
      <path d="M-4.8 -9L-4.7 -11.6L-3.2 -9.8ZM4.8 -9L4.7 -11.6L3.2 -9.8Z" fill="#3a2418" />
      <path d="M-4 -4.4C-2 -2.2 2 -2.2 4 -4.4C3.2 -1.6 1.6 -1 0 -1S-3.2 -1.6 -4 -4.4Z" fill="#efe6d8" />
      {sh('M1 -10.4C4 -10.6 6 -9 6 -6C6 -3 3 -1 0 -1C2.6 -3 3 -6.6 1 -10.4ZM1 -2C4 -1.6 5.6 2 5 9.5H1.6C2.6 5 2.4 1 1 -2Z')}
      <circle cx="0" cy="-3.4" r=".8" fill={INK} />
      <path d="M-3.6 -6.4Q-2.6 -7.2 -1.6 -6.4M1.6 -6.4Q2.6 -7.2 3.6 -6.4" stroke={INK} strokeWidth=".9" fill="none" strokeLinecap="round" />
      {hi('M-5 6C-5.4 2 -4 -.6 -2 -1.4')}
    </>,
    'pet-dragon': <>
      <path d="M-3 -2C-10 -10 -15 -6 -14 2C-11 -1 -7 -1 -4 1Z" fill="#5a1f24" />
      <path d="M3 -2C10 -10 15 -6 14 2C11 -1 7 -1 4 1Z" fill="#4a191d" />
      <path d="M-12 -4L-7 0M-9 -7L-5 -1M12 -4L7 0M9 -7L5 -1" stroke="#2e0f12" strokeWidth=".6" />
      <path d="M4 7C10 9 12 5 10 2" fill="none" stroke="#7a2a2c" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="0" cy="3" rx="6" ry="6.6" fill="#7a2a2c" />
      <path d="M-3 3.6Q0 1.6 3 3.6M-3 6.2Q0 4.2 3 6.2" stroke="#c99a6a" strokeWidth=".8" fill="none" />
      <path d="M-4.6 -5C-4.6 -9 4.6 -9 4.6 -5C4.6 -2 2 -.6 0 -.6S-4.6 -2 -4.6 -5Z" fill="#7a2a2c" />
      <path d="M-3.4 -8L-5 -12L-1.6 -8.8ZM3.4 -8L5 -12L1.6 -8.8Z" fill="#d8ccb4" />
      {sh('M1.6 -8.6C3.6 -8 4.6 -6.6 4.6 -5C4.6 -2 2 -.6 0 -.6C1.6 -2.6 2.2 -5.6 1.6 -8.6ZM2 -2.6C4.6 -1 6 1 6 3C6 7 3 9.6 0 9.6C3 7 3.4 1.6 2 -2.6Z')}
      <path d="M-2.8 -5.2L-1.2 -5.6M1.2 -5.6L2.8 -5.2" stroke="#e8b04a" strokeWidth="1.1" strokeLinecap="round" />
      {hi('M-5 2C-5 -.6 -4 -2 -2.6 -2.6')}
    </>,
    'pet-wisp': <>
      <circle cx="0" cy="0" r="10" fill="#bfe8cf" opacity=".25" />
      <path d="M0 -11C6 -5 7 1 5.6 4.6A6 6 0 0 1 -5.6 4.6C-7 1 -5 -4 0 -11Z" fill="#8fd4a8" />
      <path d="M0 -11C6 -5 7 1 5.6 4.6A6 6 0 0 1 0 8C3 5 4 -2 0 -11Z" fill="#000" opacity=".12" />
      <path d="M0 -4C3 -1 3.4 2 2.6 3.6A3 3 0 0 1 -2.6 3.6C-3.4 2 -2.6 -1 0 -4Z" fill="#f4f1d0" />
      <circle cx="-1.6" cy="1.6" r=".8" fill={INK} /><circle cx="1.6" cy="1.6" r=".8" fill={INK} />
    </>,
    'pet-yeti': <>
      <path d="M-8 9C-9 0 -6 -5 0 -5S9 0 8 9Z" fill="#e9edf0" />
      <path d="M-8.4 -1C-8.6 -6 -5 -10.4 0 -10.4S8.6 -6 8.4 -1C8.2 3 4.6 5 0 5S-8.2 3 -8.4 -1Z" fill="#f2f4f6" />
      <path d="M-5 -2.6C-5 -6 5 -6 5 -2.6C5 .6 2.6 2.4 0 2.4S-5 .6 -5 -2.6Z" fill="#7ea6c2" />
      {sh('M2 -10C6 -9 8.6 -5.6 8.4 -1C8.2 3 4.6 5 0 5C4 2.6 4.6 -4 2 -10ZM2 -4.6C6 -3 8.6 2 8 9H3C4 4 4 -1 2 -4.6Z')}
      <circle cx="-2" cy="-3" r=".9" fill={INK} /><circle cx="2" cy="-3" r=".9" fill={INK} />
      <path d="M-1.6 -.2Q0 .8 1.6 -.2" stroke={INK} strokeWidth=".7" fill="none" />
      <path d="M-6 -7.6L-7.4 -10.6L-4.2 -9ZM6 -7.6L7.4 -10.6L4.2 -9Z" fill="#c9d2d8" />
      {hi('M-7.4 -1C-7.4 -5 -5 -8.6 -2 -9.6')}
    </>,
  }[id];
  if (!body) return null;
  return (
    <g transform={`translate(${x} ${y - 8 * k}) scale(${k})`}>
      <ellipse cx="0" cy={10} rx="9" ry="2" fill="#000" opacity=".3" />
      {body}
      {stage === 2 && <path d="M11-12l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill={GOLD} />}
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

const Gradients = () => <>
  <linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="#c8574a" /><stop offset=".33" stopColor="#d4ad62" />
    <stop offset=".66" stopColor="#58b4a2" /><stop offset="1" stopColor="#5a6fb8" />
  </linearGradient>
  <linearGradient id="legend" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3c27a" /><stop offset=".5" stopColor="#8e2a36" /><stop offset="1" stopColor="#e3c27a" /></linearGradient>
</>;

export function Avatar({ level, progress, hero, ring = true, equipped = {}, petStage = 0 }: AvatarProps) {
  const h = heroById(hero);
  const tier = Math.min(4, Math.floor((level - 1) / 3));
  const R = 52;
  const C = 2 * Math.PI * R;
  const cape = equipped.cape ? CAPES[equipped.cape] : undefined;
  const aura = equipped.aura ? AURAS[equipped.aura] : undefined;
  const frame = equipped.frame ? FRAMES[equipped.frame] : undefined;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <Gradients />
        <clipPath id="pclip"><circle cx="60" cy="60" r="48" /></clipPath>
        {aura && <radialGradient id={`aura-${equipped.aura}`}><stop offset=".35" stopColor={aura} stopOpacity=".5" /><stop offset="1" stopColor={aura} stopOpacity="0" /></radialGradient>}
      </defs>
      <circle cx="60" cy="60" r={R} fill={h.bg} stroke={frame ?? (ring ? '#3a3f48' : 'none')} strokeWidth="8" />
      {ring && (
        <circle cx="60" cy="60" r={R} fill="none" stroke={GOLD} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))}
          transform="rotate(-90 60 60)" style={{ transition: 'stroke-dashoffset .6s' }} opacity={frame ? 0.9 : 1} />
      )}
      <g clipPath="url(#pclip)">
        <circle cx="42" cy="36" r="46" fill="#fff" opacity=".05" />
        {tier >= 4 && <circle cx="60" cy="46" r="30" fill={GOLD} opacity=".14" />}
        {aura && <>
          <circle cx="60" cy="54" r="48" fill={`url(#aura-${equipped.aura})`} />
          <circle cx="26" cy="38" r="1.4" fill={aura} /><circle cx="94" cy="32" r="1.1" fill={aura} /><circle cx="96" cy="70" r="1.5" fill={aura} />
        </>}
        <g transform="translate(60 64) scale(1.16) translate(-60 -64)">
        {cape && <>
          <path d="M2 122C3 96 19 80 45 77H75C101 80 117 96 118 122Z" fill={cape.fill} />
          <path d="M60 77H75C101 80 117 96 118 122H60Z" fill="#000" opacity=".25" />
          {cape.edge && <path d="M3 116C8 96 22 84 45 80M117 116C112 96 98 84 75 80" fill="none" stroke={cape.edge} strokeWidth="1.6" />}
          {cape.stars && <><circle cx="14" cy="104" r=".9" fill="#fff" /><circle cx="104" cy="98" r=".8" fill="#fff" /><circle cx="108" cy="110" r="1" fill={GOLD} /></>}
        </>}
        {h.back}
        {h.art}
        {tier >= 1 && <path d="M41 86.6Q60 100 79 86.6" fill="none" stroke={GOLD} strokeWidth="1.5" opacity=".9" />}
        {tier >= 2 && <path d="M11 113C13 98 25 89 41 86M109 113C107 98 95 89 79 86" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" />}
        {tier >= 3 && <g transform="translate(76 104)">
          <circle r="4.4" fill={GOLD} /><circle r="2.6" fill="#8e2a36" /><circle cx="-.8" cy="-.8" r=".8" fill="#fff" opacity=".7" />
        </g>}
        </g>
        {equipped.pet && <Pet id={equipped.pet} stage={petStage} x={32} y={104} />}
      </g>
    </svg>
  );
}

/** Маленькая иконка предмета для магазина. */
export function ItemIcon({ id }: { id: string }) {
  const slot = id.split('-')[0];
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <defs><Gradients /></defs>
      <circle cx="22" cy="22" r="20" fill="#1c2026" stroke={slot === 'frame' ? FRAMES[id] : 'none'} strokeWidth="4" />
      {slot === 'pet' && <g transform="translate(22 22) scale(1.35) translate(-22 -22)"><Pet id={id} stage={1} x={22} y={30} /></g>}
      {slot === 'cape' && <>
        <path d="M14 10h16l6 26H8z" fill={CAPES[id].fill} stroke={CAPES[id].edge ?? 'none'} strokeWidth="1.6" />
        <path d="M22 10h8l6 26H22z" fill="#000" opacity=".25" />
      </>}
      {slot === 'aura' && <><circle cx="22" cy="22" r="13" fill={AURAS[id]} opacity=".35" /><circle cx="22" cy="22" r="7" fill={AURAS[id]} /></>}
      {slot === 'frame' && <circle cx="22" cy="22" r="9" fill="#2a2f37" />}
    </svg>
  );
}

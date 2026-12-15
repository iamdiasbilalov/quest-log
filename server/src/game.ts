/**
 * Игровые правила и справочники. Чистые функции без доступа к БД:
 * этот файл используют и сервер, и автономная версия в браузере.
 */

export const DIFFICULTIES = [
  { id: 0, name: 'Лёгкий', xp: 10, gold: 5 },
  { id: 1, name: 'Средний', xp: 25, gold: 12 },
  { id: 2, name: 'Сложный', xp: 50, gold: 25 },
  { id: 3, name: 'Эпик', xp: 100, gold: 50 },
] as const;

export const STATS = ['body', 'mind', 'spirit', 'skill'] as const;
export type Stat = (typeof STATS)[number];
export const STAT_NAMES: Record<Stat, string> = { body: 'Тело', mind: 'Разум', spirit: 'Дух', skill: 'Дело' };

export const RANKS = [
  'Новичок', 'Ученик', 'Искатель', 'Странник', 'Рыцарь',
  'Ветеран', 'Мастер', 'Герой', 'Легенда', 'Мифический',
] as const;

// ---------- герои ----------

/** Любимая характеристика героя: за такие квесты он получает больше опыта. */
export const HERO_STATS = {
  knight: 'body', mage: 'mind', archer: 'skill', ninja: 'skill', viking: 'body',
  druid: 'spirit', samurai: 'spirit', pirate: 'skill', robot: 'mind', cat: 'spirit',
} as const satisfies Record<string, Stat>;
export type HeroId = keyof typeof HERO_STATS;
export const HERO_IDS = Object.keys(HERO_STATS) as [HeroId, ...HeroId[]];
export const HERO_PERK = 0.2;

// ---------- бонусы ----------

export const DAILY_BONUS = { xp: 30, gold: 15, title: 'Бонус дня: все квесты на сегодня' } as const;
export const FREEZE = { cost: 60, max: 2 } as const;
export const ALL_DAYS = 0b1111111;

// ---------- навыки (1 очко за каждый уровень после первого) ----------

export const SKILLS = [
  { id: 'greed', level: 2, title: 'Щедрость', description: '+20% монет за квесты' },
  { id: 'rhythm', level: 3, title: 'Идеальный ритм', description: 'Бонус дня ×1.5' },
  { id: 'lucky', level: 4, title: 'Охотник за сундуками', description: 'Сундук дня ×2' },
  { id: 'challenger', level: 5, title: 'Мастер испытаний', description: 'Награды испытаний +50%' },
  { id: 'frost', level: 6, title: 'Ледяное сердце', description: 'Заморозка серии вдвое дешевле' },
  { id: 'slayer', level: 8, title: 'Убийца боссов', description: 'Урон по боссу +25%' },
  { id: 'epic', level: 10, title: 'Эпический размах', description: '+25% опыта за сложные и эпик' },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];

// ---------- снаряжение (внешний вид героя) ----------

export const SLOTS = ['pet', 'cape', 'aura', 'frame'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Record<Slot, string> = { pet: 'Питомцы', cape: 'Плащи', aura: 'Сияние', frame: 'Рамки' };

export const ITEMS = [
  { id: 'pet-slime', slot: 'pet', title: 'Слизень', cost: 80 },
  { id: 'pet-owl', slot: 'pet', title: 'Сова', cost: 150 },
  { id: 'pet-fox', slot: 'pet', title: 'Лисёнок', cost: 220 },
  { id: 'pet-dragon', slot: 'pet', title: 'Дракончик', cost: 450 },
  { id: 'cape-red', slot: 'cape', title: 'Алый плащ', cost: 60 },
  { id: 'cape-night', slot: 'cape', title: 'Ночной плащ', cost: 120 },
  { id: 'cape-royal', slot: 'cape', title: 'Королевский плащ', cost: 200 },
  { id: 'cape-gold', slot: 'cape', title: 'Золотой плащ', cost: 350 },
  { id: 'aura-forest', slot: 'aura', title: 'Лесное сияние', cost: 150 },
  { id: 'aura-frost', slot: 'aura', title: 'Ледяное сияние', cost: 180 },
  { id: 'aura-flame', slot: 'aura', title: 'Огненное сияние', cost: 250 },
  { id: 'frame-silver', slot: 'frame', title: 'Серебряная рамка', cost: 50 },
  { id: 'frame-ruby', slot: 'frame', title: 'Рубиновая рамка', cost: 100 },
  { id: 'frame-rainbow', slot: 'frame', title: 'Радужная рамка', cost: 300 },
  // Награды сюжета: не продаются, выдаются за прохождение главы.
  { id: 'frame-dawn', slot: 'frame', title: 'Рамка рассвета', cost: 0, story: 1 },
  { id: 'pet-wisp', slot: 'pet', title: 'Лесной огонёк', cost: 0, story: 2 },
  { id: 'cape-wind', slot: 'cape', title: 'Плащ ветров', cost: 0, story: 3 },
  { id: 'aura-mirage', slot: 'aura', title: 'Сияние миражей', cost: 0, story: 4 },
  { id: 'pet-yeti', slot: 'pet', title: 'Йети-малыш', cost: 0, story: 5 },
  { id: 'frame-legend', slot: 'frame', title: 'Рамка легенды', cost: 0, story: 6 },
] as const satisfies readonly { id: string; slot: Slot; title: string; cost: number; story?: number }[];
export type ItemId = (typeof ITEMS)[number]['id'];

/** Питомец растёт вместе с серией дней. */
// ---------- сюжет ----------

export type ObjectiveType = 'total' | 'stat' | 'hard' | 'days' | 'perfect' | 'goal' | 'streak';
export interface Objective { type: ObjectiveType; target: number; stat?: Stat; title: string }
export interface Chapter {
  n: number; place: string; level: number; color: string; scene: string;
  intro: string; outro: string;
  objectives: Objective[];
  boss: { id: string; name: string; hp: number; taunt: string };
  reward: { xp: number; gold: number; item?: ItemId };
  /** Герой, который присоединяется к отряду после этой главы. */
  unlock?: HeroId;
}

/**
 * Сюжетная арка «Последний оруженосец». Глава открывается, когда герой достиг её уровня
 * и прошёл предыдущую. Задания и урон по боссу считаются с момента открытия главы.
 */
export const CHAPTERS: Chapter[] = [
  {
    n: 1, place: 'Деревня Рассвета', level: 1, color: '#ffb27a', scene: 'village', unlock: 'cat',
    intro: 'Десять лет назад над королевством Ясность поднялся Туман, и с тех пор здесь ничего не заканчивается. Дома стоят недостроенными, письма — недописанными, и все говорят «потом». Ты последний оруженосец Ордена Рассвета. Орден пропал вместе с магистром Алариком, и в деревне тебя встречают как призрака.',
    outro: 'Гоблин бросает мешок и удирает в лес. В мешке — вещи, брошенные на полпути, а на самом дне печать Ордена и обгоревшая страница дневника магистра: «Я попросил у Тумана отсрочку. Всего одну». С забора за тобой следит кот в ошейнике с гербом Ордена. Это кот Аларика, и, похоже, он ждал именно тебя.',
    objectives: [
      { type: 'total', target: 5, title: 'Выполни 5 квестов' },
      { type: 'stat', stat: 'body', target: 2, title: 'Выполни 2 квеста «Тело»' },
      { type: 'days', target: 2, title: 'Будь активен 2 разных дня' },
    ],
    boss: { id: 'goblin', name: 'Гоблин-Старьёвщик', hp: 150, taunt: 'Бросил — значит, моё. Бросай ещё!' },
    reward: { xp: 100, gold: 60, item: 'frame-dawn' },
  },
  {
    n: 2, place: 'Шепчущий лес', level: 3, color: '#4caf7a', scene: 'forest', unlock: 'druid',
    intro: 'Лес полон голосов. Это недоговорённые слова — извинения, признания, обещания, которые так и не прозвучали. Паучиха-Ткачиха плетёт из них паутину, и путники бродят в ней годами.',
    outro: 'Паутина рвётся, и голоса наконец договаривают. Огонёк, сотканный из чьего-то несказанного слова, садится тебе на плечо. Из чащи выходит Друидка: она помнит, как десять лет назад Аларик шёл этой тропой с больной девочкой на руках. В дупле — вторая страница дневника: «Лекари сказали: до весны. Значит, весна не наступит».',
    objectives: [
      { type: 'total', target: 8, title: 'Выполни 8 квестов' },
      { type: 'stat', stat: 'mind', target: 3, title: 'Выполни 3 квеста «Разум»' },
      { type: 'hard', target: 2, title: 'Выполни 2 сложных или эпических квеста' },
    ],
    boss: { id: 'spider', name: 'Паучиха-Ткачиха', hp: 300, taunt: 'Не говори. Вдруг ошибёшься.' },
    reward: { xp: 150, gold: 80, item: 'pet-wisp' },
  },
  {
    n: 3, place: 'Горный перевал', level: 5, color: '#8aa0b8', scene: 'mountains', unlock: 'viking',
    intro: 'Перевал уставлен каменными статуями. Каждая когда-то была путником, который присел отдохнуть «на минутку» и так и не встал. Тропу сторожит самый первый из них — Каменный Страж. Он не пускает никого дальше: раз он не дошёл, пусть и другие не доходят.',
    outro: 'Страж рассыпается щебнем. Соседняя статуя трескается, и из камня с руганью выбирается Викинг: он просидел здесь шесть лет. Горный ветер набрасывает тебе на плечи свой плащ. В нише скалы — третья страница: «Туман назвал цену. Всё, что не закончено, принадлежит ему».',
    objectives: [
      { type: 'streak', target: 3, title: 'Держи серию 3 дня подряд' },
      { type: 'total', target: 10, title: 'Выполни 10 квестов' },
      { type: 'hard', target: 3, title: 'Выполни 3 сложных или эпических квеста' },
    ],
    boss: { id: 'troll', name: 'Каменный Страж', hp: 500, taunt: 'Присядь. На минутку. Как все.' },
    reward: { xp: 200, gold: 100, item: 'cape-wind' },
  },
  {
    n: 4, place: 'Пустыня миражей', level: 8, color: '#e8b04a', scene: 'desert', unlock: 'mage',
    intro: 'В песках правит Джинн Отсрочек — тот самый, что исполнил желание магистра. Он и сейчас охотно исполняет желания. Только каждое «потом» превращает в мираж и оставляет себе.',
    outro: 'Рассеиваясь, Джинн смеётся: «Аларик пожелал, чтобы ничто не кончалось. Я дал ему ровно это». Последний мираж оказывается живым человеком. Это Маг, придворный чародей, который когда-то записал слова договора и десять лет расплачивался за это в плену. Он говорит, что дочь магистра, Элия, спит в Ледяной крепости, застыв в одном мгновении.',
    objectives: [
      { type: 'perfect', target: 2, title: 'Проведи 2 идеальных дня' },
      { type: 'stat', stat: 'spirit', target: 4, title: 'Выполни 4 квеста «Дух»' },
      { type: 'days', target: 4, title: 'Будь активен 4 разных дня' },
    ],
    boss: { id: 'djinn', name: 'Джинн Отсрочек', hp: 800, taunt: 'Загадай ещё одно «потом». Мне не жалко.' },
    reward: { xp: 250, gold: 130, item: 'aura-mirage' },
  },
  {
    n: 5, place: 'Ледяная крепость', level: 12, color: '#8fd3ff', scene: 'ice', unlock: 'samurai',
    intro: 'Крепость выстроена вокруг одной секунды — той, в которой Элии стало хуже. Королева Стужи бережёт эту секунду, и пока она длится, на севере не движется само время. Здесь нет ни боли, ни надежды. Только холод.',
    outro: 'Королева трескается, по стенам бежит капель. Элия всё ещё спит, но лёд вокруг неё стал тоньше. Десять лет у её постели стоял вмёрзший в лёд Самурай, её телохранитель. Оттаяв, он первым делом спрашивает, жива ли она. Из сугроба выглядывает детёныш йети и решает, что теперь он твой.',
    objectives: [
      { type: 'streak', target: 5, title: 'Держи серию 5 дней подряд' },
      { type: 'goal', target: 1, title: 'Достигни одной большой цели' },
      { type: 'hard', target: 5, title: 'Выполни 5 сложных или эпических квестов' },
    ],
    boss: { id: 'queen', name: 'Королева Стужи', hp: 1200, taunt: 'Зачем что-то менять? Здесь никому не больно.' },
    reward: { xp: 300, gold: 160, item: 'pet-yeti' },
  },
  {
    n: 6, place: 'Замок Тумана', level: 16, color: '#8b7bf0', scene: 'castle',
    intro: 'В тронном зале ждёт Повелитель Тумана, и теперь ты знаешь, кто он. Это магистр Аларик, ставший всеми несделанными делами королевства. Он знает каждую твою отговорку, потому что первым придумал их все. «Если всё закончится, — тихо говорит он, — закончится и она».',
    outro: 'Туман редеет, и в нём проступает уставший старик. Аларик не проиграл — он сам решил закончить. По всему королевству разом доделываются дела, звонят колокола, и приходит весна, которая ждала десять лет. В Ледяной крепости Элия открывает глаза. У неё не вечность, а несколько настоящих месяцев, и этого достаточно. Аларик вкладывает тебе в ладонь печать: «Доведи до конца то, что я бросил». Теперь ты магистр Ордена Рассвета.',
    objectives: [
      { type: 'total', target: 20, title: 'Выполни 20 квестов' },
      { type: 'perfect', target: 3, title: 'Проведи 3 идеальных дня' },
      { type: 'days', target: 6, title: 'Будь активен 6 разных дней' },
    ],
    boss: { id: 'lord', name: 'Повелитель Тумана', hp: 2000, taunt: 'Не заканчивай. Пока ничего не кончено, ничего не потеряно.' },
    reward: { xp: 500, gold: 250, item: 'frame-legend' },
  },
];

const c = (n: number, place: string, intro: string, outro: string, objectives: Objective[], boss: Chapter['boss'], extra: Partial<Chapter> = {}): Omit<Chapter, 'color' | 'scene'> => ({
  n, place, level: 1, intro, outro, objectives, boss,
  reward: [{ xp: 80, gold: 40 }, { xp: 120, gold: 60 }, { xp: 200, gold: 100 }][n - 1], ...extra,
});
const o = (type: ObjectiveType, target: number, title: string, stat?: Stat): Objective => ({ type, target, title, stat });
const arc = (title: string, color: string, scene: string, chapters: Omit<Chapter, 'color' | 'scene'>[]) =>
  ({ title, chapters: chapters.map(ch => ({ ...ch, color, scene })) });

/**
 * Сюжеты героев. У Рыцаря — главная арка; каждый открытый герой приносит свою историю,
 * и она идёт вперёд, только пока играешь за этого героя. Все истории — части одной:
 * договора магистра Аларика с Туманом.
 */
export const ARCS: Record<HeroId, { title: string; chapters: Chapter[] }> = {
  knight: { title: 'Последний оруженосец', chapters: CHAPTERS },
  cat: arc('Девять жизней', '#f2a65a', 'roofs', [
    c(1, 'Крыши Рассвета', 'Кот Аларика прожил восемь жизней, дожидаясь хозяина у пустого дома. Девятую терять нельзя. А по крышам за ним охотится Туманный Пёс, который загоняет бродяг обратно в «потом».',
      'Пёс отступает, и на черепице остаются мокрые следы. Они ведут на Ночной рынок — туда, где торгуют чужим временем.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'fog', name: 'Туманный Пёс', hp: 200, taunt: 'Домой. На место. Жди дальше.' }),
    c(2, 'Ночной рынок', 'Здесь скупают часы. Люди продают свой вечер за обещание «потом отдохнёшь», и Скупщик честно платит туманом. За его прилавком висит ошейник, который Кот потерял в третьей жизни.',
      'Скупщик сбегает, бросив кассу, и часы возвращаются к хозяевам. Кот забирает ошейник. На изнанке нацарапано рукой Аларика: «Лунная башня. Не жди меня».',
      [o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день'), o('stat', 3, 'Выполни 3 квеста «Дух»', 'spirit')],
      { id: 'scroll', name: 'Скупщик Часов', hp: 350, taunt: 'Продай мне вечер. Верну завтрашним.' }),
    c(3, 'Лунная башня', 'В башне Кота ждёт его собственная тень — восемь жизней ожидания. Она шепчет, что девятая пройдёт так же.',
      'Тень отступает. Кот понимает: хозяин просил не ждать его, а жить. Девятую жизнь он проживёт для себя. На спуске его ловит за шкирку старый знакомый — бесшумный Ниндзя. Когда-то он вынес Кота с горящего рынка, а теперь хочет вернуть всё, что украл.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'doubt', name: 'Тень Восьми Жизней', hp: 550, taunt: 'Подожди ещё. Ты же умеешь ждать.' }, { unlock: 'ninja' }),
  ]),
  druid: arc('Корни и ростки', '#4caf7a', 'forest', [
    c(1, 'Увядшая роща', 'В роще Друидки каждое дерево посажено в честь данного слова. Когда слово нарушают, дерево сохнет. Десять лет роща сохнет целиком.',
      'Сухостой рушится, и в трухе находятся живые семена. Значит, не все обещания нарушены навсегда.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'fog', name: 'Сухостой', hp: 200, taunt: 'Слово дано. Слово забыто.' }),
    c(2, 'Поляна светлячков', 'Светлячки здесь — начатые дела. Каждый раз, когда дело бросают, один гаснет. Пустоцвет питается их светом и цветёт, не принося плодов.',
      'Пустоцвет вянет, и поляна снова мерцает. Светлячки выстраиваются в тропу — к самому сердцу леса.',
      [o('perfect', 1, 'Проведи идеальный день'), o('total', 6, 'Выполни 6 квестов'), o('stat', 3, 'Выполни 3 квеста «Дух»', 'spirit')],
      { id: 'spider', name: 'Паук-Пустоцвет', hp: 350, taunt: 'Начни новое. Старое подождёт.' }),
    c(3, 'Древо-сердце', 'Древо-сердце посадил магистр Аларик в день, когда родилась его дочь. Десять лет оно стоит без листьев, а в корнях завелась гниль.',
      'Гнилой Пень рассыпается, и на голой ветке Древа набухает почка. Друидка плачет и смеётся одновременно. Из-за ствола выходит Лучница, которая три года выслеживала эту гниль, и молча встаёт рядом.',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('total', 8, 'Выполни 8 квестов'), o('days', 4, 'Будь активен 4 разных дня')],
      { id: 'troll', name: 'Гнилой Пень', hp: 550, taunt: 'Корни сгнили. Поздно.' }, { unlock: 'archer' }),
  ]),
  viking: arc('Сага о северном ветре', '#5fa8d3', 'mountains', [
    c(1, 'Пристань фьорда', 'Клан Викинга ушёл в море искать край мира, а он остался на берегу: «Догоню потом». Потом он присел отдохнуть на перевале и окаменел. Ладья гниёт у причала, а ветер Отговорок не выпускает её в море.',
      'Ветер стихает. Ладья цела, только парус изорван. Викинг сам берётся за иглу.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Тело»', 'body'), o('hard', 1, 'Выполни сложный или эпический квест')],
      { id: 'chaos', name: 'Шторм Отговорок', hp: 200, taunt: 'Не сегодня. Погода не та. Ты не готов.' }),
    c(2, 'Ледяные скалы', 'Выход из фьорда завален льдом. На завале сидит Великан и твердит, что ломать такую толщу бессмысленно.',
      'Великан падает. Лёд, казавшийся вечным, поддавался по куску в день.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('days', 3, 'Будь активен 3 разных дня')],
      { id: 'troll', name: 'Ледяной Великан', hp: 350, taunt: 'Слишком много. Не успеешь.' }),
    c(3, 'Открытое море', 'На горизонте мачты клана. Между ними и ладьёй всплывает Кракен — тот, что утаскивает на дно всех, кто плывёт слишком медленно.',
      'Кракен уходит в глубину, и клан встречает Викинга песней. Среди обломков вы вылавливаете капитаншу — Пиратку. Она десять лет плыла к одному острову и так и не доплыла.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('stat', 4, 'Выполни 4 квеста «Тело»', 'body'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'chaos', name: 'Кракен Прокрастинации', hp: 550, taunt: 'Завтра, завтра, завтра…' }, { unlock: 'pirate' }),
  ]),
  mage: arc('Слова договора', '#6b5bd6', 'tower', [
    c(1, 'Пыльная библиотека', 'Это Маг записал договор Аларика с Туманом. С тех пор его книга пуста: Туман забрал заклинания в уплату. Вернуть их можно только делом.',
      'Червь пойман, и на первой странице проступает заклинание Порядка. Впервые за десять лет Маг зажигает свечу без огнива.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Разум»', 'mind'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Книжный Червь', hp: 200, taunt: 'Слова дёшевы. Я съем ещё.' }),
    c(2, 'Зал зеркал', 'Зеркала показывают, кем стал бы Маг, если бы тогда отказался писать договор. Одно отражение выходит из рамы и обвиняет его.',
      'Двойник разбивается. Маг признаёт: прошлое не переписать, его можно только доделать. На второй странице — заклинание Сосредоточения.',
      [o('stat', 3, 'Выполни 3 квеста «Разум»', 'mind'), o('perfect', 1, 'Проведи идеальный день'), o('total', 6, 'Выполни 6 квестов')],
      { id: 'doubt', name: 'Зеркальный Двойник', hp: 350, taunt: 'Это ты во всём виноват.' }),
    c(3, 'Вершина башни', 'На вершине стоят главные часы королевства. По договору их остановили десять лет назад, и с тех пор там хозяйничает сломанный Часовщик.',
      'Стрелки вздрагивают и идут дальше. Книга снова полна. Под часами, звеня шестерёнками, просыпается Робот — Маг собрал его считать время, и десять лет ему было нечего считать.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'clock', name: 'Сломанный Часовщик', hp: 550, taunt: 'Время ещё есть… ещё есть…' }, { unlock: 'robot' }),
  ]),
  samurai: arc('Путь меча', '#e0435a', 'bamboo', [
    c(1, 'Бамбуковая роща', 'Самурай поклялся охранять Элию и десять лет простоял во льду у её постели. Теперь он оттаял, а клятва всё ещё не исполнена. С чего начинается путь, он не помнит.',
      'Дух Безделья рассеивается. Самурай выводит на свитке первый знак: «Начало».',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'sloth', name: 'Дух Безделья', hp: 200, taunt: 'Ты ждал десять лет. Подожди ещё.' }),
    c(2, 'Додзё под дождём', 'Каждый день — тысяча взмахов мечом. Не ради силы, а чтобы руки помнили, даже когда сердце сомневается.',
      'Буря стихает, капли падают медленно. Второй знак: «Постоянство».',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'chaos', name: 'Буря Суеты', hp: 350, taunt: 'Делай всё сразу! И ничего толком!' }),
    c(3, 'Храм на горе', 'В храме Самурая ждёт его вчерашний день — тот, в котором он не уберёг Элию от холода.',
      'Тень склоняет голову. Самурай понимает: клятва — это не ошибка, которую нужно исправить, а каждый следующий день. Третий знак: «Путь».',
      [o('hard', 3, 'Выполни 3 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов'), o('days', 4, 'Будь активен 4 разных дня')],
      { id: 'doubt', name: 'Тень Вчерашнего Дня', hp: 550, taunt: 'Однажды ты уже опоздал.' }),
  ]),
  ninja: arc('Тихий клинок', '#3a3f58', 'roofs', [
    c(1, 'Тени переулков', 'Когда-то Ниндзя воровал для Скупщика часов. Он знает, где спрятано украденное время, и хочет вернуть его хозяевам — тихо, без громких обещаний.',
      'Глашатай охрип и умолк. В тишине слышно, как дела делаются сами.',
      [o('total', 5, 'Выполни 5 квестов'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Шумный Глашатай', hp: 200, taunt: 'Расскажи всем, что сделаешь! Делать не обязательно.' }),
    c(2, 'Дворец сёгуна', 'В кладовой дворца, в песочных часах, хранятся тысячи украденных вечеров. Пробраться туда нужно, не потратив ни минуты зря.',
      'Часы разбиты, и ветер уносит песок по домам — каждому его вечер.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('stat', 3, 'Выполни 3 квеста «Дело»', 'skill')],
      { id: 'clock', name: 'Страж Песочных Часов', hp: 350, taunt: 'Время утекает. Твоё тоже.' }),
    c(3, 'Последняя миссия', 'Мастер Тумана когда-то учил Ниндзя воровать. Теперь он ждёт ученика в тенях и знает все его приёмы.',
      'Мастер рассеивается. Ниндзя кладёт краденый клинок на алтарь: «Последнее, что я вернул, — это себя».',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('total', 8, 'Выполни 8 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'fog', name: 'Мастер Тумана', hp: 550, taunt: 'Ты всё ещё мой ученик.' }),
  ]),
  archer: arc('Меткий выстрел', '#7cbf4a', 'forest', [
    c(1, 'Охотничья тропа', 'Лучница охотится на гниль, что ползёт по лесу. Её первое правило: одна цель за раз.',
      'Стая разлетается. Тропа чиста, и на ней видны чужие следы — три года назад здесь прошёл её младший брат.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'chaos', name: 'Стая Мелочей', hp: 200, taunt: 'Нас много! Займись всеми сразу!' }),
    c(2, 'Турнир стрелков', 'Брат ушёл на этот турнир и пропал в Тумане. Победитель получает право задать старосте один вопрос.',
      'Хвастун мажет в решающем выстреле. Лучница побеждает и спрашивает о брате. Ответ короткий: Горный перевал. Он стоит там среди каменных статуй.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'scroll', name: 'Соперник-Хвастун', hp: 350, taunt: 'Я бы попал с закрытыми глазами. Наверное.' }),
    c(3, 'Золотое яблоко', 'Говорят, яблоко с вершины старого дуба оживляет окаменевших. Сорвать его можно только одной стрелой — против ветра.',
      'Стрела срезает яблоко. На перевале брат делает первый за три года вдох. Лучница улыбается: «Главное — не сила, а куда ты целишься».',
      [o('goal', 1, 'Достигни одной большой цели'), o('days', 4, 'Будь активен 4 разных дня'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'fog', name: 'Встречный Ветер', hp: 550, taunt: 'Не долетит. Никогда не долетает.' }),
  ]),
  pirate: arc('Последняя запись', '#2a7fb0', 'sea', [
    c(1, 'Палуба «Удачи»', 'Отец Пиратки ушёл к Острову сокровищ и не вернулся, а его судовой журнал обрывается на полуслове. Она идёт по его маршруту, но команда устала и хочет домой.',
      'Команда снова на вёслах. В трюме нашлась первая треть отцовской карты.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'chaos', name: 'Бунт на корабле', hp: 200, taunt: 'Капитан, разворачивай. Потом доплывём.' }),
    c(2, 'Бухта сирен', 'Сирены поют голосом её отца: «Остановись, дочка, отдохни». Кто заслушается, остаётся здесь навсегда.',
      'Пиратка заливает уши воском и проводит корабль мимо. Вторая часть карты лежала в раковине на дне.',
      [o('stat', 3, 'Выполни 3 квеста «Дело»', 'skill'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'djinn', name: 'Сирена Соблазна', hp: 350, taunt: 'Останься. Тут тепло. Тут никуда не надо.' }),
    c(3, 'Остров сокровищ', 'Сундук сторожит Капитан Потом. Он уверен, что сокровище никуда не денется.',
      'В сундуке нет золота — только последняя страница отцовского журнала: «Доплыл. Пусть она допишет остальное». Пиратка берёт перо и дописывает.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'goblin', name: 'Капитан Потом', hp: 550, taunt: 'Сокровище подождёт. Откопаешь потом.' }),
  ]),
  robot: arc('Перезагрузка', '#4fb3e8', 'lab', [
    c(1, 'Старая мастерская', 'Маг собрал Робота, чтобы тот считал время. Десять лет время стояло, и теперь Робот загружается с ошибкой: «Цель не найдена».',
      'Вирус удалён. Индикатор мигает зелёным: «Запуск выполнен».',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Разум»', 'mind'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Вирус Лени', hp: 200, taunt: 'Ошибка 404: желание не найдено.' }),
    c(2, 'Сборочный цех', 'Робот собирает себя заново: шаг за шагом, без пропусков. Каждый пропущенный шаг отбрасывает его к началу.',
      'Таймер перезапущен. Загрузка: 100%.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'clock', name: 'Зависший Таймер', hp: 350, taunt: 'Загрузка… 99%… 99%… 99%…' }),
    c(3, 'Главный процессор', 'Последняя строка его кода гласит: «Ждать команды». Её нужно переписать.',
      'Глюк исправлен. Робот впервые сам ставит себе задачу и выполняет её. «Время идёт, — пищит он. — Мне нравится».',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('stat', 3, 'Выполни 3 квеста «Разум»', 'mind'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'troll', name: 'Глюк Системы', hp: 550, taunt: 'Всё работает и так. Не трогай.' }),
  ]),
};

/** Достижения, которые имеют смысл только с сюжетом. */
export const STORY_ACHIEVEMENTS: string[] = ['story1', 'chapters10', 'saga'];

/** Без сюжета герои открываются по уровню. */
export const HERO_LEVELS: Record<HeroId, number> = {
  knight: 1, cat: 2, druid: 3, ninja: 4, viking: 5, archer: 6, pirate: 7, mage: 8, robot: 10, samurai: 12,
};

/** Кто и в какой главе открывает героя. */
export function unlockSource(hero: HeroId): { by: HeroId; chapter: number; place: string } | null {
  for (const [by, a] of Object.entries(ARCS) as [HeroId, (typeof ARCS)[HeroId]][]) {
    const ch = a.chapters.find(x => x.unlock === hero);
    if (ch) return { by, chapter: ch.n, place: ch.place };
  }
  return null;
}

export function petStage(streak: number): 0 | 1 | 2 {
  return streak >= 7 ? 2 : streak >= 3 ? 1 : 0;
}

// ---------- босс недели ----------

export const BOSSES = [
  { id: 'sloth', name: 'Лень', taunt: 'Может, завтра?' },
  { id: 'chaos', name: 'Хаос', taunt: 'Всё и сразу — значит ничего.' },
  { id: 'doubt', name: 'Сомнение', taunt: 'А вдруг не получится?' },
  { id: 'scroll', name: 'Бесконечная лента', taunt: 'Ещё одно видео…' },
  { id: 'fog', name: 'Туман', taunt: 'Куда ты вообще идёшь?' },
  { id: 'clock', name: 'Пожиратель времени', taunt: 'У тебя нет времени.' },
] as const;
export const BOSS_REWARD = { xp: 200, gold: 100 } as const;
export const bossHp = (levelAtWeekStart: number) => 300 + 40 * levelAtWeekStart;

// ---------- испытания недели ----------

export type ChallengeType = 'total' | 'stat' | 'hard' | 'perfect' | 'days';
export interface ChallengeDef { key: string; type: ChallengeType; title: string; target: number; stat?: Stat; xp: number; gold: number }

const CHALLENGE_POOL: Omit<ChallengeDef, 'key' | 'title'>[] = [
  { type: 'total', target: 15, xp: 150, gold: 50 },
  { type: 'stat', target: 5, xp: 120, gold: 40 },
  { type: 'hard', target: 3, xp: 150, gold: 50 },
  { type: 'perfect', target: 3, xp: 150, gold: 60 },
  { type: 'days', target: 5, xp: 120, gold: 40 },
];

/** Три испытания на неделю, одинаковые для всех: выбираются по дате начала недели. */
export function weeklyChallenges(weekStart: string): ChallengeDef[] {
  const rnd = seeded(hashStr(weekStart));
  const pool = [...CHALLENGE_POOL];
  const out: ChallengeDef[] = [];
  while (out.length < 3) {
    const c = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const stat = STATS[Math.floor(rnd() * STATS.length)];
    const title = {
      total: `Выполни ${c.target} квестов`,
      stat: `Выполни ${c.target} квестов на «${STAT_NAMES[stat]}»`,
      hard: `Выполни ${c.target} сложных или эпических квеста`,
      perfect: `Получи бонус дня ${c.target} раза`,
      days: `Будь активен ${c.target} дней из 7`,
    }[c.type];
    out.push({ ...c, key: c.type, title, ...(c.type === 'stat' ? { stat } : {}) });
  }
  return out;
}

// ---------- сундук дня ----------

export interface ChestLoot { xp: number; gold: number; label: string }
export function rollChest(rnd: () => number, double: boolean): ChestLoot {
  const k = double ? 2 : 1;
  const r = rnd();
  if (r < 0.1) return { xp: 0, gold: 60 * k, label: 'Джекпот!' };
  if (r < 0.4) { const xp = (15 + Math.floor(rnd() * 26)) * k; return { xp, gold: 0, label: `+${xp} XP` }; }
  const gold = (10 + Math.floor(rnd() * 16)) * k;
  return { xp: 0, gold, label: `+${gold} монет` };
}

// ---------- уровни ----------

/** Сколько опыта нужно, чтобы пройти уровень `level`. */
export function xpForLevel(level: number): number {
  return Math.round(80 * Math.pow(level, 1.35) + 20);
}

export interface LevelInfo { level: number; into: number; need: number }

export function levelFromXp(totalXp: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, totalXp);
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level++;
  }
  return { level, into: rest, need: xpForLevel(level) };
}

export function rankFor(level: number): string {
  return RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))];
}

/** Очки характеристики за квест: чем сложнее, тем больше. */
export function statPoints(difficulty: number): number {
  return difficulty + 1;
}

// ---------- даты ----------

/** Проверка IANA-таймзоны, например "Asia/Almaty". */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Локальная дата пользователя в формате YYYY-MM-DD. */
export function localDay(tz: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(at);
}

/** Локальное время пользователя в формате HH:MM. */
export function localTime(tz: string, at: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** День недели: 0 — понедельник … 6 — воскресенье. */
export function weekday(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export const weekStart = (day: string) => addDays(day, -weekday(day));
export const isScheduled = (days: number, day: string) => ((days >> weekday(day)) & 1) === 1;

/**
 * Серия дней подряд с хотя бы одним выполненным квестом.
 * Текущая серия не обрывается, пока не закончился сегодняшний день.
 */
export function streaks(days: Iterable<string>, today: string): { current: number; best: number } {
  const set = new Set(days);
  const sorted = [...set].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { current, best };
}

/** Серия привычки: сколько запланированных дней подряд она выполнена (пропуск незапланированных дней не рвёт серию). */
export function habitStreak(doneDays: Set<string>, days: number, today: string): number {
  if (!days) return 0;
  let cursor = doneDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (let i = 0; i < 800; i++, cursor = addDays(cursor, -1)) {
    if (!isScheduled(days, cursor)) continue;
    if (!doneDays.has(cursor)) break;
    n++;
  }
  return n;
}

// ---------- случайность ----------

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function seeded(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- достижения ----------

export interface AchievementInput {
  total: number;
  bestStreak: number;
  level: number;
  hasEpic: boolean;
  maxPerDay: number;
  purchases: number;
  bonusDays: number;
  bosses: number;
  goals: number;
  challenges: number;
  chapters: number;
  mainDone: boolean;
  heroes: number;
}

export const ACHIEVEMENTS: { id: string; icon: string; title: string; description: string; test: (s: AchievementInput) => boolean }[] = [
  { id: 'first', icon: '1', title: 'Первый шаг', description: 'Выполнить 1 квест', test: s => s.total >= 1 },
  { id: 'q10', icon: '10', title: 'Разогрев', description: '10 квестов', test: s => s.total >= 10 },
  { id: 'q50', icon: '50', title: 'Упорство', description: '50 квестов', test: s => s.total >= 50 },
  { id: 'q200', icon: '200', title: 'Неостановимый', description: '200 квестов', test: s => s.total >= 200 },
  { id: 's3', icon: '3д', title: 'Огонёк', description: 'Серия 3 дня', test: s => s.bestStreak >= 3 },
  { id: 's7', icon: '7д', title: 'Неделя силы', description: 'Серия 7 дней', test: s => s.bestStreak >= 7 },
  { id: 's30', icon: '30д', title: 'Привычка', description: 'Серия 30 дней', test: s => s.bestStreak >= 30 },
  { id: 'l5', icon: 'L5', title: 'Рыцарь', description: 'Уровень 5', test: s => s.level >= 5 },
  { id: 'l10', icon: 'L10', title: 'Легенда', description: 'Уровень 10', test: s => s.level >= 10 },
  { id: 'epic', icon: '★', title: 'Эпик', description: 'Эпический квест', test: s => s.hasEpic },
  { id: 'day5', icon: '5+', title: 'Продуктивный день', description: '5 квестов за день', test: s => s.maxPerDay >= 5 },
  { id: 'reward', icon: '🎁', title: 'Заслужил', description: 'Купить награду', test: s => s.purchases >= 1 },
  { id: 'bonus', icon: 'B', title: 'Идеальный день', description: 'Все квесты дня', test: s => s.bonusDays >= 1 },
  { id: 'bonus7', icon: 'B7', title: 'Дисциплина', description: '7 идеальных дней', test: s => s.bonusDays >= 7 },
  { id: 'goal', icon: '⚑', title: 'Цель достигнута', description: 'Завершить большую цель', test: s => s.goals >= 1 },
  { id: 'boss', icon: '⚔', title: 'Победитель', description: 'Одолеть босса недели', test: s => s.bosses >= 1 },
  { id: 'boss4', icon: '⚔4', title: 'Охотник на боссов', description: 'Одолеть 4 боссов', test: s => s.bosses >= 4 },
  { id: 'chal', icon: '✓', title: 'Испытатель', description: 'Пройти 3 испытания', test: s => s.challenges >= 3 },
  { id: 'story1', icon: 'I', title: 'Начало пути', description: 'Пройти первую главу', test: s => s.chapters >= 1 },
  { id: 'chapters10', icon: 'X', title: 'Летописец', description: 'Пройти 10 глав', test: s => s.chapters >= 10 },
  { id: 'saga', icon: '♛', title: 'Легенда королевства', description: 'Пройти главный сюжет', test: s => s.mainDone },
  { id: 'party', icon: '10', title: 'Полный отряд', description: 'Открыть всех героев', test: s => s.heroes >= HERO_IDS.length },
];

export function achievements(s: AchievementInput) {
  return ACHIEVEMENTS.map(({ test, ...a }) => ({ ...a, unlocked: test(s) }));
}

// ---------- друзья ----------

/** Код друга: 6 символов без похожих букв и цифр (нет O/0, I/1). */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX_FRIENDS = 50;
/** Подбодрить друга можно раз в сутки. */
export const CHEER_EVERY = 20 * 60 * 60 * 1000;

export function randomCode(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return s;
}
/** Постоянный код из идентификатора (для версии без сервера): FNV-1a. */
export function codeFromId(id: string): string {
  let h = 0x811c9dc5;
  let s = '';
  for (let round = 0; s.length < 6; round++) {
    for (const ch of id + ':' + round) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    for (let x = h, i = 0; i < 3 && s.length < 6; i++, x = Math.floor(x / 32)) s += CODE_ALPHABET[x % 32];
  }
  return s;
}
/** Код, введённый человеком: регистр, пробелы и дефисы не важны. */
export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[\s\-#]/g, '');
/** Квестов за последние 7 дней по счётчикам «день → количество». */
export function weekCount(days: Record<string, number>, today: string): number {
  const from = addDays(today, -6);
  return Object.entries(days).reduce((a, [d, n]) => a + (d >= from && d <= today ? n : 0), 0);
}

// ---------- фокус: пока ты не трогаешь телефон, растёт кристалл ----------

export const FOCUS_MINUTES = [15, 25, 30, 45, 60, 90, 120] as const;
export type CrystalId = 'shard' | 'crystal' | 'druse' | 'heart';
export const CRYSTALS: Record<CrystalId, { name: string; from: number }> = {
  shard: { name: 'Осколок', from: 15 },
  crystal: { name: 'Кристалл', from: 30 },
  druse: { name: 'Друза', from: 60 },
  heart: { name: 'Сердце горы', from: 90 },
};
export function crystalFor(minutes: number): CrystalId {
  return minutes >= 90 ? 'heart' : minutes >= 60 ? 'druse' : minutes >= 30 ? 'crystal' : 'shard';
}
/** Минута фокуса — 1 XP, монета за каждые 2 минуты; за час и больше — ещё четверть сверху. */
export function focusReward(minutes: number) {
  const k = minutes >= 60 ? 1.25 : 1;
  return { xp: Math.round(minutes * k), gold: Math.round((minutes / 2) * k) };
}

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
 * Сюжетная арка «Туман над королевством». Глава открывается, когда герой достиг её уровня
 * и прошёл предыдущую. Задания и урон по боссу считаются с момента открытия главы.
 */
export const CHAPTERS: Chapter[] = [
  {
    n: 1, place: 'Деревня Рассвета', level: 1, color: '#ffb27a', scene: 'village', unlock: 'cat',
    intro: 'Над королевством Ясности сгустился Туман. Дороги заросли, мастерские стоят, а люди всё откладывают на завтра. Старейшина деревни протягивает тебе потёртую карту: «Туман боится тех, кто доводит дела до конца. Начни с малого».',
    outro: 'Гоблин удирает в лес, роняя мешок украденных «завтра». Жители впервые за долгое время открывают ставни. Старейшина кивает: «Дальше — Шепчущий лес». А с забора за всем этим наблюдал Кот-странник. Он решил, что с тобой не скучно, и пошёл следом.',
    objectives: [
      { type: 'total', target: 5, title: 'Выполни 5 квестов' },
      { type: 'stat', stat: 'body', target: 2, title: 'Выполни 2 квеста «Тело»' },
      { type: 'days', target: 2, title: 'Будь активен 2 разных дня' },
    ],
    boss: { id: 'goblin', name: 'Гоблин-Завтрашник', hp: 150, taunt: 'Сделаешь завтра. Или послезавтра!' },
    reward: { xp: 100, gold: 60, item: 'frame-dawn' },
  },
  {
    n: 2, place: 'Шепчущий лес', level: 3, color: '#4caf7a', scene: 'forest', unlock: 'druid',
    intro: 'Деревья шепчут: «А вдруг не получится?» Чем глубже в чащу, тем громче голоса. Говорят, их плетёт Паучиха Сомнений, затягивая тропы паутиной.',
    outro: 'Паутина рвётся, и шёпот стихает. Из-под корней выплывает маленький огонёк и садится тебе на плечо — похоже, он решил идти с тобой. Следом из чащи выходит Друидка: она много лет охраняла этот лес и теперь хочет помочь королевству.',
    objectives: [
      { type: 'total', target: 8, title: 'Выполни 8 квестов' },
      { type: 'stat', stat: 'mind', target: 3, title: 'Выполни 3 квеста «Разум»' },
      { type: 'hard', target: 2, title: 'Выполни 2 сложных или эпических квеста' },
    ],
    boss: { id: 'spider', name: 'Паучиха Сомнений', hp: 300, taunt: 'Ты уверен, что справишься?' },
    reward: { xp: 150, gold: 80, item: 'pet-wisp' },
  },
  {
    n: 3, place: 'Горный перевал', level: 5, color: '#8aa0b8', scene: 'mountains', unlock: 'viking',
    intro: 'Перевал завален камнями. Посреди тропы дремлет Каменный Тролль. Он не злой — ему просто лень двигаться, и пройти он никому не даёт.',
    outro: 'Тролль ворчит, но сдвигается с места. С вершины виден весь край, а горный ветер дарит тебе свой плащ. За камнями тролля всё это время сидел запертый Викинг — теперь он твой должник.',
    objectives: [
      { type: 'streak', target: 3, title: 'Держи серию 3 дня подряд' },
      { type: 'total', target: 10, title: 'Выполни 10 квестов' },
      { type: 'hard', target: 3, title: 'Выполни 3 сложных или эпических квеста' },
    ],
    boss: { id: 'troll', name: 'Каменный Тролль', hp: 500, taunt: 'Зачем идти, если можно лежать?' },
    reward: { xp: 200, gold: 100, item: 'cape-wind' },
  },
  {
    n: 4, place: 'Пустыня миражей', level: 8, color: '#e8b04a', scene: 'desert', unlock: 'mage',
    intro: 'За горами — пески. Каждый шаг сбивают миражи: сверкающие оазисы уведомлений, бесконечные ленты, «ещё одно видео». Ими правит Джинн Отвлечений.',
    outro: 'Джинн растворяется, и миражи гаснут один за другим. Сквозь жар ты видишь настоящий путь, а сияние пустыни остаётся с тобой. Последний мираж оказался настоящим: это Маг, которого джинн держал в плену.',
    objectives: [
      { type: 'perfect', target: 2, title: 'Проведи 2 идеальных дня' },
      { type: 'stat', stat: 'spirit', target: 4, title: 'Выполни 4 квеста «Дух»' },
      { type: 'days', target: 4, title: 'Будь активен 4 разных дня' },
    ],
    boss: { id: 'djinn', name: 'Джинн Отвлечений', hp: 800, taunt: 'Посмотри сюда! Нет, сюда!' },
    reward: { xp: 250, gold: 130, item: 'aura-mirage' },
  },
  {
    n: 5, place: 'Ледяная крепость', level: 12, color: '#8fd3ff', scene: 'ice', unlock: 'samurai',
    intro: 'На севере всё застыло. В Ледяной крепости правит Королева Апатии: под её взглядом пропадает желание что-либо делать.',
    outro: 'Лёд трескается, и крепость наполняется звоном капели. Из сугроба выбирается пушистый детёныш йети и больше не отходит от тебя ни на шаг. Во льду тронного зала оттаивает воин в старинных доспехах — Самурай.',
    objectives: [
      { type: 'streak', target: 5, title: 'Держи серию 5 дней подряд' },
      { type: 'goal', target: 1, title: 'Достигни одной большой цели' },
      { type: 'hard', target: 5, title: 'Выполни 5 сложных или эпических квестов' },
    ],
    boss: { id: 'queen', name: 'Королева Апатии', hp: 1200, taunt: 'Какая разница? Всё равно ничего не изменится.' },
    reward: { xp: 300, gold: 160, item: 'pet-yeti' },
  },
  {
    n: 6, place: 'Замок Тумана', level: 16, color: '#8b7bf0', scene: 'castle',
    intro: 'Вот он — замок, откуда ползёт Туман. В тронном зале ждёт Повелитель Тумана. Он знает все твои отговорки и попробует каждую.',
    outro: 'Повелитель рассыпается клочьями тумана, и над королевством встаёт солнце. Ты не просто дошёл до конца — ты стал тем, кто доводит дела до конца. Это и есть легенда.',
    objectives: [
      { type: 'total', target: 20, title: 'Выполни 20 квестов' },
      { type: 'perfect', target: 3, title: 'Проведи 3 идеальных дня' },
      { type: 'days', target: 6, title: 'Будь активен 6 разных дней' },
    ],
    boss: { id: 'lord', name: 'Повелитель Тумана', hp: 2000, taunt: 'Отложи. Отдохни. Брось. Ты ведь уже столько сделал.' },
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
 * и она идёт вперёд, только пока играешь за этого героя.
 */
export const ARCS: Record<HeroId, { title: string; chapters: Chapter[] }> = {
  knight: { title: 'Туман над королевством', chapters: CHAPTERS },
  cat: arc('Девять жизней', '#f2a65a', 'roofs', [
    c(1, 'Крыши Рассвета', 'Кот заявляет, что гуляет сам по себе. Но в его девяти жизнях не хватает одной — её утащил Туман, и одному её не вернуть.',
      'Пёс растворился в тумане, а на черепице остались следы. Кот принюхивается: они ведут на ночной рынок.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'fog', name: 'Туманный Пёс', hp: 200, taunt: 'Гав! Лежать! Сидеть! Ничего не делать!' }),
    c(2, 'Ночной рынок', 'Торговцы продают «лёгкие пути» и «волшебные таблетки от лени». Кот морщит нос: настоящая жизнь так не продаётся.',
      'Лавка закрыта, обманщик сбежал. Под прилавком Кот находит карту к Лунной башне.',
      [o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день'), o('stat', 3, 'Выполни 3 квеста «Дух»', 'spirit')],
      { id: 'scroll', name: 'Торговец Лёгких Путей', hp: 350, taunt: 'Зачем стараться? Купи готовое!' }),
    c(3, 'Лунная башня', 'На вершине башни хранится девятая жизнь Кота. Её сторожит Тень, которая мурлычет: «Сначала отдохни».',
      'Кот возвращает свою жизнь и впервые громко мурлычет. На прощание он знакомит тебя со старым другом — бесшумным Ниндзя.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'doubt', name: 'Тень Сонливости', hp: 550, taunt: 'Мур-р… ещё пять минуточек…' }, { unlock: 'ninja' }),
  ]),
  druid: arc('Корни и ростки', '#4caf7a', 'forest', [
    c(1, 'Увядшая роща', 'Друидка показывает рощу, которая вянет на глазах. «Деревья живут привычками, — говорит она. — Когда их бросают, они сохнут».',
      'Сухостой рассыпается трухой, и сквозь траву пробиваются первые ростки.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'fog', name: 'Сухостой', hp: 200, taunt: 'Здесь ничего не вырастет.' }),
    c(2, 'Поляна светлячков', 'Светлячки гаснут каждый раз, когда кто-то бросает начатое на полпути. На поляне почти темно.',
      'Пустоцвет повержен, и поляна снова мерцает тысячами огоньков.',
      [o('perfect', 1, 'Проведи идеальный день'), o('total', 6, 'Выполни 6 квестов'), o('stat', 3, 'Выполни 3 квеста «Дух»', 'spirit')],
      { id: 'spider', name: 'Паук-Пустоцвет', hp: 350, taunt: 'Начни заново. И ещё раз заново.' }),
    c(3, 'Древо-сердце', 'В сердце леса спит древнее дерево. Разбудить его может только постоянство — день за днём.',
      'Древо открывает глаза, и лес оживает. Под его ветвями вас ждёт Лучница: она давно выслеживала Гнилой Пень и хочет идти с вами.',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('total', 8, 'Выполни 8 квестов'), o('days', 4, 'Будь активен 4 разных дня')],
      { id: 'troll', name: 'Гнилой Пень', hp: 550, taunt: 'Я сто лет тут стою — и ничего.' }, { unlock: 'archer' }),
  ]),
  viking: arc('Сага о северном ветре', '#5fa8d3', 'mountains', [
    c(1, 'Пристань фьорда', 'Викинг потерял свою ладью: её унёс ветер Отговорок. «Без ладьи викинг — просто бородатый человек», — вздыхает он.',
      'Ветер стих, и ладья нашлась у прибрежных скал — целая, только мокрая.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Тело»', 'body'), o('hard', 1, 'Выполни сложный или эпический квест')],
      { id: 'chaos', name: 'Шторм Отговорок', hp: 200, taunt: 'Сегодня погода не та!' }),
    c(2, 'Ледяные скалы', 'Чтобы спустить ладью на воду, нужно расчистить путь — камень за камнем, день за днём.',
      'Великан падает, подняв облако снега. Путь к морю открыт.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('days', 3, 'Будь активен 3 разных дня')],
      { id: 'troll', name: 'Ледяной Великан', hp: 350, taunt: 'Слишком тяжело. Брось.' }),
    c(3, 'Открытое море', 'Ладья выходит в море. Из глубины поднимается Кракен Прокрастинации и обвивает борт щупальцами.',
      'Кракен уходит на дно. Среди обломков вы вытаскиваете из воды весёлую капитаншу — Пиратку. Она тут же предлагает поискать сокровища.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('stat', 4, 'Выполни 4 квеста «Тело»', 'body'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'chaos', name: 'Кракен Прокрастинации', hp: 550, taunt: 'Завтра, завтра, завтра…' }, { unlock: 'pirate' }),
  ]),
  mage: arc('Книга забытых заклинаний', '#6b5bd6', 'tower', [
    c(1, 'Пыльная библиотека', 'Маг открывает свою книгу — а страницы пусты. Туман стёр все заклинания, и вернуть их можно только делом.',
      'Червь пойман, и на первой странице проступает заклинание Порядка.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Разум»', 'mind'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Книжный Червь', hp: 200, taunt: 'Я съел твою мотивацию!' }),
    c(2, 'Зал зеркал', 'Зеркала показывают, каким магом он мог бы стать, если бы не откладывал. Одно отражение выходит из рамы.',
      'Двойник разбивается на тысячу осколков. Вторая страница вернулась: заклинание Сосредоточения.',
      [o('stat', 3, 'Выполни 3 квеста «Разум»', 'mind'), o('perfect', 1, 'Проведи идеальный день'), o('total', 6, 'Выполни 6 квестов')],
      { id: 'doubt', name: 'Зеркальный Двойник', hp: 350, taunt: 'У меня всё получилось бы лучше.' }),
    c(3, 'Вершина башни', 'Последнюю страницу держит Часовщик, который ломает любые расписания.',
      'Книга снова полна. Из тайника у подножия башни, звеня шестерёнками, выходит старый помощник Мага — Робот.',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'clock', name: 'Сломанный Часовщик', hp: 550, taunt: 'Время ещё есть… ещё есть…' }, { unlock: 'robot' }),
  ]),
  samurai: arc('Путь меча', '#e0435a', 'bamboo', [
    c(1, 'Бамбуковая роща', 'Самурай очнулся после долгого сна во льду и не помнит своего пути. У него остались лишь кисть и пустой свиток.',
      'Дух Безделья рассеивается. На свитке появляется первый знак: «Начало».',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дух»', 'spirit'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'sloth', name: 'Дух Безделья', hp: 200, taunt: 'Путь подождёт.' }),
    c(2, 'Додзё под дождём', 'Каждый день — тысяча взмахов мечом. Не ради силы, а ради привычки.',
      'Буря стихает, капли падают медленно. Второй знак на свитке: «Постоянство».',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'chaos', name: 'Буря Суеты', hp: 350, taunt: 'Делай всё сразу!' }),
    c(3, 'Храм на горе', 'В храме ждёт последний урок: победить самого сильного врага — себя вчерашнего.',
      'Тень склоняет голову и исчезает. Третий знак: «Путь». Самурай вспомнил, кто он, и впервые улыбается.',
      [o('hard', 3, 'Выполни 3 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов'), o('days', 4, 'Будь активен 4 разных дня')],
      { id: 'doubt', name: 'Тень Вчерашнего Дня', hp: 550, taunt: 'Ты не изменишься.' }),
  ]),
  ninja: arc('Тихий клинок', '#3a3f58', 'roofs', [
    c(1, 'Тени переулков', 'Ниндзя учит: большие дела делаются тихо. Никаких громких обещаний — только маленькие шаги.',
      'Глашатай охрип и замолчал. В тишине слышно, как работа делается сама собой.',
      [o('total', 5, 'Выполни 5 квестов'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Шумный Глашатай', hp: 200, taunt: 'Расскажи всем, а сделаешь потом!' }),
    c(2, 'Дворец сёгуна', 'Во дворце прячут украденное время. Нужно пробраться внутрь, не потратив ни минуты зря.',
      'Песочные часы разбиты, и украденные часы возвращаются к владельцам.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('stat', 3, 'Выполни 3 квеста «Дело»', 'skill')],
      { id: 'clock', name: 'Страж Песочных Часов', hp: 350, taunt: 'Время утекает сквозь пальцы!' }),
    c(3, 'Последняя миссия', 'Мастер Тумана скрывается в тенях. В этой схватке победит тот, кто терпеливее.',
      'Мастер Тумана рассеивается. Ниндзя убирает клинок: «Тишина — это когда дела сделаны».',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('total', 8, 'Выполни 8 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'fog', name: 'Мастер Тумана', hp: 550, taunt: 'Ты меня даже не видишь.' }),
  ]),
  archer: arc('Меткий выстрел', '#7cbf4a', 'forest', [
    c(1, 'Охотничья тропа', 'Лучница учит главному: целься в одну мишень, а не во все сразу.',
      'Стая мелочей разлетается в стороны. Тропа впереди чиста.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'chaos', name: 'Стая Мелочей', hp: 200, taunt: 'Нас много! Займись всеми сразу!' }),
    c(2, 'Турнир стрелков', 'На турнире побеждает не самый сильный, а самый собранный.',
      'Хвастун промахивается в решающем выстреле. Кубок турнира — у Лучницы.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'scroll', name: 'Соперник-Хвастун', hp: 350, taunt: 'Я бы попал с закрытыми глазами. Наверное.' }),
    c(3, 'Золотое яблоко', 'Последний выстрел — в золотое яблоко на вершине старого дуба. Мешает только встречный ветер.',
      'Стрела пронзает яблоко. Лучница смеётся: «Главное — не сила, а куда ты целишься».',
      [o('goal', 1, 'Достигни одной большой цели'), o('days', 4, 'Будь активен 4 разных дня'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'fog', name: 'Встречный Ветер', hp: 550, taunt: 'Ф-ф-фух! Не долетит!' }),
  ]),
  pirate: arc('Остров сокровищ', '#2a7fb0', 'sea', [
    c(1, 'Палуба «Удачи»', 'Пиратка ищет сокровище, но карту разорвали на три части, а команда взбунтовалась и хочет спать.',
      'Бунт подавлен, команда за вёслами. В трюме нашёлся первый кусок карты.',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Дело»', 'skill'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'chaos', name: 'Бунт на корабле', hp: 200, taunt: 'Капитан, давай лучше поспим!' }),
    c(2, 'Бухта сирен', 'Сирены поют о бесконечном отдыхе. Кто заслушается, тот никуда не доплывёт.',
      'Пиратка затыкает уши воском и проводит корабль мимо. Второй кусок карты — в раковине на дне бухты.',
      [o('stat', 3, 'Выполни 3 квеста «Дело»', 'skill'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'djinn', name: 'Сирена Соблазна', hp: 350, taunt: 'Останься… отдохни ещё чуть-чуть…' }),
    c(3, 'Остров сокровищ', 'Сундук стережёт Капитан Потом. Он уверен, что сокровище никуда не денется.',
      'В сундуке — не золото, а старый журнал со всеми сделанными делами. Пиратка хохочет: «Вот это богатство!»',
      [o('streak', 3, 'Держи серию 3 дня подряд'), o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'goblin', name: 'Капитан Потом', hp: 550, taunt: 'Сокровище подождёт. Откопаешь потом.' }),
  ]),
  robot: arc('Перезагрузка', '#4fb3e8', 'lab', [
    c(1, 'Старая мастерская', 'Робот загружается с ошибкой: «Мотивация не найдена». Придётся собрать её заново.',
      'Вирус удалён. Индикатор Робота мигает зелёным: «Запуск выполнен».',
      [o('total', 4, 'Выполни 4 квеста'), o('stat', 2, 'Выполни 2 квеста «Разум»', 'mind'), o('days', 2, 'Будь активен 2 разных дня')],
      { id: 'scroll', name: 'Вирус Лени', hp: 200, taunt: 'Ошибка 404: желание не найдено.' }),
    c(2, 'Сборочный цех', 'Робот собирает себя по алгоритму: шаг за шагом, без пропусков.',
      'Таймер перезапущен. Загрузка: 100%.',
      [o('hard', 2, 'Выполни 2 сложных или эпических квеста'), o('total', 6, 'Выполни 6 квестов'), o('perfect', 1, 'Проведи идеальный день')],
      { id: 'clock', name: 'Зависший Таймер', hp: 350, taunt: 'Загрузка… 99%… 99%… 99%…' }),
    c(3, 'Главный процессор', 'Осталось переписать главный код — тот, что отвечает за привычки.',
      'Глюк исправлен. Робот впервые сам ставит себе задачу и выполняет её. «Это и есть свобода», — пищит он.',
      [o('streak', 4, 'Держи серию 4 дня подряд'), o('stat', 3, 'Выполни 3 квеста «Разум»', 'mind'), o('total', 8, 'Выполни 8 квестов')],
      { id: 'troll', name: 'Глюк Системы', hp: 550, taunt: 'Всё работает и так. Не трогай.' }),
  ]),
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

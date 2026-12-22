// Чистая логика каталога: разбор номера, категории, фильтры, цены, демо-данные.
// Без DOM — проверяется в node (см. ../../tests/core.test.mjs).

export const LETTERS = 'АВЕКМНОРСТУХ';
const LATIN_TO_CYR = { A: 'А', B: 'В', E: 'Е', K: 'К', M: 'М', H: 'Н', O: 'О', P: 'Р', C: 'С', T: 'Т', Y: 'У', X: 'Х' };

// Спорные определения вынесены сюда: заказчик их ещё не подтвердил.
export const RULES = {
  firstTenMax: 10,            // «первая десятка» = 001–010
  mirrorIncludesSame: false,  // 777 не считается зеркальным (оно в «одинаковых цифрах»)
  sameLetters: 'all3',        // 'all3' — все три буквы равны; 'last2' — две последние
};

export const REGIONS = {
  msk: { name: 'Москва', codes: ['77', '97', '99', '177', '197', '199', '777', '797', '799', '977', '997'] },
  mo: { name: 'Московская обл.', codes: ['50', '90', '150', '190', '250', '550', '750', '790'] },
};
const OTHER_REGIONS = {
  '78': 'Санкт-Петербург', '98': 'Санкт-Петербург', '178': 'Санкт-Петербург',
  '23': 'Краснодарский край', '93': 'Краснодарский край', '123': 'Краснодарский край',
  '16': 'Татарстан', '116': 'Татарстан',
  '61': 'Ростовская обл.', '161': 'Ростовская обл.',
  '66': 'Свердловская обл.', '96': 'Свердловская обл.', '196': 'Свердловская обл.',
};

export function regionGroup(code) {
  if (REGIONS.msk.codes.includes(code)) return 'msk';
  if (REGIONS.mo.codes.includes(code)) return 'mo';
  return 'other';
}
export function regionName(code) {
  const g = regionGroup(code);
  return g === 'other' ? (OTHER_REGIONS[code] || 'Регион ' + code) : REGIONS[g].name;
}

// Один символ ввода → допустимая буква номера или ''.
export function toPlateLetter(ch) {
  const u = String(ch || '').toUpperCase();
  if (LETTERS.includes(u)) return u;
  return LATIN_TO_CYR[u] || '';
}

// Ввод в поиске прощает больше, чем разбор объявлений: латиница по звучанию (N, R, S, U, V)
// и русская буква, набранная в английской раскладке (F — это клавиша «А», D — «В»…).
// Похожие по виду буквы уже разобраны в toPlateLetter и главнее: H — это Н, P — это Р, C — это С.
const BY_SOUND = { N: 'Н', R: 'Р', S: 'С', U: 'У', V: 'В' };
const BY_KEY = { F: 'А', D: 'В', J: 'О', '[': 'Х', '{': 'Х' };
export function readLetter(ch) {
  const u = String(ch || '').toUpperCase();
  if (u === '0') return { letter: 'О', guessed: false };
  if (u === 'Ё') return { letter: 'Е', guessed: false };
  const exact = toPlateLetter(u);
  return { letter: exact || BY_SOUND[u] || BY_KEY[u] || '', guessed: !exact };
}
// Цифра; буква «О» в цифровой клетке — это ноль.
export const readDigit = ch => (/^\d$/.test(ch) ? ch : /^[OoОо]$/.test(ch) ? '0' : '');

// «а 777 аа 77», «A777AA77» → { l1, d, l23, region } или null.
export function parsePlate(input) {
  const s = [...String(input || '').replace(/[\s\-_|]/g, '')].map(c => /\d/.test(c) ? c : toPlateLetter(c) || '?').join('');
  const m = /^([А-Я])(\d{3})([А-Я]{2})(\d{2,3})$/.exec(s);
  if (!m || !LETTERS.includes(m[1]) || ![...m[3]].every(c => LETTERS.includes(c))) return null;
  if (m[2] === '000') return null;
  return { l1: m[1], d: m[2], l23: m[3], region: m[4] };
}
export const plateKey = p => p.l1 + p.d + p.l23 + p.region;

export function categories(p) {
  const [a, b, c] = [...p.d].map(Number);
  const n = a * 100 + b * 10 + c;
  const same = a === b && b === c;
  const letters = p.l1 + p.l23;
  return {
    sameDigits: same,
    mirror: a === c && (RULES.mirrorIncludesSame || a !== b),
    ascending: b === a + 1 && c === b + 1, // «ровные» по ТЗ: 123, 456
    firstTen: n >= 1 && n <= RULES.firstTenMax,
    sameLetters: RULES.sameLetters === 'last2' ? letters[1] === letters[2] : letters[0] === letters[1] && letters[1] === letters[2],
  };
}
export const CATEGORY_LABELS = {
  sameDigits: 'Одинаковые цифры',
  firstTen: 'Первая десятка',
  ascending: 'Ровные',
  mirror: 'Зеркальные',
  sameLetters: 'Одинаковые буквы',
};
export const DIGIT_PATTERNS = ['sameDigits', 'firstTen', 'ascending', 'mirror'];

// Шаблон: 6 позиций (буква, 3 цифры, 2 буквы) + регион; '' = любой символ.
export function matchesTemplate(p, tpl) {
  const chars = [p.l1, ...p.d, ...p.l23];
  for (let i = 0; i < 6; i++) if (tpl.cells[i] && tpl.cells[i] !== chars[i]) return false;
  // Одна цифра — начало кода (пока человек печатает), две и больше — точный код: «77» не находит 777.
  if (tpl.region && (tpl.region.length < 2 ? !p.region.startsWith(tpl.region) : p.region !== tpl.region)) return false;
  return true;
}

// Фильтр: цифровые шаблоны между собой — ИЛИ, остальные критерии — И.
export function matchesFilter(item, f) {
  const p = item.plate;
  if (f.template && !matchesTemplate(p, f.template)) return false;
  const cat = item.cat;
  if (f.patterns?.length && !f.patterns.some(k => cat[k])) return false;
  if (f.sameLetters && !cat.sameLetters) return false;
  if (f.region && f.region !== 'all' && regionGroup(p.region) !== f.region) return false;
  if (f.min != null && item.price < f.min) return false;
  if (f.max != null && item.price > f.max) return false;
  return true;
}

export const SORTS = {
  priority: (a, b) => b.priority - a.priority || a.price - b.price,
  cheap: (a, b) => a.price - b.price,
  expensive: (a, b) => b.price - a.price,
};

// ----- Наценка -----
// Порядок применения: своя наценка номера → первое подходящее правило по типу → общая.
export const DEFAULT_SETTINGS = {
  markup: { type: 'pct', value: 15 },
  round: 1000,
  rules: [
    { key: 'firstTen', type: 'pct', value: null },
    { key: 'sameDigits', type: 'pct', value: null },
    { key: 'sameLetters', type: 'pct', value: null },
    { key: 'mirror', type: 'pct', value: null },
    { key: 'ascending', type: 'pct', value: null },
    { key: 'msk', type: 'pct', value: null },
    { key: 'mo', type: 'pct', value: null },
  ],
};
export const RULE_LABELS = { ...CATEGORY_LABELS, msk: 'Регион: Москва', mo: 'Регион: Московская обл.' };

function applyMarkup(src, m) {
  return m.type === 'fix' ? src + m.value : src * (1 + m.value / 100);
}
export function markupFor(item, settings) {
  if (item.markup && Number.isFinite(item.markup.value)) return { ...item.markup, from: 'item' };
  const g = regionGroup(item.plate.region);
  for (const r of settings.rules) {
    if (!Number.isFinite(r.value)) continue;
    if (item.cat[r.key] || r.key === g) return { type: r.type, value: r.value, from: r.key };
  }
  return { ...settings.markup, from: 'global' };
}
export function finalPrice(item, settings) {
  const m = markupFor(item, settings);
  const step = Math.max(1, settings.round | 0);
  // Округление до 6 знаков убирает шум двоичной дроби (190680 * 1.35 = 257418.00000000003), иначе ceil добавил бы лишний шаг.
  const raw = Math.round(applyMarkup(item.src, m) * 1e6) / 1e6;
  return Math.max(0, Math.ceil(raw / step) * step);
}

// ----- Демо-данные (детерминированные, к реальным объявлениям отношения не имеют) -----
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OTHER_CODES = Object.keys(OTHER_REGIONS);
function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

function makeDigits(r, kind) {
  const d = () => Math.floor(r() * 10);
  switch (kind) {
    case 'same': { const x = pick(r, [7, 7, 7, 1, 1, 5, 9, 2, 3, 4, 6, 8]); return `${x}${x}${x}`; }
    case 'ten': return String(1 + Math.floor(r() * RULES.firstTenMax)).padStart(3, '0');
    case 'mirror': { let a, b; do { a = d(); b = d(); } while (a === b || (a === 0 && b === 0)); return `${a}${b}${a}`; }
    case 'asc': { const a = Math.floor(r() * 8); return `${a}${a + 1}${a + 2}`; }
    case 'round': return `${1 + Math.floor(r() * 9)}00`;
    default: { let s; do { s = `${d()}${d()}${d()}`; } while (s === '000'); return s; }
  }
}

function demoSourcePrice(r, p, cat) {
  let base;
  if (cat.firstTen) base = 380000 + r() * 900000;
  else if (cat.sameDigits) base = 220000 + r() * 650000;
  else if (cat.mirror) base = 55000 + r() * 120000;
  else if (cat.ascending) base = 50000 + r() * 110000;
  else if (/^[1-9]00$/.test(p.d)) base = 65000 + r() * 140000; // 100…900 в демо дороже обычных
  else base = 14000 + r() * 30000;
  if (cat.sameLetters) base *= 1.8 + r();
  const g = regionGroup(p.region);
  base *= g === 'msk' ? 1 : g === 'mo' ? 0.6 : 0.4;
  return Math.max(8000, Math.round(base / 500) * 500);
}

export function makeDemoPlate(r, used) {
  const kinds = ['same', 'same', 'ten', 'mirror', 'mirror', 'asc', 'round', 'plain', 'plain', 'plain'];
  for (;;) {
    const kind = pick(r, kinds);
    const sameL = r() < 0.18;
    const l1 = pick(r, [...LETTERS]);
    const l23 = sameL ? l1 + l1 : pick(r, [...LETTERS]) + pick(r, [...LETTERS]);
    const gr = r();
    const region = gr < 0.55 ? pick(r, REGIONS.msk.codes) : gr < 0.8 ? pick(r, REGIONS.mo.codes) : pick(r, OTHER_CODES);
    const p = { l1, d: makeDigits(r, kind), l23, region };
    const key = plateKey(p);
    if (used.has(key)) continue;
    used.add(key);
    return p;
  }
}

export function buildItem(id, plate, src) {
  return { id, plate, key: plateKey(plate), cat: categories(plate), src, markup: null, priority: 0, top: false, visible: true, status: 'active' };
}

// Витринные синтетические номера: чтобы на показе находились популярные запросы («777 77», «001»).
const SHOWCASE = ['Х777ХХ77', 'М777ММ77', 'Е777КХ77', 'А777ВС77', 'О001ОО77', 'С121СС77', 'А123АА77', 'В555ВВ50', 'Т777ТТ777', 'К007КК99'];

export function generateDemo(count = 300, seed = 20261221) {
  const r = rng(seed);
  const used = new Set();
  const items = [];
  for (const s of SHOWCASE) {
    const p = parsePlate(s);
    used.add(plateKey(p));
    items.push(buildItem(items.length + 1, p, demoSourcePrice(r, p, categories(p))));
  }
  while (items.length < count) {
    const p = makeDemoPlate(r, used);
    items.push(buildItem(items.length + 1, p, demoSourcePrice(r, p, categories(p))));
  }
  // Стартовая витрина: 10 номеров в топе, у части ручной приоритет.
  const byValue = [...items].sort((a, b) => b.src - a.src);
  byValue.slice(0, 10).forEach((it, i) => { it.top = true; it.priority = 100 - i * 5; });
  byValue.slice(10, 30).forEach(it => { it.priority = 40; });
  return { items, nextId: count + 1, seed };
}

// Имитация одного прогона загрузки: цены меняются, часть продаётся, приходят новые,
// повторы по ключу номера не создают дублей.
export function simulateImport(state, runSeed) {
  const r = rng(runSeed);
  const byKey = new Map(state.items.map(it => [it.key, it]));
  const res = { updated: 0, sold: 0, added: 0, duplicates: 0 };
  for (const it of state.items) {
    if (it.status !== 'active') continue;
    const x = r();
    if (x < 0.03) { it.status = 'sold'; res.sold++; }
    else if (x < 0.10) { it.src = Math.max(8000, Math.round(it.src * (0.9 + r() * 0.25) / 500) * 500); res.updated++; }
  }
  const used = new Set(byKey.keys());
  const incoming = [];
  for (let i = 0; i < 8; i++) incoming.push(makeDemoPlate(r, used));
  // Источник иногда отдаёт уже известные номера повторно — их надо узнать и не дублировать.
  const known = state.items.filter(it => it.status === 'active');
  for (let i = 0; i < 3 && known.length; i++) incoming.push({ ...pick(r, known).plate });
  for (const p of incoming) {
    if (byKey.has(plateKey(p))) { res.duplicates++; continue; }
    const it = buildItem(state.nextId++, p, demoSourcePrice(r, p, categories(p)));
    state.items.push(it);
    byKey.set(it.key, it);
    res.added++;
  }
  return res;
}

export function formatRub(n) {
  return n.toLocaleString('ru-RU').replace(/\u00a0/g, '\u2009') + '\u00a0₽';
}

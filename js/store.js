// Общее состояние демо для витрины и админки. На WordPress его заменят база и REST.
import { generateDemo, DEFAULT_SETTINGS, finalPrice, categories } from './core.js';

export const KEY = 'plates-demo-v2';

function fresh() {
  const demo = generateDemo();
  return {
    v: 2,
    settings: structuredClone(DEFAULT_SETTINGS),
    items: demo.items,
    nextId: demo.nextId,
    imports: [{ at: Date.now() - 6 * 3600e3, added: demo.items.length, updated: 0, sold: 0, duplicates: 0, first: true }],
  };
}

function valid(s) {
  return s && s.v === 2 && Array.isArray(s.items) && s.items.length > 0 && s.settings?.markup && Array.isArray(s.settings.rules);
}

// Сохранённое раньше состояние под текущие правила: категории номеров пересчитываются,
// правила наценки для убранных типов (например, «Ровная сотня») отбрасываются. true — что-то поменялось.
export function migrate(s) {
  const keys = new Set(DEFAULT_SETTINGS.rules.map(r => r.key));
  const rules = s.settings.rules.filter(r => keys.has(r.key));
  let changed = rules.length !== s.settings.rules.length;
  s.settings.rules = rules;
  for (const it of s.items) {
    const cat = categories(it.plate);
    if (JSON.stringify(cat) !== JSON.stringify(it.cat)) { it.cat = cat; changed = true; }
  }
  return changed;
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (valid(s)) {
      if (migrate(s)) save(s);
      return s;
    }
  } catch { /* повреждённое или пустое хранилище — начинаем заново */ }
  const s = fresh();
  save(s);
  return s;
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* приватный режим: работаем в памяти */ }
}

export function reset() {
  const s = fresh();
  save(s);
  return s;
}

// Номера, которые видит покупатель, с посчитанной ценой.
export function storefrontItems(state) {
  return state.items
    .filter(it => it.status === 'active' && it.visible)
    .map(it => ({ ...it, price: finalPrice(it, state.settings) }));
}

export function onExternalChange(cb) {
  addEventListener('storage', e => { if (e.key === KEY) cb(load()); });
}

import { LETTERS, readLetter, readDigit, matchesFilter, SORTS, CATEGORY_LABELS, DIGIT_PATTERNS, regionName, formatRub } from './core.js';
import { ensurePlateDefs, plateSVG, logoPlateSVG, sceneMarksSVG, sceneMirrorSVG, platePerspective, SCENE, templateSlots, REGION_CX, PLATE } from './plate.js';
import { load, storefrontItems, onExternalChange } from './store.js';

const $ = (s, el = document) => el.querySelector(s);
const PAGE = 20;
const CHIP_KEYS = [...DIGIT_PATTERNS, 'sameLetters'];
// Сенсорный экран: вместо системной клавиатуры своя панель с допустимыми символами.
const TOUCH = matchMedia('(pointer: coarse)').matches;
const MOBILE = matchMedia('(max-width: 720px)');

let state = load();
let items = storefrontItems(state);
let shown = PAGE;
let current = [];

const f = { cells: ['', '', '', '', '', ''], region: '', patterns: [], sameLetters: false, group: 'all', budget: '', min: null, max: null, sort: 'priority' };

const plural = (n, [one, few, many]) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const nPlates = n => `${n} ${plural(n, ['номер', 'номера', 'номеров'])}`;
const plateText = p => `${p.l1} ${p.d} ${p.l23} ${p.region}`;

// ---------- Шаблон номера ----------
const tpl = $('#tpl');
const hint = $('#tpl-hint');
const HINT_DEFAULT = TOUCH ? 'Нажмите на клетку, чтобы выбрать символ.' : hint.textContent;
hint.textContent = HINT_DEFAULT;
const cells = [];
const SLOT_NAMES = ['Первая буква', 'Первая цифра', 'Вторая цифра', 'Третья цифра', 'Вторая буква', 'Третья буква', 'Регион'];

// Места клеток в миллиметрах номера; в точки экрана их переводит placeOnScene.
function layoutCells() {
  const slots = templateSlots(f.cells);
  const place = (inp, cx, w, cy, h, fs) => { inp.mm = { cx, cy, w, h }; inp.style.setProperty('--fs', fs.toFixed(2)); };
  slots.forEach((s, i) => {
    const cy = PLATE.baseline - (i >= 1 && i <= 3 ? PLATE.digitCap : PLATE.letterCap) / 2;
    place(cells[i], s.cx, s.w + 10, cy, 2 * Math.min(cy - 8, 104 - cy), s.size);
  });
  const rcy = PLATE.regionBaseline - PLATE.regionCap / 2;
  place(cells[6], REGION_CX, 122, rcy, PLATE.regionCap + 12, PLATE.regionCap / 0.731);
}

function buildTemplate() {
  for (let i = 0; i < 6; i++) {
    const digit = i >= 1 && i <= 3;
    const inp = document.createElement('input');
    Object.assign(inp, { type: 'text', autocomplete: 'off', spellcheck: false, placeholder: digit ? '0' : 'А' });
    inp.setAttribute('aria-label', SLOT_NAMES[i]);
    inp.setAttribute('autocorrect', 'off');
    inp.setAttribute('autocapitalize', 'characters');
    inp.setAttribute('inputmode', TOUCH ? 'none' : digit ? 'numeric' : 'text');
    inp.setAttribute('enterkeyhint', 'next');
    inp.dataset.kind = digit ? 'digit' : 'letter';
    tpl.append(inp);
    cells.push(inp);
  }
  const reg = document.createElement('input');
  Object.assign(reg, { type: 'text', autocomplete: 'off', placeholder: '77', maxLength: 3 });
  reg.setAttribute('aria-label', SLOT_NAMES[6]);
  reg.setAttribute('inputmode', TOUCH ? 'none' : 'numeric');
  reg.setAttribute('enterkeyhint', 'search');
  reg.dataset.kind = 'region';
  tpl.append(reg);
  cells.push(reg);
  cells.forEach((inp, i) => wireCell(inp, i));
  placeOnScene();
  new ResizeObserver(placeOnScene).observe(sceneImg);
}

// ---------- Живые символы на пластине со сцены ----------
const sceneBox = $('#scene');
const sceneImg = $('.scene-img');
const mirror = $('#tpl-mirror');

function placeOnScene() {
  const W = sceneImg.offsetWidth, H = sceneImg.offsetHeight, L = sceneImg.offsetLeft, T = sceneImg.offsetTop;
  if (!W) return;
  layoutCells();
  const px = quad => quad.map(([x, y]) => [L + x * W, T + y * H]);
  const face = px(SCENE.face), at = platePerspective(face);
  const xs = face.map(p => p[0]), ys = face.map(p => p[1]);
  const left = Math.min(...xs), top = Math.min(...ys), width = Math.max(...xs) - left, u = width / PLATE.w; // точек в миллиметре
  Object.assign(tpl.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${Math.max(...ys) - top}px` });
  tpl.style.setProperty('--mm', `${u}px`);
  for (const inp of cells) {
    const { cx, cy, w, h } = inp.mm, { X, Y, m } = at(cx, cy);
    Object.assign(inp.style, {
      width: `${w * u}px`, height: `${h * u}px`, left: `${X - left - w * u / 2}px`, top: `${Y - top - h * u / 2}px`,
      transform: `matrix(${m.map(n => (n / u).toFixed(5)).join(',')},0,0)`,
    });
  }
  const svgMatrix = persp => (x, y) => { const { X, Y, m } = persp(x, y); return `matrix(${[...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y].map(n => n.toFixed(4)).join(' ')})`; };
  $('#tpl-marks').innerHTML = sceneMarksSVG(svgMatrix(at));
  mirror.innerHTML = sceneMirrorSVG(f.cells, f.region, svgMatrix(platePerspective(px(SCENE.mirror))));
}

function say(msg, isWarn) {
  hint.textContent = msg;
  hint.classList.toggle('warn', isWarn);
  clearTimeout(say.t);
  say.t = setTimeout(() => { hint.textContent = HINT_DEFAULT; hint.classList.remove('warn'); }, 3200);
}
const warn = msg => say(msg, true);

const accept = (kind, ch) => (kind === 'letter' ? readLetter(ch).letter : readDigit(ch));

// Букву, угаданную по звучанию или по клавише, называем вслух: человек сразу увидит, если имел в виду другую.
function tellGuess(ch) {
  const g = readLetter(ch);
  if (g.letter && g.guessed) say(`«${ch.toUpperCase()}» — поставили русскую «${g.letter}»`, false);
}

// Вставка «А777АА77» или части номера, начиная с текущей клетки.
function distribute(text, from) {
  const chars = [...text].filter(c => /\S/.test(c) && !/[-_|]/.test(c));
  let i = from;
  for (const ch of chars) {
    if (i < 6) {
      const v = accept(cells[i].dataset.kind, ch);
      if (!v) { warn(`«${ch}» не подходит для этой клетки номера`); break; }
      cells[i].value = v; i++;
    } else if (readDigit(ch) && cells[6].value.length < 3) {
      cells[6].value += readDigit(ch);
    }
  }
  syncCells();
  focusCell(Math.min(i, 6));
}

function focusCell(i) {
  cells[i]?.focus({ preventScroll: true });
  if (!TOUCH) cells[i]?.select();
}

function wireCell(inp, i) {
  const kind = inp.dataset.kind;
  inp.addEventListener('input', () => {
    if (kind === 'region') {
      const v = inp.value.replace(/\D/g, '').slice(0, 3);
      if (v !== inp.value) warn('В коде региона только цифры');
      inp.value = v;
      return syncCells();
    }
    const raw = inp.value;
    if (!raw) return syncCells();
    if (raw.length > 2) return distribute(raw, i); // вставка или автозаполнение
    const ch = raw.slice(-1);
    const v = accept(kind, ch);
    if (!v) {
      inp.value = raw.length > 1 ? accept(kind, raw[0]) : '';
      warn(kind === 'letter' ? `В номерах нет буквы «${ch.toUpperCase()}». Можно: А В Е К М Н О Р С Т У Х` : 'Здесь нужна цифра');
      return syncCells();
    }
    inp.value = v;
    if (kind === 'letter') tellGuess(ch);
    syncCells();
    focusCell(i + 1);
  });
  inp.addEventListener('paste', e => {
    const t = e.clipboardData?.getData('text') ?? '';
    if (t.length > 1) { e.preventDefault(); kind === 'region' ? (inp.value = t.replace(/\D/g, '').slice(0, 3), syncCells()) : distribute(t, i); }
  });
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && !picker.hidden) { e.preventDefault(); return closePicker(); }
    if (e.key !== 'Shift') closePicker(); // печатает с клавиатуры — подсказка не нужна
    if (e.key === 'Backspace' && !inp.value && i > 0) { e.preventDefault(); cells[i - 1].value = ''; focusCell(i - 1); syncCells(); }
    else if (e.key === 'ArrowLeft' && inp.selectionStart === 0 && i > 0) { e.preventDefault(); focusCell(i - 1); }
    else if (e.key === 'ArrowRight' && inp.selectionEnd === inp.value.length && i < 6) { e.preventDefault(); focusCell(i + 1); }
  });
  inp.addEventListener('focus', () => {
    if (TOUCH) openKeypad(i); else inp.select();
  });
  inp.addEventListener('blur', closePicker);
  inp.addEventListener('click', () => { if (!TOUCH) openPicker(i); });
}

// ---------- Символы под клеткой (мышь) ----------
const picker = $('#picker');
let pickIndex = -1;
function openPicker(i) {
  const kind = cells[i].dataset.kind, letters = kind === 'letter';
  const keys = [...(letters ? LETTERS : '1234567890')];
  pickIndex = i;
  picker.className = `picker ${letters ? 'letters' : 'digits'}`;
  picker.innerHTML = keys.map(k => `<button type="button" tabindex="-1" data-k="${k}"${kind !== 'region' && cells[i].value === k ? ' class="on"' : ''}>${k}</button>`).join('')
    + `<button type="button" tabindex="-1" data-k="*" class="any">${kind === 'region' ? 'Любой регион' : letters ? 'Любая буква' : 'Любая цифра'}</button>`;
  picker.hidden = false;
  const c = cells[i].getBoundingClientRect(), t = tpl.getBoundingClientRect(), b = form.getBoundingClientRect();
  const w = picker.offsetWidth, x = Math.min(innerWidth - w - 12, Math.max(12, (c.left + c.right) / 2 - w / 2));
  picker.style.left = `${x - b.left}px`;
  picker.style.top = `${t.bottom - b.top + 6}px`;
  picker.style.setProperty('--nib', `${(c.left + c.right) / 2 - x}px`);
}
function closePicker() { picker.hidden = true; pickIndex = -1; }
picker.addEventListener('pointerdown', e => e.preventDefault()); // фокус остаётся в клетке
picker.addEventListener('click', e => {
  const b = e.target.closest('button[data-k]');
  if (!b || pickIndex < 0) return;
  const i = pickIndex, inp = cells[i], k = b.dataset.k, region = inp.dataset.kind === 'region';
  if (k === '*') inp.value = '';
  else inp.value = region ? (inp.value.length < 3 ? inp.value + k : k) : k;
  syncCells();
  if (region) { if (k === '*' || inp.value.length === 3) closePicker(); return; }
  focusCell(i + 1);
  openPicker(i + 1);
});

function syncCells() {
  f.cells = cells.slice(0, 6).map(c => c.value);
  f.region = cells[6].value;
  placeOnScene();
  apply();
}

// ---------- Панель символов ----------
const kp = $('#kp');
const kpKeys = $('#kp-keys');
let kpIndex = -1;

function kpLayout(i) {
  const kind = cells[i].dataset.kind;
  if (kind === 'letter') return { cls: '', keys: [...LETTERS].map(k => ({ k })).concat([{ k: '*', label: 'Любая', fn: 1, wide: 1 }, { k: '⌫', label: '⌫ Стереть', fn: 1, wide: 1 }]) };
  const digits = '1234567890'.split('').map(k => ({ k }));
  const tail = kind === 'region'
    ? [{ k: '⌫', label: '⌫ Стереть', fn: 1, wide: 1 }, { k: 'clear', label: 'Любой регион', fn: 1, wide: 1 }, { k: 'done', label: 'Готово', fn: 1, wide1: 1 }]
    : [{ k: '*', label: 'Любая', fn: 1, wide: 1 }, { k: '⌫', label: '⌫ Стереть', fn: 1, wide: 1 }, { k: 'done', label: 'Готово', fn: 1, wide1: 1 }];
  return { cls: 'digits', keys: digits.concat(tail) };
}

function openKeypad(i) {
  if (kpIndex !== i || kp.hidden) {
    const { cls, keys } = kpLayout(i);
    kpKeys.className = `kp-keys ${cls}`;
    kpKeys.innerHTML = keys.map(x => `<button type="button" data-k="${x.k}" class="${x.fn ? 'fn' : ''} ${x.wide ? 'wide' : ''} ${x.wide1 ? 'wide1' : ''}" aria-label="${x.label || x.k}">${x.label || x.k}</button>`).join('');
  }
  kpIndex = i;
  kp.hidden = false;
  document.body.classList.add('kp-open');
  $('#kp-slot').textContent = SLOT_NAMES[i];
  updateKpCount();
  // Номер должен оставаться видимым над панелью и под шапкой (боком шапка не залипает, см. CSS).
  const r = tpl.getBoundingClientRect();
  const free = innerHeight - kp.offsetHeight;
  const top = $('.top');
  const head = getComputedStyle(top).position === 'sticky' ? top.getBoundingClientRect().bottom : 0;
  if (r.bottom > free - 12 || r.top < head + 4) scrollBy({ top: r.top - Math.max(head + 8, (free - r.height) / 2), behavior: 'smooth' });
}

function closeKeypad() {
  if (kp.hidden) return;
  kp.hidden = true;
  kpIndex = -1;
  document.body.classList.remove('kp-open');
  document.activeElement?.blur?.();
}

function updateKpCount() {
  $('#kp-done').textContent = current.length ? `Показать ${current.length}` : 'Ничего нет';
}

kp.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); }); // фокус остаётся в клетке
kpKeys.addEventListener('click', e => {
  const b = e.target.closest('button[data-k]');
  if (!b || kpIndex < 0) return;
  const i = kpIndex, inp = cells[i], k = b.dataset.k;
  if (k === 'done') { closeKeypad(); return; }
  if (k === '⌫') {
    // Стирает символ в текущей клетке, а в пустой — в предыдущей и переходит туда.
    if (inp.value) { inp.value = inp.dataset.kind === 'region' ? inp.value.slice(0, -1) : ''; return syncCells(); }
    if (i > 0) { cells[i - 1].value = ''; syncCells(); focusCell(i - 1); }
    return;
  }
  if (k === '*' || k === 'clear') { inp.value = ''; syncCells(); if (i < 6) focusCell(i + 1); return; }
  if (inp.dataset.kind === 'region') { if (inp.value.length < 3) inp.value += k; return syncCells(); }
  inp.value = k;
  syncCells();
  focusCell(i + 1);
});
$('#kp-done').addEventListener('click', () => { closeKeypad(); $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
document.addEventListener('pointerdown', e => { if (!kp.hidden && !e.target.closest('#kp, #tpl')) closeKeypad(); });

// Нажатие на номер мимо клетки (рамка, RUS, флаг) ставит курсор в ближайшую по горизонтали клетку:
// на узком экране вся высота номера работает как кнопка, а не только сама клетка.
tpl.addEventListener('click', e => {
  if (e.target.closest('input')) return;
  const dist = c => { const r = c.getBoundingClientRect(); return Math.max(r.left - e.clientX, 0, e.clientX - r.right); };
  let best = 0;
  cells.forEach((c, i) => { if (dist(c) < dist(cells[best])) best = i; });
  focusCell(best);
});

// ---------- Фильтры ----------
const form = $('#filter-form');
const chipsBox = $('#chips');
const selects = $('#selects');
const selectsHome = selects.parentElement;
const fltDlg = $('#flt-dlg');

function buildChips() {
  for (const k of CHIP_KEYS) {
    const lab = document.createElement('label');
    lab.className = 'chip';
    lab.innerHTML = `<input type="checkbox" name="p" value="${k}"><span>${CATEGORY_LABELS[k]}<small data-n="${k}"></small></span>`;
    chipsBox.append(lab);
  }
}

function readControls() {
  const checked = [...chipsBox.querySelectorAll('input:checked')].map(x => x.value);
  f.patterns = checked.filter(k => DIGIT_PATTERNS.includes(k));
  f.sameLetters = checked.includes('sameLetters');
  f.group = $('#f-region').value;
  f.budget = $('#f-budget').value;
  f.sort = $('#f-sort').value;
  $('#budget-custom').hidden = f.budget !== 'custom';
  const num = s => { const v = parseInt(String(s).replace(/\D/g, ''), 10); return Number.isFinite(v) ? v : null; };
  if (f.budget === 'custom') { f.min = num($('#f-min').value); f.max = num($('#f-max').value); }
  else if (f.budget) { const [a, b] = f.budget.split('-'); f.min = num(a); f.max = num(b); }
  else { f.min = f.max = null; }
}

const criteria = (extra = {}) => ({ template: { cells: f.cells, region: f.region }, patterns: f.patterns, sameLetters: f.sameLetters, region: f.group, min: f.min, max: f.max, ...extra });

function openFilters() {
  $('#flt-body').append(selects);
  fltDlg.showModal();
}
fltDlg.addEventListener('close', () => { selectsHome.insertBefore(selects, $('#show-btn')); });
$('#filters-btn').addEventListener('click', openFilters);
$('#flt-apply').addEventListener('click', () => { fltDlg.close(); $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
$('#flt-clear').addEventListener('click', () => {
  $('#f-region').value = 'all'; $('#f-budget').value = ''; $('#f-sort').value = 'priority'; $('#f-min').value = ''; $('#f-max').value = '';
  apply();
});
selects.addEventListener('change', () => apply());
selects.addEventListener('input', e => { if (e.target.matches('#f-min, #f-max')) apply(); });
chipsBox.addEventListener('change', () => apply());

// ---------- Адресная строка: фильтр переживает «назад», обновление и пересылку ссылки ----------
function writeURL() {
  const q = new URLSearchParams();
  if (f.cells.some(Boolean)) q.set('t', f.cells.map(c => c || '_').join(''));
  if (f.region) q.set('r', f.region);
  const p = [...f.patterns, ...(f.sameLetters ? ['sameLetters'] : [])];
  if (p.length) q.set('p', p.join(','));
  if (f.group !== 'all') q.set('g', f.group);
  if (f.budget === 'custom') { q.set('b', 'custom'); if (f.min != null) q.set('min', f.min); if (f.max != null) q.set('max', f.max); }
  else if (f.budget) q.set('b', f.budget);
  if (f.sort !== 'priority') q.set('s', f.sort);
  const s = q.toString();
  history.replaceState(null, '', s ? `?${s}${location.hash}` : location.pathname + location.hash);
}

function readURL() {
  const q = new URLSearchParams(location.search);
  const t = q.get('t');
  if (t) [...t].slice(0, 6).forEach((c, i) => { cells[i].value = c === '_' ? '' : accept(cells[i].dataset.kind, c); });
  cells[6].value = (q.get('r') || '').replace(/\D/g, '').slice(0, 3);
  const p = (q.get('p') || '').split(',');
  chipsBox.querySelectorAll('input').forEach(x => { x.checked = p.includes(x.value); });
  const setSel = (id, v) => { const el = $(id); if ([...el.options].some(o => o.value === v)) el.value = v; };
  setSel('#f-region', q.get('g') || 'all');
  setSel('#f-budget', q.get('b') || '');
  setSel('#f-sort', q.get('s') || 'priority');
  $('#f-min').value = q.get('min') || '';
  $('#f-max').value = q.get('max') || '';
  f.cells = cells.slice(0, 6).map(c => c.value);
  f.region = cells[6].value;
  placeOnScene();
}

// ---------- Вывод ----------
const list = $('#list');
const moreBtn = $('#more-btn');
const tagsHTML = it => CHIP_KEYS.filter(k => it.cat[k]).map(k => `<span class="tag">${CATEGORY_LABELS[k]}</span>`).join('');

function rowHTML(it) {
  const reg = `${regionName(it.plate.region)}`;
  return `<article class="row" data-tilt>
    <div class="row-plate">${plateSVG(it.plate, { label: plateText(it.plate) })}</div>
    <div class="row-info"><div class="tags">${tagsHTML(it)}</div><span class="region">${reg}, код ${it.plate.region}</span></div>
    <div class="row-buy"><span class="price">${formatRub(it.price)}</span><span class="region">${reg}</span><span class="btn small" aria-hidden="true">Купить</span></div>
    <button type="button" class="open" data-open="${it.id}" aria-label="${plateText(it.plate)}, ${formatRub(it.price)} — подробнее"></button>
  </article>`;
}

function cardHTML(it, rank) {
  return `<article class="card" data-tilt>
    <span class="rank">№${rank}</span>
    ${plateSVG(it.plate, { label: plateText(it.plate) })}
    <div class="meta"><span class="price">${formatRub(it.price)}</span><span class="region">${regionName(it.plate.region)}</span></div>
    <button type="button" class="open" data-open="${it.id}" aria-label="№${rank}: ${plateText(it.plate)}, ${formatRub(it.price)} — подробнее"></button>
  </article>`;
}

function apply({ keepPage = false } = {}) {
  readControls();
  writeURL();
  if (!keepPage) shown = PAGE;
  current = items.filter(it => matchesFilter(it, criteria())).sort(SORTS[f.sort] || SORTS.priority);
  const n = current.length;
  $('#count').innerHTML = `Найдено <b>${n}</b> ${plural(n, ['номер', 'номера', 'номеров'])}`;
  const label = n ? `Показать ${nPlates(n)}` : 'Ничего не найдено';
  // На узком телефоне слово «номеров» скрыто стилями: рядом с «Фильтрами» оно не помещается.
  $('#show-btn').innerHTML = n ? `<span>Показать ${n}<span class="w"> ${plural(n, ['номер', 'номера', 'номеров'])}</span></span>` : 'Не найдено';
  $('#flt-apply').textContent = label;
  list.innerHTML = n
    ? current.slice(0, shown).map(rowHTML).join('')
    : `<div class="empty"><p>Такого номера сейчас нет в продаже. Подберём под заказ или освободите пару клеток.</p><div class="acts"><button type="button" class="btn" data-lead-mode="pick">Подобрать под заказ</button><button type="button" class="btn ghost" data-reset>Сбросить поиск</button></div></div>`;
  moreBtn.hidden = n <= shown;
  moreBtn.textContent = `Показать ещё ${Math.min(PAGE, n - shown)}`;
  for (const k of CHIP_KEYS) {
    const el = chipsBox.querySelector(`[data-n="${k}"]`);
    const on = k === 'sameLetters' ? f.sameLetters : f.patterns.includes(k);
    if (on) { el.textContent = ''; continue; }
    const extra = k === 'sameLetters' ? { sameLetters: true } : { patterns: [...f.patterns, k] };
    el.textContent = items.filter(it => matchesFilter(it, criteria(extra))).length;
  }
  const active = (f.group !== 'all') + !!f.budget + (f.sort !== 'priority');
  $('#filters-badge').hidden = !active;
  $('#filters-badge').textContent = active;
  updateMini();
  if (!kp.hidden) updateKpCount();
}

function renderStats() {
  $('#stat-total').innerHTML = `<b>${items.length}</b>&nbsp;${plural(items.length, ['номер', 'номера', 'номеров'])} в продаже`;
}

function renderTop() {
  const top = items.filter(it => it.top).sort((a, b) => b.priority - a.priority || b.price - a.price).slice(0, 10);
  $('#toprow').innerHTML = top.map((it, i) => cardHTML(it, i + 1)).join('');
  $('#top10').hidden = top.length === 0;
  renderBand(top[0] || items[0]);
}

// Номер на подиуме в блоке «Переоформление» (оформление, скрыт от чтения с экрана) и его отражение на «полу».
function renderBand(it) {
  const svg = it ? plateSVG(it.plate, { label: '' }) : '';
  $('#band-plate').innerHTML = svg && `<div class="band-obj">${svg}<div class="band-refl">${svg}</div></div>`;
}

function updateMini() {
  const t = f.cells.map(c => c || '·');
  const parts = [];
  if (f.cells.some(Boolean) || f.region) parts.push(`<b>${t[0]}${t.slice(1, 4).join('')}${t[4]}${t[5]}</b> ${f.region || ''}`);
  const sel = [...f.patterns, ...(f.sameLetters ? ['sameLetters'] : [])].map(k => CATEGORY_LABELS[k].toLowerCase());
  if (f.group !== 'all') sel.push($('#f-region').selectedOptions[0].text);
  if (f.budget) sel.push(f.budget === 'custom' ? 'свой бюджет' : $('#f-budget').selectedOptions[0].text);
  $('#mini-text').innerHTML = `${parts.join(' ')} ${sel.join(', ')}`.trim() || nPlates(current.length);
}

// ---------- Карточка номера и заявки ----------
const plateDlg = $('#plate-dlg');
const leadDlg = $('#lead-dlg');
let lead = { mode: 'buy', item: null };

function openPlate(id) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  const same = items.filter(x => x.id !== it.id && x.plate.d === it.plate.d).slice(0, 3);
  const similar = same.length >= 2 ? same : items.filter(x => x.id !== it.id && CHIP_KEYS.some(k => it.cat[k] && x.cat[k])).slice(0, 3);
  const cats = CHIP_KEYS.filter(k => it.cat[k]).map(k => CATEGORY_LABELS[k]).join(', ') || 'Обычный';
  $('#plate-dlg-body').innerHTML = `
    <div class="dlg-head"><h1 id="plate-dlg-title">${plateText(it.plate)}</h1><form method="dialog"><button class="x" aria-label="Закрыть">×</button></form></div>
    <div class="dlg-plate" data-tilt>${plateSVG(it.plate)}<span class="turn-hint" aria-hidden="true">Покрутите номер</span></div>
    <span class="price">${formatRub(it.price)}</span>
    <dl class="facts"><dt>Регион</dt><dd>${regionName(it.plate.region)}, код ${it.plate.region}</dd><dt>Тип</dt><dd>${cats}</dd><dt>Наличие</dt><dd>В продаже, переоформление под ключ</dd></dl>
    <button type="button" class="btn" data-lead="${it.id}" autofocus>Купить этот номер</button>
    ${similar.length ? `<div class="similar"><h2>Похожие номера</h2><div class="similar-row">${similar.map(s => `<button type="button" data-open="${s.id}">${plateSVG(s.plate)}<span>${formatRub(s.price)}</span></button>`).join('')}</div></div>` : ''}`;
  if (!plateDlg.open) plateDlg.showModal();
  plateDlg.scrollTop = 0;
  show3D(it);
}

// ---------- 3D-пластина в карточке ----------
let load3D = null, stop3D = null, turn3D = 0;
const webgl = (() => { let ok; return () => (ok ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })()); })();
function lib3D() {
  if (globalThis.Plate3D) return Promise.resolve(globalThis.Plate3D); // версия одним файлом: библиотека уже на странице
  return load3D ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'js/plate3d.bundle.js';
    s.onload = () => res(globalThis.Plate3D);
    s.onerror = () => { load3D = null; s.remove(); rej(new Error('plate3d')); };
    document.head.append(s);
  });
}
function hide3D() { turn3D++; stop3D?.(); stop3D = null; }
async function show3D(it) {
  hide3D();
  if (!webgl()) return; // остаётся плоский номер
  const turn = turn3D, host = $('#plate-dlg-body .dlg-plate');
  try {
    const lib = await lib3D();
    if (turn !== turn3D || !plateDlg.open) return;
    const stop = await lib.mount(host, it.plate, { label: plateText(it.plate), calm: CALM.matches });
    if (turn !== turn3D) return stop();
    stop3D = stop;
    host.classList.add('has-3d');
  } catch { host.classList.remove('has-3d'); }
}
plateDlg.addEventListener('close', hide3D);

const LEAD_TITLES = { buy: '', pick: 'Подбор номера под заказ', reg: 'Консультация по переоформлению', contact: 'Связаться с нами' };
function openLead(mode, id) {
  lead = { mode, item: items.find(x => x.id === id) || null };
  const it = lead.item;
  $('#lead-plate').innerHTML = it ? plateSVG(it.plate) : '';
  $('#lead-dlg-title').textContent = it ? `Покупка ${plateText(it.plate)}` : LEAD_TITLES[mode] || 'Заявка';
  $('#lead-form').hidden = false;
  $('#lead-ok').hidden = true;
  if (plateDlg.open) plateDlg.close();
  leadDlg.showModal();
}

$('#lead-form').addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  if (fd.get('website')) return;
  e.target.hidden = true;
  const ok = $('#lead-ok');
  ok.hidden = false;
  const what = lead.item ? `Заявка на номер ${plateText(lead.item.plate)} принята.` : 'Заявка принята.';
  ok.textContent = `Спасибо, ${fd.get('name')}! ${what} Перезвоним, чтобы подтвердить наличие и цену. Это демо: письмо не отправлялось.`;
  e.target.reset();
});

// Закрытие кликом по фону там, где нет closedby (Safari).
if (!('closedBy' in HTMLDialogElement.prototype)) {
  for (const d of [plateDlg, leadDlg, fltDlg]) {
    let down = false;
    const outside = e => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    d.addEventListener('pointerdown', e => { down = outside(e); });
    d.addEventListener('pointerup', e => { if (down && outside(e)) d.close(); });
  }
}

// ---------- Объём: номер поворачивается за мышью, блик ползёт по плёнке ----------
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
let tiltHost = null, tiltEv = null, tiltRaf = 0;
function resetTilt() {
  if (!tiltHost) return;
  for (const k of ['--rx', '--ry', '--gx']) tiltHost.style.removeProperty(k);
  tiltHost.classList.remove('is-tilt');
  tiltHost = null;
}
function applyTilt() {
  tiltRaf = 0;
  const e = tiltEv, host = e.target.closest?.('[data-tilt]');
  if (host !== tiltHost) resetTilt();
  if (!host) return;
  const r = host.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  tiltHost = host;
  host.classList.add('is-tilt');
  host.style.setProperty('--rx', `${((0.5 - y) * 16).toFixed(2)}deg`);
  host.style.setProperty('--ry', `${((x - 0.5) * 20).toFixed(2)}deg`);
  host.style.setProperty('--gx', x.toFixed(3));
}
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || CALM.matches) return resetTilt();
  tiltEv = e;
  tiltRaf ||= requestAnimationFrame(applyTilt);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', resetTilt);

// Сцена первого экрана чуть поворачивается за мышью; пока человек вводит символы, стоит на месте.
const hero = $('.hero');
let heroRaf = 0, heroEv = null;
hero.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || CALM.matches) return;
  heroEv = e;
  heroRaf ||= requestAnimationFrame(() => {
    heroRaf = 0;
    const still = tpl.contains(document.activeElement);
    const x = still ? 0 : heroEv.clientX / innerWidth - .5, y = still ? 0 : heroEv.clientY / innerHeight - .5;
    sceneBox.style.setProperty('--sx', `${(x * 5).toFixed(2)}deg`);
    sceneBox.style.setProperty('--sy', `${(-y * 3).toFixed(2)}deg`);
  });
}, { passive: true });

// ---------- Возврат к поиску ----------
const bar = $('#top-bar');
function goSearch() {
  closeKeypad();
  // Телефон боком низкий: там ставим по центру сам номер, иначе он уходит за нижний край.
  const low = innerHeight < 500;
  (low ? tpl : $('#finder')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: low ? 'center' : 'start' });
  if (!TOUCH) (cells.find(c => !c.value) || cells[0]).focus({ preventScroll: true });
}
new IntersectionObserver(([e]) => {
  const past = !e.isIntersecting && e.boundingClientRect.top < 0;
  bar.classList.toggle('show-mini', past);
}).observe(tpl);
addEventListener('scroll', () => bar.classList.toggle('is-stuck', scrollY > 4), { passive: true });

// ---------- События ----------
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open],[data-lead],[data-lead-mode],[data-to-search],[data-reset],[data-demo-contact]');
  if (!t) return;
  if (t.dataset.open) openPlate(Number(t.dataset.open));
  else if (t.hasAttribute('data-lead')) openLead('buy', Number(t.dataset.lead));
  else if (t.dataset.leadMode) openLead(t.dataset.leadMode);
  else if (t.hasAttribute('data-demo-contact')) { e.preventDefault(); openLead('contact'); }
  else if (t.hasAttribute('data-to-search')) goSearch();
  else if (t.hasAttribute('data-reset')) resetAll();
});

function resetAll() {
  cells.forEach(c => { c.value = ''; });
  form.reset();
  $('#f-region').value = 'all'; $('#f-budget').value = ''; $('#f-sort').value = 'priority'; $('#f-min').value = ''; $('#f-max').value = '';
  syncCells();
  goSearch();
}
$('#reset-btn').addEventListener('click', resetAll);
form.addEventListener('submit', e => {
  e.preventDefault();
  closeKeypad();
  document.activeElement?.blur?.();
  $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
moreBtn.addEventListener('click', () => { shown += PAGE; apply({ keepPage: true }); });
MOBILE.addEventListener('change', () => { if (!MOBILE.matches && fltDlg.open) fltDlg.close(); });

onExternalChange(s => { state = s; items = storefrontItems(state); renderStats(); renderTop(); apply({ keepPage: true }); });

// ---------- Старт ----------
ensurePlateDefs();
document.querySelectorAll('[data-logo]').forEach(el => { el.innerHTML = logoPlateSVG({ label: 'Красивые номера' }); });
buildTemplate();
buildChips();
readURL();
renderStats();
renderTop();
apply({ keepPage: true });

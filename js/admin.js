import { RULE_LABELS, finalPrice, markupFor, formatRub, simulateImport } from './core.js';
import { ensurePlateDefs, plateSVG, logoPlateSVG } from './plate.js';
import { load, save, reset, onExternalChange } from './store.js';

const $ = (s, el = document) => el.querySelector(s);
const PER = 25;
let state = load();
let page = 0;

const num = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const plateText = p => `${p.l1} ${p.d} ${p.l23} ${p.region}`;

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
function commit(msg) { save(state); if (msg) toast(msg); }

// ---------- Наценка ----------
function renderMarkup() {
  const s = state.settings;
  $('#m-value').value = s.markup.value;
  $('#m-type').value = s.markup.type;
  $('#m-round').value = String(s.round);
  $('#rules').innerHTML = s.rules.map((r, i) => `<tr>
    <td><label for="r-${i}">${RULE_LABELS[r.key]}</label></td>
    <td><input id="r-${i}" data-rule="${i}" inputmode="decimal" autocomplete="off" placeholder="—" value="${r.value ?? ''}"></td>
    <td><select data-rule-type="${i}" aria-label="Тип наценки: ${RULE_LABELS[r.key]}"><option value="pct"${r.type === 'pct' ? ' selected' : ''}>%</option><option value="fix"${r.type === 'fix' ? ' selected' : ''}>₽</option></select></td>
  </tr>`).join('');
  example();
}
function example() {
  const sample = { src: 100000, markup: null, plate: { region: '78' }, cat: {} };
  $('#m-example').textContent = `Пример: номер за ${formatRub(100000)} у источника будет стоить на сайте ${formatRub(finalPrice(sample, state.settings))}.`;
}
$('#markup').addEventListener('change', e => {
  const s = state.settings;
  const t = e.target;
  if (t.id === 'm-value') { const v = num(t.value); if (v == null || v < 0) { t.value = s.markup.value; return toast('Нужно число не меньше нуля'); } s.markup.value = v; }
  else if (t.id === 'm-type') s.markup.type = t.value;
  else if (t.id === 'm-round') s.round = Number(t.value);
  else if (t.dataset.rule) { const v = t.value.trim() === '' ? null : num(t.value); if (t.value.trim() !== '' && (v == null || v < 0)) { t.value = s.rules[t.dataset.rule].value ?? ''; return toast('Нужно число или пусто'); } s.rules[t.dataset.rule].value = v; }
  else if (t.dataset.ruleType) s.rules[t.dataset.ruleType].type = t.value;
  else return;
  example();
  renderRows();
  commit('Наценка сохранена — цены на сайте пересчитаны');
});

// ---------- Номера ----------
function filtered() {
  const q = $('#q').value.trim().toUpperCase().replace(/\s/g, '');
  const view = $('#view').value;
  let list = state.items;
  if (view === 'sold') list = list.filter(it => it.status === 'sold');
  else list = list.filter(it => it.status === 'active');
  if (view === 'top') list = list.filter(it => it.top);
  if (view === 'prio') list = list.filter(it => it.priority > 0);
  if (view === 'own') list = list.filter(it => it.markup);
  if (view === 'hidden') list = list.filter(it => !it.visible);
  if (q) {
    const latin = { A: 'А', B: 'В', E: 'Е', K: 'К', M: 'М', H: 'Н', O: 'О', P: 'Р', C: 'С', T: 'Т', Y: 'У', X: 'Х' };
    const qc = [...q].map(c => latin[c] || c).join('');
    list = list.filter(it => it.key.includes(qc));
  }
  return [...list].sort((a, b) => Number(b.top) - Number(a.top) || b.priority - a.priority || b.src - a.src);
}

const FROM = { item: 'своя', global: 'общая' };
function rowHTML(it) {
  const m = markupFor(it, state.settings);
  const from = FROM[m.from] || RULE_LABELS[m.from]?.replace('Регион: ', '');
  return `<tr data-id="${it.id}" class="${it.status === 'sold' ? 'is-sold' : ''}">
    <td><div class="pl">${plateSVG(it.plate, { label: plateText(it.plate) })}</div></td>
    <td>${formatRub(it.src)}</td>
    <td><div class="own"><input data-f="mval" inputmode="decimal" placeholder="авто" value="${it.markup ? it.markup.value : ''}" aria-label="Своя наценка для ${plateText(it.plate)}">
      <select data-f="mtype" aria-label="Тип своей наценки"><option value="pct"${(it.markup?.type ?? 'pct') === 'pct' ? ' selected' : ''}>%</option><option value="fix"${it.markup?.type === 'fix' ? ' selected' : ''}>₽</option></select></div>
      <span class="src-note">сейчас: ${from} ${m.type === 'fix' ? '+' + formatRub(m.value) : '+' + m.value + '%'}</span></td>
    <td class="final">${formatRub(finalPrice(it, state.settings))}</td>
    <td><input class="prio" data-f="prio" inputmode="numeric" value="${it.priority}" aria-label="Приоритет ${plateText(it.plate)}"></td>
    <td><input type="checkbox" data-f="top"${it.top ? ' checked' : ''} aria-label="В топ-10: ${plateText(it.plate)}"></td>
    <td><input type="checkbox" data-f="vis"${it.visible ? ' checked' : ''} aria-label="Показывать на сайте: ${plateText(it.plate)}"></td>
  </tr>`;
}

function renderRows() {
  const list = filtered();
  const pages = Math.max(1, Math.ceil(list.length / PER));
  page = Math.min(page, pages - 1);
  $('#rows').innerHTML = list.slice(page * PER, page * PER + PER).map(rowHTML).join('') || `<tr><td colspan="7" class="note">Ничего не найдено</td></tr>`;
  $('#page-info').textContent = `${page + 1} из ${pages} · ${list.length} шт.`;
  $('#prev').disabled = page === 0;
  $('#next').disabled = page >= pages - 1;
  const top = state.items.filter(it => it.top && it.status === 'active').length;
  $('#top-count').textContent = `В топ-10 сейчас ${top} из 10. Порядок в топе и в выдаче — по приоритету: больше число — выше.`;
}

$('#rows').addEventListener('change', e => {
  const tr = e.target.closest('tr[data-id]');
  if (!tr) return;
  const it = state.items.find(x => x.id === Number(tr.dataset.id));
  const f = e.target.dataset.f;
  if (f === 'mval' || f === 'mtype') {
    const inp = tr.querySelector('[data-f="mval"]'), sel = tr.querySelector('[data-f="mtype"]');
    const v = inp.value.trim() === '' ? null : num(inp.value);
    if (inp.value.trim() !== '' && (v == null || v < 0)) { inp.value = it.markup?.value ?? ''; return toast('Нужно число или пусто'); }
    it.markup = v == null ? null : { type: sel.value, value: v };
    commit(v == null ? 'Своя наценка снята' : 'Своя наценка сохранена');
  } else if (f === 'prio') {
    const v = Math.max(0, Math.min(1000, Math.round(num(e.target.value) ?? 0)));
    it.priority = v;
    commit('Приоритет сохранён');
  } else if (f === 'top') {
    const top = state.items.filter(x => x.top && x.status === 'active').length;
    if (e.target.checked && top >= 10) { e.target.checked = false; return toast('В топе уже 10 номеров — сначала уберите один'); }
    it.top = e.target.checked;
    commit(it.top ? 'Добавлен в топ-10' : 'Убран из топ-10');
  } else if (f === 'vis') {
    it.visible = e.target.checked;
    commit(it.visible ? 'Номер показан на сайте' : 'Номер скрыт с сайта');
  }
  const focusF = f;
  renderRows();
  $(`tr[data-id="${it.id}"] [data-f="${focusF}"]`)?.focus();
});
$('#q').addEventListener('input', () => { page = 0; renderRows(); });
$('#view').addEventListener('change', () => { page = 0; renderRows(); });
$('#prev').addEventListener('click', () => { page--; renderRows(); });
$('#next').addEventListener('click', () => { page++; renderRows(); });

// ---------- Загрузка ----------
function renderImport() {
  const active = state.items.filter(it => it.status === 'active');
  const last = state.imports[state.imports.length - 1];
  $('#stats').innerHTML = [
    [active.length, 'номеров в продаже'],
    [state.items.filter(it => it.status === 'sold').length, 'снято как проданные'],
    [new Set(state.items.map(it => it.key)).size === state.items.length ? '0' : '!', 'дублей в базе'],
    [new Date(last.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), 'последняя загрузка'],
  ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('');
  $('#log').innerHTML = [...state.imports].reverse().slice(0, 8).map(r => `<tr>
    <td>${new Date(r.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${r.first ? ' (первая)' : ''}</td>
    <td>${r.added}</td><td>${r.updated}</td><td>${r.sold}</td><td>${r.duplicates}</td></tr>`).join('');
}
$('#run-import').addEventListener('click', () => {
  const res = simulateImport(state, Date.now() & 0xffffffff);
  state.imports.push({ at: Date.now(), ...res });
  if (state.imports.length > 30) state.imports.splice(0, state.imports.length - 30);
  commit(`Загрузка: +${res.added} новых, ${res.updated} цен обновлено, ${res.sold} снято, ${res.duplicates} дублей пропущено`);
  renderImport();
  renderRows();
});
$('#reset-demo').addEventListener('click', () => {
  if (!confirm('Вернуть демо-данные к исходным? Наценки, приоритеты и топ сбросятся.')) return;
  state = reset();
  renderAll();
  toast('Демо-данные сброшены');
});

// ---------- Почта ----------
$('#mail-test').addEventListener('click', () => {
  const to = $('#mail-to');
  if (!to.checkValidity() || !to.value) { to.reportValidity(); return; }
  $('#mail-status').textContent = `Демо: на сайте сюда придёт отчёт об отправке письма на ${to.value} (принято сервером или ошибка SMTP).`;
});

function renderAll() { renderMarkup(); renderRows(); renderImport(); }

onExternalChange(s => { state = s; renderAll(); });

ensurePlateDefs();
document.querySelectorAll('[data-blank-plate]').forEach(el => { el.innerHTML = logoPlateSVG(); });
renderAll();

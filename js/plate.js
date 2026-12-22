// SVG госномера типа 1 (ГОСТ Р 50577), единицы — миллиметры: 520 × 112.
// Высоты по чертежу А.1: цифры 76, буквы 58. Код региона 52 (три цифры помещаются без сужения поля) и «RUS» 16
// чуть ниже стандартных 58 и 20: так верх региона совпадает с верхом цифр, а низ «RUS» с их низом.

const CYR_TO_LAT = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', У: 'Y', Х: 'X' };
// Ширина глифа в долях кегля для Roboto Condensed 500 (замерено по шрифту).
const GLYPH_W = { A: .588, B: .554, E: .494, K: .55, M: .757, H: .617, O: .603, P: .562, C: .569, T: .533, Y: .535, X: .556, R: .543, U: .567, S: .53 };
// RUS набран тем же Roboto Condensed, но жирностью 700 (шрифт «Display»): ширины замерены по нему.
const RUS_W = { R: .553, U: .572, S: .539 };
const CAP = 0.711; // высота прописной в долях кегля (одинакова для 500 и 700)
const DIGIT_H = 0.731;

export const PLATE = {
  w: 520, h: 112,
  frameInset: 4, frameStroke: 2,
  divider: 388,
  baseline: 94,
  digitCap: 76, letterCap: 58,
  regionBaseline: 70, regionCap: 52,
  rusY: 86, rusCap: 16, flagW: 27, flagH: 16,
};

const width = (ch, size) => (/\d/.test(ch) ? 0.5 : GLYPH_W[ch] ?? 0.55) * size;
const fsDigit = PLATE.digitCap / DIGIT_H;
const fsLetter = PLATE.letterCap / CAP;

// Центры шести символов основной зоны: равные промежутки, как в plate.py.
export function mainSlots(chars) {
  const sizes = chars.map((c, i) => (i >= 1 && i <= 3 ? fsDigit : fsLetter));
  const widths = chars.map((c, i) => width(c, sizes[i]));
  const left = PLATE.frameInset + PLATE.frameStroke, right = PLATE.divider;
  const gap = (right - left - widths.reduce((a, b) => a + b, 0)) / (chars.length + 1);
  let x = left + gap;
  return widths.map((w, i) => { const c = x + w / 2; x += w + gap; return { cx: c, size: sizes[i], w }; });
}
// Шаблон на первом экране: места стоят неподвижно при вводе, раздвигает их только широкая «М».
export const templateSlots = cells => mainSlots(cells.map((c, i) => (i >= 1 && i <= 3 ? '0' : c === 'М' ? 'M' : 'A')));
export const REGION_CX = (PLATE.divider + PLATE.w - PLATE.frameInset - PLATE.frameStroke) / 2;

let defsReady = false;
export function ensurePlateDefs(doc = document) {
  if (defsReady || doc.getElementById('plate-defs')) return;
  defsReady = true;
  const wrap = doc.createElement('div');
  // Штампованный номер: символы и рамка выдавлены из металла, свет сверху-слева.
  // Все сдвиги в миллиметрах номера, поэтому объём одинаков при любом размере.
  wrap.innerHTML = `<svg id="plate-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="pl-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".44" stop-color="#f3f4f4"/><stop offset=".6" stop-color="#e9ebec"/><stop offset="1" stop-color="#f1f2f2"/></linearGradient>
    <linearGradient id="pl-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafbfc"/><stop offset=".18" stop-color="#d9dce0"/><stop offset=".8" stop-color="#a7abb1"/><stop offset="1" stop-color="#7d8187"/></linearGradient>
    <linearGradient id="pl-bevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f949a" stop-opacity=".55"/><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <linearGradient id="pl-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d43"/><stop offset=".5" stop-color="#16171a"/><stop offset="1" stop-color="#050506"/></linearGradient>
    <linearGradient id="pl-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pl-glare-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="pl-clip"><rect x="2.2" y="2.2" width="515.6" height="107.6" rx="10"/></clipPath>
    <filter id="pl-emb" x="-3%" y="-12%" width="106%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="blur"/>
      <feOffset in="blur" dx="1.3" dy="2" result="castO"/>
      <feFlood flood-color="#14171b" flood-opacity=".5"/><feComposite in2="castO" operator="in" result="cast"/>
      <feOffset in="SourceAlpha" dx="-.7" dy="-.9" result="ridgeO"/>
      <feGaussianBlur in="ridgeO" stdDeviation=".45" result="ridgeB"/>
      <feFlood flood-color="#fff"/><feComposite in2="ridgeB" operator="in" result="ridge"/>
      <feOffset in="SourceAlpha" dx=".6" dy=".8" result="shiftDR"/>
      <feComposite in="SourceAlpha" in2="shiftDR" operator="out" result="edgeTL"/>
      <feGaussianBlur in="edgeTL" stdDeviation=".3" result="edgeTLb"/>
      <feComposite in="edgeTLb" in2="SourceAlpha" operator="in" result="edgeIn"/>
      <feFlood flood-color="#cfd3d9" flood-opacity=".6"/><feComposite in2="edgeIn" operator="in" result="bevelHi"/>
      <feMerge><feMergeNode in="cast"/><feMergeNode in="ridge"/><feMergeNode in="SourceGraphic"/><feMergeNode in="bevelHi"/></feMerge>
    </filter>
  </defs></svg>`;
  doc.body.prepend(wrap.firstChild);
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function shell(inner, { label, cls = '' }) {
  const P = PLATE, i = P.frameInset;
  return `<svg class="plate ${cls}" viewBox="0 0 ${P.w} ${P.h}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">
<rect width="${P.w}" height="${P.h}" rx="12" fill="url(#pl-rim)"/>
<rect x="2.2" y="2.2" width="${P.w - 4.4}" height="${P.h - 4.4}" rx="10" fill="url(#pl-face)"/>
<rect x="2.9" y="2.9" width="${P.w - 5.8}" height="${P.h - 5.8}" rx="9.4" fill="none" stroke="url(#pl-bevel)" stroke-width="1.4"/>
<g filter="url(#pl-emb)" fill="url(#pl-ink)">
<rect x="${i + 1}" y="${i + 1}" width="${P.w - 2 * i - 2}" height="${P.h - 2 * i - 2}" rx="9" fill="none" stroke="url(#pl-ink)" stroke-width="${P.frameStroke}"/>
<rect x="${P.divider - 0.75}" y="${i + P.frameStroke}" width="1.5" height="${P.h - 2 * (i + P.frameStroke)}"/>
${inner}
</g>
${flag()}
<g clip-path="url(#pl-clip)" pointer-events="none">
<rect x="2.2" y="2.2" width="${P.w - 4.4}" height="${(P.h - 4.4) / 2}" fill="url(#pl-sheen)"/>
<path class="pl-glare" d="M60 0H150L100 ${P.h}H10Z" fill="url(#pl-glare-g)"/>
</g>
</svg>`;
}

// Раскладка «RUS + флаг» и кода региона, общая для SVG и для 3D-пластины (plate3d.js).
export function rusLayout() {
  const P = PLATE, size = P.rusCap / CAP;
  const rusW = ['R', 'U', 'S'].reduce((a, c) => a + RUS_W[c] * size, 0) + 1.2;
  const x = REGION_CX - (rusW + 4 + P.flagW) / 2;
  return { size, x, baseline: P.rusY + P.rusCap / 2, fx: x + rusW + 4, fy: P.rusY - P.flagH / 2 };
}
export function regionLayout(region) {
  const size = PLATE.regionCap / DIGIT_H, gap = 3, w = width('0', size);
  const x0 = REGION_CX - (region.length * w + gap * (region.length - 1)) / 2;
  return { size, gap, x: [...region].map((_, i) => x0 + i * (w + gap)) };
}
export const toGlyphs = p => [p.l1, ...p.d, ...p.l23].map(c => CYR_TO_LAT[c] || c);

function flag() {
  const P = PLATE, { size: fs, x: x0, fx, fy, baseline } = rusLayout();
  const s = P.flagH / 3;
  return `<text x="${x0.toFixed(2)}" y="${baseline}" font-size="${fs.toFixed(2)}" class="plate-rus" fill="#111" letter-spacing=".6">RUS</text>
<rect x="${fx}" y="${fy}" width="${P.flagW}" height="${s}" fill="#fff"/><rect x="${fx}" y="${fy + s}" width="${P.flagW}" height="${s}" fill="#0033a0"/><rect x="${fx}" y="${fy + 2 * s}" width="${P.flagW}" height="${s}" fill="#d52b1e"/>
<rect x="${fx}" y="${fy}" width="${P.flagW}" height="${P.flagH}" fill="none" stroke="#555" stroke-width=".35"/>`;
}

function regionText(region) {
  const { size, gap, x } = regionLayout(region);
  return `<text x="${x[0]}" y="${PLATE.regionBaseline}" font-size="${size.toFixed(2)}" class="plate-font" letter-spacing="${gap}">${esc(region)}</text>`;
}

// Номер для каталога. plate = { l1, d, l23, region } (кириллица).
export function plateSVG(plate, opts = {}) {
  const chars = toGlyphs(plate);
  const slots = mainSlots(chars);
  const glyphs = chars.map((c, i) => `<text x="${slots[i].cx.toFixed(2)}" y="${PLATE.baseline}" font-size="${slots[i].size.toFixed(2)}" text-anchor="middle" class="plate-font">${esc(c)}</text>`).join('');
  const label = opts.label ?? `${plate.l1} ${plate.d} ${plate.l23} ${plate.region}`;
  return shell(glyphs + regionText(plate.region), { label, cls: opts.cls });
}

// Пустой номер: логотип и подложка шаблона поиска.
export function blankPlateSVG(opts = {}) {
  return shell('', { label: opts.label, cls: opts.cls });
}

// Логотип по ТЗ: пустой российский госномер — белая кромка, чёрная рамка внутри, как на настоящем номере.
// Упрощён для 120–200 px: без тиснения, рамка толще, флаг крупнее.
export function logoPlateSVG(opts = {}) {
  const P = PLATE;
  return `<svg class="plate-logo ${opts.cls || ''}" viewBox="0 0 ${P.w} ${P.h}" role="img" aria-label="${esc(opts.label ?? 'Логотип')}" xmlns="http://www.w3.org/2000/svg">
<rect x="1.5" y="1.5" width="${P.w - 3}" height="${P.h - 3}" rx="16" fill="#fff" stroke="#101317" stroke-opacity=".35" stroke-width="3"/>
<rect x="13" y="13" width="${P.w - 26}" height="${P.h - 26}" rx="9" fill="none" stroke="#101317" stroke-width="7"/>
<rect x="${P.divider - 3.5}" y="13" width="7" height="${P.h - 26}" fill="#101317"/>
<text x="${REGION_CX - 46}" y="89" class="plate-rus" font-size="20" fill="#101317">RUS</text>
<rect x="${REGION_CX}" y="70" width="40" height="7" fill="#fff" stroke="#101317" stroke-width="1.5"/>
<rect x="${REGION_CX}" y="77" width="40" height="7" fill="#0033a0"/>
<rect x="${REGION_CX}" y="84" width="40" height="7" fill="#d52b1e"/>
</svg>`;
}

// Живой номер на первом экране. Пластина, рамка и свет уже на картинке сцены; отдельно рисуются «RUS» с флагом
// и отражение введённых символов в полу. place(x, y) даёт SVG-матрицу «миллиметры номера → точки сцены» вблизи точки.
const at = (place, x, y, inner) => `<g transform="${place(x, y)}">${inner}</g>`;
export const sceneMarksSVG = place => `<svg>${at(place, REGION_CX, PLATE.rusY, flag())}</svg>`;
export function sceneMirrorSVG(cells, region, place) {
  const slots = templateSlots(cells);
  const main = cells.map((c, i) => {
    if (!c) return '';
    const { cx, size } = slots[i];
    return at(place, cx, PLATE.baseline - size * CAP / 2, `<text x="${cx.toFixed(2)}" y="${PLATE.baseline}" font-size="${size.toFixed(2)}" text-anchor="middle" class="plate-font">${esc(CYR_TO_LAT[c] || c)}</text>`);
  }).join('');
  return `<svg>${main}${region ? at(place, REGION_CX, PLATE.regionBaseline - PLATE.regionCap / 2, regionText(region)) : ''}${at(place, REGION_CX, PLATE.rusY, flag())}</svg>`;
}

// Перспектива пластины: четыре угла → функция точки и матрица наклона рядом с ней.
// Каждый символ наклоняется своей плоской матрицей, без 3D-слоёв: часть браузеров рисует вложенную перспективу неверно.
export function platePerspective([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const { w, h } = PLATE;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
  const [a, b, c, d] = [x1 - x0 + g * x1, y1 - y0 + g * y1, x3 - x0 + k * x3, y3 - y0 + k * y3];
  return (x, y) => {
    const u = x / w, v = y / h, q = 1 / (g * u + k * v + 1);
    const X = (a * u + c * v + x0) * q, Y = (b * u + d * v + y0) * q;
    return { X, Y, m: [(a - X * g) * q / w, (b - Y * g) * q / w, (c - X * k) * q / h, (d - Y * k) * q / h] };
  };
}
// Углы лицевой стороны и её отражения на картинке сцены (доли ширины и высоты): посчитаны Blender вместе с рендером, 3d/plate_scene.py.
export const SCENE = {
  face: [[.21296, .34115], [.80802, .36511], [.80457, .6257], [.21309, .58334]],
  mirror: [[.21884, .88554], [.80124, .94998], [.8037, .70051], [.21384, .65295]],
};

(() => {
  // site/js/core.js
  var LETTERS = "\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0423\u0425";
  var LATIN_TO_CYR = { A: "\u0410", B: "\u0412", E: "\u0415", K: "\u041A", M: "\u041C", H: "\u041D", O: "\u041E", P: "\u0420", C: "\u0421", T: "\u0422", Y: "\u0423", X: "\u0425" };
  var RULES = {
    firstTenMax: 10,
    // «первая десятка» = 001–010
    mirrorIncludesSame: false,
    // 777 не считается зеркальным (оно в «одинаковых цифрах»)
    sameLetters: "all3"
    // 'all3' — все три буквы равны; 'last2' — две последние
  };
  var REGIONS = {
    msk: { name: "\u041C\u043E\u0441\u043A\u0432\u0430", codes: ["77", "97", "99", "177", "197", "199", "777", "797", "799", "977", "997"] },
    mo: { name: "\u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B.", codes: ["50", "90", "150", "190", "250", "550", "750", "790"] }
  };
  var OTHER_REGIONS = {
    "78": "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433",
    "98": "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433",
    "178": "\u0421\u0430\u043D\u043A\u0442-\u041F\u0435\u0442\u0435\u0440\u0431\u0443\u0440\u0433",
    "23": "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u0441\u043A\u0438\u0439 \u043A\u0440\u0430\u0439",
    "93": "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u0441\u043A\u0438\u0439 \u043A\u0440\u0430\u0439",
    "123": "\u041A\u0440\u0430\u0441\u043D\u043E\u0434\u0430\u0440\u0441\u043A\u0438\u0439 \u043A\u0440\u0430\u0439",
    "16": "\u0422\u0430\u0442\u0430\u0440\u0441\u0442\u0430\u043D",
    "116": "\u0422\u0430\u0442\u0430\u0440\u0441\u0442\u0430\u043D",
    "61": "\u0420\u043E\u0441\u0442\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B.",
    "161": "\u0420\u043E\u0441\u0442\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B.",
    "66": "\u0421\u0432\u0435\u0440\u0434\u043B\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B.",
    "96": "\u0421\u0432\u0435\u0440\u0434\u043B\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B.",
    "196": "\u0421\u0432\u0435\u0440\u0434\u043B\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B."
  };
  function regionGroup(code) {
    if (REGIONS.msk.codes.includes(code)) return "msk";
    if (REGIONS.mo.codes.includes(code)) return "mo";
    return "other";
  }
  function regionName(code) {
    const g = regionGroup(code);
    return g === "other" ? OTHER_REGIONS[code] || "\u0420\u0435\u0433\u0438\u043E\u043D " + code : REGIONS[g].name;
  }
  function toPlateLetter(ch) {
    const u = String(ch || "").toUpperCase();
    if (LETTERS.includes(u)) return u;
    return LATIN_TO_CYR[u] || "";
  }
  var BY_SOUND = { N: "\u041D", R: "\u0420", S: "\u0421", U: "\u0423", V: "\u0412" };
  var BY_KEY = { F: "\u0410", D: "\u0412", J: "\u041E", "[": "\u0425", "{": "\u0425" };
  function readLetter(ch) {
    const u = String(ch || "").toUpperCase();
    if (u === "0") return { letter: "\u041E", guessed: false };
    if (u === "\u0401") return { letter: "\u0415", guessed: false };
    const exact = toPlateLetter(u);
    return { letter: exact || BY_SOUND[u] || BY_KEY[u] || "", guessed: !exact };
  }
  var readDigit = (ch) => /^\d$/.test(ch) ? ch : /^[OoОо]$/.test(ch) ? "0" : "";
  function parsePlate(input) {
    const s = [...String(input || "").replace(/[\s\-_|]/g, "")].map((c) => /\d/.test(c) ? c : toPlateLetter(c) || "?").join("");
    const m = /^([А-Я])(\d{3})([А-Я]{2})(\d{2,3})$/.exec(s);
    if (!m || !LETTERS.includes(m[1]) || ![...m[3]].every((c) => LETTERS.includes(c))) return null;
    if (m[2] === "000") return null;
    return { l1: m[1], d: m[2], l23: m[3], region: m[4] };
  }
  var plateKey = (p) => p.l1 + p.d + p.l23 + p.region;
  function categories(p) {
    const [a, b, c] = [...p.d].map(Number);
    const n = a * 100 + b * 10 + c;
    const same = a === b && b === c;
    const letters = p.l1 + p.l23;
    return {
      sameDigits: same,
      mirror: a === c && (RULES.mirrorIncludesSame || a !== b),
      ascending: b === a + 1 && c === b + 1,
      // «ровные» по ТЗ: 123, 456
      firstTen: n >= 1 && n <= RULES.firstTenMax,
      sameLetters: RULES.sameLetters === "last2" ? letters[1] === letters[2] : letters[0] === letters[1] && letters[1] === letters[2]
    };
  }
  var CATEGORY_LABELS = {
    sameDigits: "\u041E\u0434\u0438\u043D\u0430\u043A\u043E\u0432\u044B\u0435 \u0446\u0438\u0444\u0440\u044B",
    firstTen: "\u041F\u0435\u0440\u0432\u0430\u044F \u0434\u0435\u0441\u044F\u0442\u043A\u0430",
    ascending: "\u0420\u043E\u0432\u043D\u044B\u0435",
    mirror: "\u0417\u0435\u0440\u043A\u0430\u043B\u044C\u043D\u044B\u0435",
    sameLetters: "\u041E\u0434\u0438\u043D\u0430\u043A\u043E\u0432\u044B\u0435 \u0431\u0443\u043A\u0432\u044B"
  };
  var DIGIT_PATTERNS = ["sameDigits", "firstTen", "ascending", "mirror"];
  function matchesTemplate(p, tpl2) {
    const chars = [p.l1, ...p.d, ...p.l23];
    for (let i = 0; i < 6; i++) if (tpl2.cells[i] && tpl2.cells[i] !== chars[i]) return false;
    if (tpl2.region && (tpl2.region.length < 2 ? !p.region.startsWith(tpl2.region) : p.region !== tpl2.region)) return false;
    return true;
  }
  function matchesFilter(item, f2) {
    const p = item.plate;
    if (f2.template && !matchesTemplate(p, f2.template)) return false;
    const cat = item.cat;
    if (f2.patterns?.length && !f2.patterns.some((k) => cat[k])) return false;
    if (f2.sameLetters && !cat.sameLetters) return false;
    if (f2.region && f2.region !== "all" && regionGroup(p.region) !== f2.region) return false;
    if (f2.min != null && item.price < f2.min) return false;
    if (f2.max != null && item.price > f2.max) return false;
    return true;
  }
  var SORTS = {
    priority: (a, b) => b.priority - a.priority || a.price - b.price,
    cheap: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price
  };
  var DEFAULT_SETTINGS = {
    markup: { type: "pct", value: 15 },
    round: 1e3,
    rules: [
      { key: "firstTen", type: "pct", value: null },
      { key: "sameDigits", type: "pct", value: null },
      { key: "sameLetters", type: "pct", value: null },
      { key: "mirror", type: "pct", value: null },
      { key: "ascending", type: "pct", value: null },
      { key: "msk", type: "pct", value: null },
      { key: "mo", type: "pct", value: null }
    ]
  };
  var RULE_LABELS = { ...CATEGORY_LABELS, msk: "\u0420\u0435\u0433\u0438\u043E\u043D: \u041C\u043E\u0441\u043A\u0432\u0430", mo: "\u0420\u0435\u0433\u0438\u043E\u043D: \u041C\u043E\u0441\u043A\u043E\u0432\u0441\u043A\u0430\u044F \u043E\u0431\u043B." };
  function applyMarkup(src, m) {
    return m.type === "fix" ? src + m.value : src * (1 + m.value / 100);
  }
  function markupFor(item, settings) {
    if (item.markup && Number.isFinite(item.markup.value)) return { ...item.markup, from: "item" };
    const g = regionGroup(item.plate.region);
    for (const r of settings.rules) {
      if (!Number.isFinite(r.value)) continue;
      if (item.cat[r.key] || r.key === g) return { type: r.type, value: r.value, from: r.key };
    }
    return { ...settings.markup, from: "global" };
  }
  function finalPrice(item, settings) {
    const m = markupFor(item, settings);
    const step = Math.max(1, settings.round | 0);
    const raw = Math.round(applyMarkup(item.src, m) * 1e6) / 1e6;
    return Math.max(0, Math.ceil(raw / step) * step);
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = s + 1831565813 >>> 0;
      let t = s;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var OTHER_CODES = Object.keys(OTHER_REGIONS);
  function pick(r, arr) {
    return arr[Math.floor(r() * arr.length)];
  }
  function makeDigits(r, kind) {
    const d = () => Math.floor(r() * 10);
    switch (kind) {
      case "same": {
        const x = pick(r, [7, 7, 7, 1, 1, 5, 9, 2, 3, 4, 6, 8]);
        return `${x}${x}${x}`;
      }
      case "ten":
        return String(1 + Math.floor(r() * RULES.firstTenMax)).padStart(3, "0");
      case "mirror": {
        let a, b;
        do {
          a = d();
          b = d();
        } while (a === b || a === 0 && b === 0);
        return `${a}${b}${a}`;
      }
      case "asc": {
        const a = Math.floor(r() * 8);
        return `${a}${a + 1}${a + 2}`;
      }
      case "round":
        return `${1 + Math.floor(r() * 9)}00`;
      default: {
        let s;
        do {
          s = `${d()}${d()}${d()}`;
        } while (s === "000");
        return s;
      }
    }
  }
  function demoSourcePrice(r, p, cat) {
    let base;
    if (cat.firstTen) base = 38e4 + r() * 9e5;
    else if (cat.sameDigits) base = 22e4 + r() * 65e4;
    else if (cat.mirror) base = 55e3 + r() * 12e4;
    else if (cat.ascending) base = 5e4 + r() * 11e4;
    else if (/^[1-9]00$/.test(p.d)) base = 65e3 + r() * 14e4;
    else base = 14e3 + r() * 3e4;
    if (cat.sameLetters) base *= 1.8 + r();
    const g = regionGroup(p.region);
    base *= g === "msk" ? 1 : g === "mo" ? 0.6 : 0.4;
    return Math.max(8e3, Math.round(base / 500) * 500);
  }
  function makeDemoPlate(r, used) {
    const kinds = ["same", "same", "ten", "mirror", "mirror", "asc", "round", "plain", "plain", "plain"];
    for (; ; ) {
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
  function buildItem(id, plate, src) {
    return { id, plate, key: plateKey(plate), cat: categories(plate), src, markup: null, priority: 0, top: false, visible: true, status: "active" };
  }
  var SHOWCASE = ["\u0425777\u0425\u042577", "\u041C777\u041C\u041C77", "\u0415777\u041A\u042577", "\u0410777\u0412\u042177", "\u041E001\u041E\u041E77", "\u0421121\u0421\u042177", "\u0410123\u0410\u041077", "\u0412555\u0412\u041250", "\u0422777\u0422\u0422777", "\u041A007\u041A\u041A99"];
  function generateDemo(count = 300, seed = 20261221) {
    const r = rng(seed);
    const used = /* @__PURE__ */ new Set();
    const items2 = [];
    for (const s of SHOWCASE) {
      const p = parsePlate(s);
      used.add(plateKey(p));
      items2.push(buildItem(items2.length + 1, p, demoSourcePrice(r, p, categories(p))));
    }
    while (items2.length < count) {
      const p = makeDemoPlate(r, used);
      items2.push(buildItem(items2.length + 1, p, demoSourcePrice(r, p, categories(p))));
    }
    const byValue = [...items2].sort((a, b) => b.src - a.src);
    byValue.slice(0, 10).forEach((it, i) => {
      it.top = true;
      it.priority = 100 - i * 5;
    });
    byValue.slice(10, 30).forEach((it) => {
      it.priority = 40;
    });
    return { items: items2, nextId: count + 1, seed };
  }
  function formatRub(n) {
    return n.toLocaleString("ru-RU").replace(/\u00a0/g, "\u2009") + "\xA0\u20BD";
  }

  // site/js/plate.js
  var CYR_TO_LAT = { \u0410: "A", \u0412: "B", \u0415: "E", \u041A: "K", \u041C: "M", \u041D: "H", \u041E: "O", \u0420: "P", \u0421: "C", \u0422: "T", \u0423: "Y", \u0425: "X" };
  var GLYPH_W = { A: 0.588, B: 0.554, E: 0.494, K: 0.55, M: 0.757, H: 0.617, O: 0.603, P: 0.562, C: 0.569, T: 0.533, Y: 0.535, X: 0.556, R: 0.543, U: 0.567, S: 0.53 };
  var RUS_W = { R: 0.553, U: 0.572, S: 0.539 };
  var CAP = 0.711;
  var DIGIT_H = 0.731;
  var PLATE = {
    w: 520,
    h: 112,
    frameInset: 4,
    frameStroke: 2,
    divider: 388,
    baseline: 94,
    digitCap: 76,
    letterCap: 58,
    regionBaseline: 70,
    regionCap: 52,
    rusY: 86,
    rusCap: 16,
    flagW: 27,
    flagH: 16
  };
  var width = (ch, size) => (/\d/.test(ch) ? 0.5 : GLYPH_W[ch] ?? 0.55) * size;
  var fsDigit = PLATE.digitCap / DIGIT_H;
  var fsLetter = PLATE.letterCap / CAP;
  function mainSlots(chars) {
    const sizes = chars.map((c, i) => i >= 1 && i <= 3 ? fsDigit : fsLetter);
    const widths = chars.map((c, i) => width(c, sizes[i]));
    const left = PLATE.frameInset + PLATE.frameStroke, right = PLATE.divider;
    const gap = (right - left - widths.reduce((a, b) => a + b, 0)) / (chars.length + 1);
    let x = left + gap;
    return widths.map((w, i) => {
      const c = x + w / 2;
      x += w + gap;
      return { cx: c, size: sizes[i], w };
    });
  }
  var templateSlots = (cells2) => mainSlots(cells2.map((c, i) => i >= 1 && i <= 3 ? "0" : c === "\u041C" ? "M" : "A"));
  var REGION_CX = (PLATE.divider + PLATE.w - PLATE.frameInset - PLATE.frameStroke) / 2;
  var defsReady = false;
  function ensurePlateDefs(doc = document) {
    if (defsReady || doc.getElementById("plate-defs")) return;
    defsReady = true;
    const wrap = doc.createElement("div");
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
  var esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function shell(inner, { label, cls = "" }) {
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
  function rusLayout() {
    const P = PLATE, size = P.rusCap / CAP;
    const rusW = ["R", "U", "S"].reduce((a, c) => a + RUS_W[c] * size, 0) + 1.2;
    const x = REGION_CX - (rusW + 4 + P.flagW) / 2;
    return { size, x, baseline: P.rusY + P.rusCap / 2, fx: x + rusW + 4, fy: P.rusY - P.flagH / 2 };
  }
  function regionLayout(region) {
    const size = PLATE.regionCap / DIGIT_H, gap = 3, w = width("0", size);
    const x0 = REGION_CX - (region.length * w + gap * (region.length - 1)) / 2;
    return { size, gap, x: [...region].map((_, i) => x0 + i * (w + gap)) };
  }
  var toGlyphs = (p) => [p.l1, ...p.d, ...p.l23].map((c) => CYR_TO_LAT[c] || c);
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
  function plateSVG(plate, opts = {}) {
    const chars = toGlyphs(plate);
    const slots = mainSlots(chars);
    const glyphs = chars.map((c, i) => `<text x="${slots[i].cx.toFixed(2)}" y="${PLATE.baseline}" font-size="${slots[i].size.toFixed(2)}" text-anchor="middle" class="plate-font">${esc(c)}</text>`).join("");
    const label = opts.label ?? `${plate.l1} ${plate.d} ${plate.l23} ${plate.region}`;
    return shell(glyphs + regionText(plate.region), { label, cls: opts.cls });
  }
  function logoPlateSVG(opts = {}) {
    const P = PLATE;
    return `<svg class="plate-logo ${opts.cls || ""}" viewBox="0 0 ${P.w} ${P.h}" role="img" aria-label="${esc(opts.label ?? "\u041B\u043E\u0433\u043E\u0442\u0438\u043F")}" xmlns="http://www.w3.org/2000/svg">
<rect x="1.5" y="1.5" width="${P.w - 3}" height="${P.h - 3}" rx="16" fill="#fff" stroke="#101317" stroke-opacity=".35" stroke-width="3"/>
<rect x="13" y="13" width="${P.w - 26}" height="${P.h - 26}" rx="9" fill="none" stroke="#101317" stroke-width="7"/>
<rect x="${P.divider - 3.5}" y="13" width="7" height="${P.h - 26}" fill="#101317"/>
<text x="${REGION_CX - 46}" y="89" class="plate-rus" font-size="20" fill="#101317">RUS</text>
<rect x="${REGION_CX}" y="70" width="40" height="7" fill="#fff" stroke="#101317" stroke-width="1.5"/>
<rect x="${REGION_CX}" y="77" width="40" height="7" fill="#0033a0"/>
<rect x="${REGION_CX}" y="84" width="40" height="7" fill="#d52b1e"/>
</svg>`;
  }
  var at = (place, x, y, inner) => `<g transform="${place(x, y)}">${inner}</g>`;
  var sceneMarksSVG = (place) => `<svg>${at(place, REGION_CX, PLATE.rusY, flag())}</svg>`;
  function sceneMirrorSVG(cells2, region, place) {
    const slots = templateSlots(cells2);
    const main = cells2.map((c, i) => {
      if (!c) return "";
      const { cx, size } = slots[i];
      return at(place, cx, PLATE.baseline - size * CAP / 2, `<text x="${cx.toFixed(2)}" y="${PLATE.baseline}" font-size="${size.toFixed(2)}" text-anchor="middle" class="plate-font">${esc(CYR_TO_LAT[c] || c)}</text>`);
    }).join("");
    return `<svg>${main}${region ? at(place, REGION_CX, PLATE.regionBaseline - PLATE.regionCap / 2, regionText(region)) : ""}${at(place, REGION_CX, PLATE.rusY, flag())}</svg>`;
  }
  function platePerspective([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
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
  var SCENE = {
    face: [[0.21296, 0.34115], [0.80802, 0.36511], [0.80457, 0.6257], [0.21309, 0.58334]],
    mirror: [[0.21884, 0.88554], [0.80124, 0.94998], [0.8037, 0.70051], [0.21384, 0.65295]]
  };

  // site/js/store.js
  var KEY = "plates-demo-v2";
  function fresh() {
    const demo = generateDemo();
    return {
      v: 2,
      settings: structuredClone(DEFAULT_SETTINGS),
      items: demo.items,
      nextId: demo.nextId,
      imports: [{ at: Date.now() - 6 * 36e5, added: demo.items.length, updated: 0, sold: 0, duplicates: 0, first: true }]
    };
  }
  function valid(s) {
    return s && s.v === 2 && Array.isArray(s.items) && s.items.length > 0 && s.settings?.markup && Array.isArray(s.settings.rules);
  }
  function migrate(s) {
    const keys = new Set(DEFAULT_SETTINGS.rules.map((r) => r.key));
    const rules = s.settings.rules.filter((r) => keys.has(r.key));
    let changed = rules.length !== s.settings.rules.length;
    s.settings.rules = rules;
    for (const it of s.items) {
      const cat = categories(it.plate);
      if (JSON.stringify(cat) !== JSON.stringify(it.cat)) {
        it.cat = cat;
        changed = true;
      }
    }
    return changed;
  }
  function load() {
    try {
      const s2 = JSON.parse(localStorage.getItem(KEY));
      if (valid(s2)) {
        if (migrate(s2)) save(s2);
        return s2;
      }
    } catch {
    }
    const s = fresh();
    save(s);
    return s;
  }
  function save(state2) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state2));
    } catch {
    }
  }
  function storefrontItems(state2) {
    return state2.items.filter((it) => it.status === "active" && it.visible).map((it) => ({ ...it, price: finalPrice(it, state2.settings) }));
  }
  function onExternalChange(cb) {
    addEventListener("storage", (e) => {
      if (e.key === KEY) cb(load());
    });
  }

  // site/js/app.js
  var $ = (s, el = document) => el.querySelector(s);
  var PAGE = 20;
  var CHIP_KEYS = [...DIGIT_PATTERNS, "sameLetters"];
  var TOUCH = matchMedia("(pointer: coarse)").matches;
  var MOBILE = matchMedia("(max-width: 720px)");
  var state = load();
  var items = storefrontItems(state);
  var shown = PAGE;
  var current = [];
  var f = { cells: ["", "", "", "", "", ""], region: "", patterns: [], sameLetters: false, group: "all", budget: "", min: null, max: null, sort: "priority" };
  var plural = (n, [one, few, many]) => {
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  };
  var nPlates = (n) => `${n} ${plural(n, ["\u043D\u043E\u043C\u0435\u0440", "\u043D\u043E\u043C\u0435\u0440\u0430", "\u043D\u043E\u043C\u0435\u0440\u043E\u0432"])}`;
  var plateText = (p) => `${p.l1} ${p.d} ${p.l23} ${p.region}`;
  var tpl = $("#tpl");
  var hint = $("#tpl-hint");
  var HINT_DEFAULT = TOUCH ? "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043D\u0430 \u043A\u043B\u0435\u0442\u043A\u0443, \u0447\u0442\u043E\u0431\u044B \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0441\u0438\u043C\u0432\u043E\u043B." : hint.textContent;
  hint.textContent = HINT_DEFAULT;
  var cells = [];
  var SLOT_NAMES = ["\u041F\u0435\u0440\u0432\u0430\u044F \u0431\u0443\u043A\u0432\u0430", "\u041F\u0435\u0440\u0432\u0430\u044F \u0446\u0438\u0444\u0440\u0430", "\u0412\u0442\u043E\u0440\u0430\u044F \u0446\u0438\u0444\u0440\u0430", "\u0422\u0440\u0435\u0442\u044C\u044F \u0446\u0438\u0444\u0440\u0430", "\u0412\u0442\u043E\u0440\u0430\u044F \u0431\u0443\u043A\u0432\u0430", "\u0422\u0440\u0435\u0442\u044C\u044F \u0431\u0443\u043A\u0432\u0430", "\u0420\u0435\u0433\u0438\u043E\u043D"];
  function layoutCells() {
    const slots = templateSlots(f.cells);
    const place = (inp, cx, w, cy, h, fs) => {
      inp.mm = { cx, cy, w, h };
      inp.style.setProperty("--fs", fs.toFixed(2));
    };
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
      const inp = document.createElement("input");
      Object.assign(inp, { type: "text", autocomplete: "off", spellcheck: false, placeholder: digit ? "0" : "\u0410" });
      inp.setAttribute("aria-label", SLOT_NAMES[i]);
      inp.setAttribute("autocorrect", "off");
      inp.setAttribute("autocapitalize", "characters");
      inp.setAttribute("inputmode", TOUCH ? "none" : digit ? "numeric" : "text");
      inp.setAttribute("enterkeyhint", "next");
      inp.dataset.kind = digit ? "digit" : "letter";
      tpl.append(inp);
      cells.push(inp);
    }
    const reg = document.createElement("input");
    Object.assign(reg, { type: "text", autocomplete: "off", placeholder: "77", maxLength: 3 });
    reg.setAttribute("aria-label", SLOT_NAMES[6]);
    reg.setAttribute("inputmode", TOUCH ? "none" : "numeric");
    reg.setAttribute("enterkeyhint", "search");
    reg.dataset.kind = "region";
    tpl.append(reg);
    cells.push(reg);
    cells.forEach((inp, i) => wireCell(inp, i));
    placeOnScene();
    new ResizeObserver(placeOnScene).observe(sceneImg);
  }
  var sceneBox = $("#scene");
  var sceneImg = $(".scene-img");
  var mirror = $("#tpl-mirror");
  function placeOnScene() {
    const W = sceneImg.offsetWidth, H = sceneImg.offsetHeight, L = sceneImg.offsetLeft, T = sceneImg.offsetTop;
    if (!W) return;
    layoutCells();
    const px = (quad) => quad.map(([x, y]) => [L + x * W, T + y * H]);
    const face = px(SCENE.face), at2 = platePerspective(face);
    const xs = face.map((p) => p[0]), ys = face.map((p) => p[1]);
    const left = Math.min(...xs), top = Math.min(...ys), width2 = Math.max(...xs) - left, u = width2 / PLATE.w;
    Object.assign(tpl.style, { left: `${left}px`, top: `${top}px`, width: `${width2}px`, height: `${Math.max(...ys) - top}px` });
    tpl.style.setProperty("--mm", `${u}px`);
    for (const inp of cells) {
      const { cx, cy, w, h } = inp.mm, { X, Y, m } = at2(cx, cy);
      Object.assign(inp.style, {
        width: `${w * u}px`,
        height: `${h * u}px`,
        left: `${X - left - w * u / 2}px`,
        top: `${Y - top - h * u / 2}px`,
        transform: `matrix(${m.map((n) => (n / u).toFixed(5)).join(",")},0,0)`
      });
    }
    const svgMatrix = (persp) => (x, y) => {
      const { X, Y, m } = persp(x, y);
      return `matrix(${[...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y].map((n) => n.toFixed(4)).join(" ")})`;
    };
    $("#tpl-marks").innerHTML = sceneMarksSVG(svgMatrix(at2));
    mirror.innerHTML = sceneMirrorSVG(f.cells, f.region, svgMatrix(platePerspective(px(SCENE.mirror))));
  }
  function say(msg, isWarn) {
    hint.textContent = msg;
    hint.classList.toggle("warn", isWarn);
    clearTimeout(say.t);
    say.t = setTimeout(() => {
      hint.textContent = HINT_DEFAULT;
      hint.classList.remove("warn");
    }, 3200);
  }
  var warn = (msg) => say(msg, true);
  var accept = (kind, ch) => kind === "letter" ? readLetter(ch).letter : readDigit(ch);
  function tellGuess(ch) {
    const g = readLetter(ch);
    if (g.letter && g.guessed) say(`\xAB${ch.toUpperCase()}\xBB \u2014 \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u043B\u0438 \u0440\u0443\u0441\u0441\u043A\u0443\u044E \xAB${g.letter}\xBB`, false);
  }
  function distribute(text, from) {
    const chars = [...text].filter((c) => /\S/.test(c) && !/[-_|]/.test(c));
    let i = from;
    for (const ch of chars) {
      if (i < 6) {
        const v = accept(cells[i].dataset.kind, ch);
        if (!v) {
          warn(`\xAB${ch}\xBB \u043D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u043A\u043B\u0435\u0442\u043A\u0438 \u043D\u043E\u043C\u0435\u0440\u0430`);
          break;
        }
        cells[i].value = v;
        i++;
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
    inp.addEventListener("input", () => {
      if (kind === "region") {
        const v2 = inp.value.replace(/\D/g, "").slice(0, 3);
        if (v2 !== inp.value) warn("\u0412 \u043A\u043E\u0434\u0435 \u0440\u0435\u0433\u0438\u043E\u043D\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0446\u0438\u0444\u0440\u044B");
        inp.value = v2;
        return syncCells();
      }
      const raw = inp.value;
      if (!raw) return syncCells();
      if (raw.length > 2) return distribute(raw, i);
      const ch = raw.slice(-1);
      const v = accept(kind, ch);
      if (!v) {
        inp.value = raw.length > 1 ? accept(kind, raw[0]) : "";
        warn(kind === "letter" ? `\u0412 \u043D\u043E\u043C\u0435\u0440\u0430\u0445 \u043D\u0435\u0442 \u0431\u0443\u043A\u0432\u044B \xAB${ch.toUpperCase()}\xBB. \u041C\u043E\u0436\u043D\u043E: \u0410 \u0412 \u0415 \u041A \u041C \u041D \u041E \u0420 \u0421 \u0422 \u0423 \u0425` : "\u0417\u0434\u0435\u0441\u044C \u043D\u0443\u0436\u043D\u0430 \u0446\u0438\u0444\u0440\u0430");
        return syncCells();
      }
      inp.value = v;
      if (kind === "letter") tellGuess(ch);
      syncCells();
      focusCell(i + 1);
    });
    inp.addEventListener("paste", (e) => {
      const t = e.clipboardData?.getData("text") ?? "";
      if (t.length > 1) {
        e.preventDefault();
        kind === "region" ? (inp.value = t.replace(/\D/g, "").slice(0, 3), syncCells()) : distribute(t, i);
      }
    });
    inp.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape" && !picker.hidden) {
        e.preventDefault();
        return closePicker();
      }
      if (e.key !== "Shift") closePicker();
      if (e.key === "Backspace" && !inp.value && i > 0) {
        e.preventDefault();
        cells[i - 1].value = "";
        focusCell(i - 1);
        syncCells();
      } else if (e.key === "ArrowLeft" && inp.selectionStart === 0 && i > 0) {
        e.preventDefault();
        focusCell(i - 1);
      } else if (e.key === "ArrowRight" && inp.selectionEnd === inp.value.length && i < 6) {
        e.preventDefault();
        focusCell(i + 1);
      }
    });
    inp.addEventListener("focus", () => {
      if (TOUCH) openKeypad(i);
      else inp.select();
    });
    inp.addEventListener("blur", closePicker);
    inp.addEventListener("click", () => {
      if (!TOUCH) openPicker(i);
    });
  }
  var picker = $("#picker");
  var pickIndex = -1;
  function openPicker(i) {
    const kind = cells[i].dataset.kind, letters = kind === "letter";
    const keys = [...letters ? LETTERS : "1234567890"];
    pickIndex = i;
    picker.className = `picker ${letters ? "letters" : "digits"}`;
    picker.innerHTML = keys.map((k) => `<button type="button" tabindex="-1" data-k="${k}"${kind !== "region" && cells[i].value === k ? ' class="on"' : ""}>${k}</button>`).join("") + `<button type="button" tabindex="-1" data-k="*" class="any">${kind === "region" ? "\u041B\u044E\u0431\u043E\u0439 \u0440\u0435\u0433\u0438\u043E\u043D" : letters ? "\u041B\u044E\u0431\u0430\u044F \u0431\u0443\u043A\u0432\u0430" : "\u041B\u044E\u0431\u0430\u044F \u0446\u0438\u0444\u0440\u0430"}</button>`;
    picker.hidden = false;
    const c = cells[i].getBoundingClientRect(), t = tpl.getBoundingClientRect(), b = form.getBoundingClientRect();
    const w = picker.offsetWidth, x = Math.min(innerWidth - w - 12, Math.max(12, (c.left + c.right) / 2 - w / 2));
    picker.style.left = `${x - b.left}px`;
    picker.style.top = `${t.bottom - b.top + 6}px`;
    picker.style.setProperty("--nib", `${(c.left + c.right) / 2 - x}px`);
  }
  function closePicker() {
    picker.hidden = true;
    pickIndex = -1;
  }
  picker.addEventListener("pointerdown", (e) => e.preventDefault());
  picker.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (!b || pickIndex < 0) return;
    const i = pickIndex, inp = cells[i], k = b.dataset.k, region = inp.dataset.kind === "region";
    if (k === "*") inp.value = "";
    else inp.value = region ? inp.value.length < 3 ? inp.value + k : k : k;
    syncCells();
    if (region) {
      if (k === "*" || inp.value.length === 3) closePicker();
      return;
    }
    focusCell(i + 1);
    openPicker(i + 1);
  });
  function syncCells() {
    f.cells = cells.slice(0, 6).map((c) => c.value);
    f.region = cells[6].value;
    placeOnScene();
    apply();
  }
  var kp = $("#kp");
  var kpKeys = $("#kp-keys");
  var kpIndex = -1;
  function kpLayout(i) {
    const kind = cells[i].dataset.kind;
    if (kind === "letter") return { cls: "", keys: [...LETTERS].map((k) => ({ k })).concat([{ k: "*", label: "\u041B\u044E\u0431\u0430\u044F", fn: 1, wide: 1 }, { k: "\u232B", label: "\u232B \u0421\u0442\u0435\u0440\u0435\u0442\u044C", fn: 1, wide: 1 }]) };
    const digits = "1234567890".split("").map((k) => ({ k }));
    const tail = kind === "region" ? [{ k: "\u232B", label: "\u232B \u0421\u0442\u0435\u0440\u0435\u0442\u044C", fn: 1, wide: 1 }, { k: "clear", label: "\u041B\u044E\u0431\u043E\u0439 \u0440\u0435\u0433\u0438\u043E\u043D", fn: 1, wide: 1 }, { k: "done", label: "\u0413\u043E\u0442\u043E\u0432\u043E", fn: 1, wide1: 1 }] : [{ k: "*", label: "\u041B\u044E\u0431\u0430\u044F", fn: 1, wide: 1 }, { k: "\u232B", label: "\u232B \u0421\u0442\u0435\u0440\u0435\u0442\u044C", fn: 1, wide: 1 }, { k: "done", label: "\u0413\u043E\u0442\u043E\u0432\u043E", fn: 1, wide1: 1 }];
    return { cls: "digits", keys: digits.concat(tail) };
  }
  function openKeypad(i) {
    if (kpIndex !== i || kp.hidden) {
      const { cls, keys } = kpLayout(i);
      kpKeys.className = `kp-keys ${cls}`;
      kpKeys.innerHTML = keys.map((x) => `<button type="button" data-k="${x.k}" class="${x.fn ? "fn" : ""} ${x.wide ? "wide" : ""} ${x.wide1 ? "wide1" : ""}" aria-label="${x.label || x.k}">${x.label || x.k}</button>`).join("");
    }
    kpIndex = i;
    kp.hidden = false;
    document.body.classList.add("kp-open");
    $("#kp-slot").textContent = SLOT_NAMES[i];
    updateKpCount();
    const r = tpl.getBoundingClientRect();
    const free = innerHeight - kp.offsetHeight;
    const top = $(".top");
    const head = getComputedStyle(top).position === "sticky" ? top.getBoundingClientRect().bottom : 0;
    if (r.bottom > free - 12 || r.top < head + 4) scrollBy({ top: r.top - Math.max(head + 8, (free - r.height) / 2), behavior: "smooth" });
  }
  function closeKeypad() {
    if (kp.hidden) return;
    kp.hidden = true;
    kpIndex = -1;
    document.body.classList.remove("kp-open");
    document.activeElement?.blur?.();
  }
  function updateKpCount() {
    $("#kp-done").textContent = current.length ? `\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C ${current.length}` : "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435\u0442";
  }
  kp.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) e.preventDefault();
  });
  kpKeys.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (!b || kpIndex < 0) return;
    const i = kpIndex, inp = cells[i], k = b.dataset.k;
    if (k === "done") {
      closeKeypad();
      return;
    }
    if (k === "\u232B") {
      if (inp.value) {
        inp.value = inp.dataset.kind === "region" ? inp.value.slice(0, -1) : "";
        return syncCells();
      }
      if (i > 0) {
        cells[i - 1].value = "";
        syncCells();
        focusCell(i - 1);
      }
      return;
    }
    if (k === "*" || k === "clear") {
      inp.value = "";
      syncCells();
      if (i < 6) focusCell(i + 1);
      return;
    }
    if (inp.dataset.kind === "region") {
      if (inp.value.length < 3) inp.value += k;
      return syncCells();
    }
    inp.value = k;
    syncCells();
    focusCell(i + 1);
  });
  $("#kp-done").addEventListener("click", () => {
    closeKeypad();
    $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!kp.hidden && !e.target.closest("#kp, #tpl")) closeKeypad();
  });
  tpl.addEventListener("click", (e) => {
    if (e.target.closest("input")) return;
    const dist = (c) => {
      const r = c.getBoundingClientRect();
      return Math.max(r.left - e.clientX, 0, e.clientX - r.right);
    };
    let best = 0;
    cells.forEach((c, i) => {
      if (dist(c) < dist(cells[best])) best = i;
    });
    focusCell(best);
  });
  var form = $("#filter-form");
  var chipsBox = $("#chips");
  var selects = $("#selects");
  var selectsHome = selects.parentElement;
  var fltDlg = $("#flt-dlg");
  function buildChips() {
    for (const k of CHIP_KEYS) {
      const lab = document.createElement("label");
      lab.className = "chip";
      lab.innerHTML = `<input type="checkbox" name="p" value="${k}"><span>${CATEGORY_LABELS[k]}<small data-n="${k}"></small></span>`;
      chipsBox.append(lab);
    }
  }
  function readControls() {
    const checked = [...chipsBox.querySelectorAll("input:checked")].map((x) => x.value);
    f.patterns = checked.filter((k) => DIGIT_PATTERNS.includes(k));
    f.sameLetters = checked.includes("sameLetters");
    f.group = $("#f-region").value;
    f.budget = $("#f-budget").value;
    f.sort = $("#f-sort").value;
    $("#budget-custom").hidden = f.budget !== "custom";
    const num = (s) => {
      const v = parseInt(String(s).replace(/\D/g, ""), 10);
      return Number.isFinite(v) ? v : null;
    };
    if (f.budget === "custom") {
      f.min = num($("#f-min").value);
      f.max = num($("#f-max").value);
    } else if (f.budget) {
      const [a, b] = f.budget.split("-");
      f.min = num(a);
      f.max = num(b);
    } else {
      f.min = f.max = null;
    }
  }
  var criteria = (extra = {}) => ({ template: { cells: f.cells, region: f.region }, patterns: f.patterns, sameLetters: f.sameLetters, region: f.group, min: f.min, max: f.max, ...extra });
  function openFilters() {
    $("#flt-body").append(selects);
    fltDlg.showModal();
  }
  fltDlg.addEventListener("close", () => {
    selectsHome.insertBefore(selects, $("#show-btn"));
  });
  $("#filters-btn").addEventListener("click", openFilters);
  $("#flt-apply").addEventListener("click", () => {
    fltDlg.close();
    $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#flt-clear").addEventListener("click", () => {
    $("#f-region").value = "all";
    $("#f-budget").value = "";
    $("#f-sort").value = "priority";
    $("#f-min").value = "";
    $("#f-max").value = "";
    apply();
  });
  selects.addEventListener("change", () => apply());
  selects.addEventListener("input", (e) => {
    if (e.target.matches("#f-min, #f-max")) apply();
  });
  chipsBox.addEventListener("change", () => apply());
  function writeURL() {
    const q = new URLSearchParams();
    if (f.cells.some(Boolean)) q.set("t", f.cells.map((c) => c || "_").join(""));
    if (f.region) q.set("r", f.region);
    const p = [...f.patterns, ...f.sameLetters ? ["sameLetters"] : []];
    if (p.length) q.set("p", p.join(","));
    if (f.group !== "all") q.set("g", f.group);
    if (f.budget === "custom") {
      q.set("b", "custom");
      if (f.min != null) q.set("min", f.min);
      if (f.max != null) q.set("max", f.max);
    } else if (f.budget) q.set("b", f.budget);
    if (f.sort !== "priority") q.set("s", f.sort);
    const s = q.toString();
    history.replaceState(null, "", s ? `?${s}${location.hash}` : location.pathname + location.hash);
  }
  function readURL() {
    const q = new URLSearchParams(location.search);
    const t = q.get("t");
    if (t) [...t].slice(0, 6).forEach((c, i) => {
      cells[i].value = c === "_" ? "" : accept(cells[i].dataset.kind, c);
    });
    cells[6].value = (q.get("r") || "").replace(/\D/g, "").slice(0, 3);
    const p = (q.get("p") || "").split(",");
    chipsBox.querySelectorAll("input").forEach((x) => {
      x.checked = p.includes(x.value);
    });
    const setSel = (id, v) => {
      const el = $(id);
      if ([...el.options].some((o) => o.value === v)) el.value = v;
    };
    setSel("#f-region", q.get("g") || "all");
    setSel("#f-budget", q.get("b") || "");
    setSel("#f-sort", q.get("s") || "priority");
    $("#f-min").value = q.get("min") || "";
    $("#f-max").value = q.get("max") || "";
    f.cells = cells.slice(0, 6).map((c) => c.value);
    f.region = cells[6].value;
    placeOnScene();
  }
  var list = $("#list");
  var moreBtn = $("#more-btn");
  var tagsHTML = (it) => CHIP_KEYS.filter((k) => it.cat[k]).map((k) => `<span class="tag">${CATEGORY_LABELS[k]}</span>`).join("");
  function rowHTML(it) {
    const reg = `${regionName(it.plate.region)}`;
    return `<article class="row" data-tilt>
    <div class="row-plate">${plateSVG(it.plate, { label: plateText(it.plate) })}</div>
    <div class="row-info"><div class="tags">${tagsHTML(it)}</div><span class="region">${reg}, \u043A\u043E\u0434 ${it.plate.region}</span></div>
    <div class="row-buy"><span class="price">${formatRub(it.price)}</span><span class="region">${reg}</span><span class="btn small" aria-hidden="true">\u041A\u0443\u043F\u0438\u0442\u044C</span></div>
    <button type="button" class="open" data-open="${it.id}" aria-label="${plateText(it.plate)}, ${formatRub(it.price)} \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435"></button>
  </article>`;
  }
  function cardHTML(it, rank) {
    return `<article class="card" data-tilt>
    <span class="rank">\u2116${rank}</span>
    ${plateSVG(it.plate, { label: plateText(it.plate) })}
    <div class="meta"><span class="price">${formatRub(it.price)}</span><span class="region">${regionName(it.plate.region)}</span></div>
    <button type="button" class="open" data-open="${it.id}" aria-label="\u2116${rank}: ${plateText(it.plate)}, ${formatRub(it.price)} \u2014 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u0435\u0435"></button>
  </article>`;
  }
  function apply({ keepPage = false } = {}) {
    readControls();
    writeURL();
    if (!keepPage) shown = PAGE;
    current = items.filter((it) => matchesFilter(it, criteria())).sort(SORTS[f.sort] || SORTS.priority);
    const n = current.length;
    $("#count").innerHTML = `\u041D\u0430\u0439\u0434\u0435\u043D\u043E <b>${n}</b> ${plural(n, ["\u043D\u043E\u043C\u0435\u0440", "\u043D\u043E\u043C\u0435\u0440\u0430", "\u043D\u043E\u043C\u0435\u0440\u043E\u0432"])}`;
    const label = n ? `\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C ${nPlates(n)}` : "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E";
    $("#show-btn").innerHTML = n ? `<span>\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C ${n}<span class="w"> ${plural(n, ["\u043D\u043E\u043C\u0435\u0440", "\u043D\u043E\u043C\u0435\u0440\u0430", "\u043D\u043E\u043C\u0435\u0440\u043E\u0432"])}</span></span>` : "\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E";
    $("#flt-apply").textContent = label;
    list.innerHTML = n ? current.slice(0, shown).map(rowHTML).join("") : `<div class="empty"><p>\u0422\u0430\u043A\u043E\u0433\u043E \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0435\u0439\u0447\u0430\u0441 \u043D\u0435\u0442 \u0432 \u043F\u0440\u043E\u0434\u0430\u0436\u0435. \u041F\u043E\u0434\u0431\u0435\u0440\u0451\u043C \u043F\u043E\u0434 \u0437\u0430\u043A\u0430\u0437 \u0438\u043B\u0438 \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u0435 \u043F\u0430\u0440\u0443 \u043A\u043B\u0435\u0442\u043E\u043A.</p><div class="acts"><button type="button" class="btn" data-lead-mode="pick">\u041F\u043E\u0434\u043E\u0431\u0440\u0430\u0442\u044C \u043F\u043E\u0434 \u0437\u0430\u043A\u0430\u0437</button><button type="button" class="btn ghost" data-reset>\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A</button></div></div>`;
    moreBtn.hidden = n <= shown;
    moreBtn.textContent = `\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0435\u0449\u0451 ${Math.min(PAGE, n - shown)}`;
    for (const k of CHIP_KEYS) {
      const el = chipsBox.querySelector(`[data-n="${k}"]`);
      const on = k === "sameLetters" ? f.sameLetters : f.patterns.includes(k);
      if (on) {
        el.textContent = "";
        continue;
      }
      const extra = k === "sameLetters" ? { sameLetters: true } : { patterns: [...f.patterns, k] };
      el.textContent = items.filter((it) => matchesFilter(it, criteria(extra))).length;
    }
    const active = (f.group !== "all") + !!f.budget + (f.sort !== "priority");
    $("#filters-badge").hidden = !active;
    $("#filters-badge").textContent = active;
    updateMini();
    if (!kp.hidden) updateKpCount();
  }
  function renderStats() {
    $("#stat-total").innerHTML = `<b>${items.length}</b>&nbsp;${plural(items.length, ["\u043D\u043E\u043C\u0435\u0440", "\u043D\u043E\u043C\u0435\u0440\u0430", "\u043D\u043E\u043C\u0435\u0440\u043E\u0432"])} \u0432 \u043F\u0440\u043E\u0434\u0430\u0436\u0435`;
  }
  function renderTop() {
    const top = items.filter((it) => it.top).sort((a, b) => b.priority - a.priority || b.price - a.price).slice(0, 10);
    $("#toprow").innerHTML = top.map((it, i) => cardHTML(it, i + 1)).join("");
    $("#top10").hidden = top.length === 0;
    renderBand(top[0] || items[0]);
  }
  function renderBand(it) {
    const svg = it ? plateSVG(it.plate, { label: "" }) : "";
    $("#band-plate").innerHTML = svg && `<div class="band-obj">${svg}<div class="band-refl">${svg}</div></div>`;
  }
  function updateMini() {
    const t = f.cells.map((c) => c || "\xB7");
    const parts = [];
    if (f.cells.some(Boolean) || f.region) parts.push(`<b>${t[0]}${t.slice(1, 4).join("")}${t[4]}${t[5]}</b> ${f.region || ""}`);
    const sel = [...f.patterns, ...f.sameLetters ? ["sameLetters"] : []].map((k) => CATEGORY_LABELS[k].toLowerCase());
    if (f.group !== "all") sel.push($("#f-region").selectedOptions[0].text);
    if (f.budget) sel.push(f.budget === "custom" ? "\u0441\u0432\u043E\u0439 \u0431\u044E\u0434\u0436\u0435\u0442" : $("#f-budget").selectedOptions[0].text);
    $("#mini-text").innerHTML = `${parts.join(" ")} ${sel.join(", ")}`.trim() || nPlates(current.length);
  }
  var plateDlg = $("#plate-dlg");
  var leadDlg = $("#lead-dlg");
  var lead = { mode: "buy", item: null };
  function openPlate(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    const same = items.filter((x) => x.id !== it.id && x.plate.d === it.plate.d).slice(0, 3);
    const similar = same.length >= 2 ? same : items.filter((x) => x.id !== it.id && CHIP_KEYS.some((k) => it.cat[k] && x.cat[k])).slice(0, 3);
    const cats = CHIP_KEYS.filter((k) => it.cat[k]).map((k) => CATEGORY_LABELS[k]).join(", ") || "\u041E\u0431\u044B\u0447\u043D\u044B\u0439";
    $("#plate-dlg-body").innerHTML = `
    <div class="dlg-head"><h1 id="plate-dlg-title">${plateText(it.plate)}</h1><form method="dialog"><button class="x" aria-label="\u0417\u0430\u043A\u0440\u044B\u0442\u044C">\xD7</button></form></div>
    <div class="dlg-plate" data-tilt>${plateSVG(it.plate)}<span class="turn-hint" aria-hidden="true">\u041F\u043E\u043A\u0440\u0443\u0442\u0438\u0442\u0435 \u043D\u043E\u043C\u0435\u0440</span></div>
    <span class="price">${formatRub(it.price)}</span>
    <dl class="facts"><dt>\u0420\u0435\u0433\u0438\u043E\u043D</dt><dd>${regionName(it.plate.region)}, \u043A\u043E\u0434 ${it.plate.region}</dd><dt>\u0422\u0438\u043F</dt><dd>${cats}</dd><dt>\u041D\u0430\u043B\u0438\u0447\u0438\u0435</dt><dd>\u0412 \u043F\u0440\u043E\u0434\u0430\u0436\u0435, \u043F\u0435\u0440\u0435\u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435 \u043F\u043E\u0434 \u043A\u043B\u044E\u0447</dd></dl>
    <button type="button" class="btn" data-lead="${it.id}" autofocus>\u041A\u0443\u043F\u0438\u0442\u044C \u044D\u0442\u043E\u0442 \u043D\u043E\u043C\u0435\u0440</button>
    ${similar.length ? `<div class="similar"><h2>\u041F\u043E\u0445\u043E\u0436\u0438\u0435 \u043D\u043E\u043C\u0435\u0440\u0430</h2><div class="similar-row">${similar.map((s) => `<button type="button" data-open="${s.id}">${plateSVG(s.plate)}<span>${formatRub(s.price)}</span></button>`).join("")}</div></div>` : ""}`;
    if (!plateDlg.open) plateDlg.showModal();
    plateDlg.scrollTop = 0;
    show3D(it);
  }
  var load3D = null;
  var stop3D = null;
  var turn3D = 0;
  var webgl = /* @__PURE__ */ (() => {
    let ok;
    return () => ok ??= (() => {
      try {
        return !!document.createElement("canvas").getContext("webgl2");
      } catch {
        return false;
      }
    })();
  })();
  function lib3D() {
    if (globalThis.Plate3D) return Promise.resolve(globalThis.Plate3D);
    return load3D ??= new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "js/plate3d.bundle.js";
      s.onload = () => res(globalThis.Plate3D);
      s.onerror = () => {
        load3D = null;
        s.remove();
        rej(new Error("plate3d"));
      };
      document.head.append(s);
    });
  }
  function hide3D() {
    turn3D++;
    stop3D?.();
    stop3D = null;
  }
  async function show3D(it) {
    hide3D();
    if (!webgl()) return;
    const turn = turn3D, host = $("#plate-dlg-body .dlg-plate");
    try {
      const lib = await lib3D();
      if (turn !== turn3D || !plateDlg.open) return;
      const stop = await lib.mount(host, it.plate, { label: plateText(it.plate), calm: CALM.matches });
      if (turn !== turn3D) return stop();
      stop3D = stop;
      host.classList.add("has-3d");
    } catch {
      host.classList.remove("has-3d");
    }
  }
  plateDlg.addEventListener("close", hide3D);
  var LEAD_TITLES = { buy: "", pick: "\u041F\u043E\u0434\u0431\u043E\u0440 \u043D\u043E\u043C\u0435\u0440\u0430 \u043F\u043E\u0434 \u0437\u0430\u043A\u0430\u0437", reg: "\u041A\u043E\u043D\u0441\u0443\u043B\u044C\u0442\u0430\u0446\u0438\u044F \u043F\u043E \u043F\u0435\u0440\u0435\u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u044E", contact: "\u0421\u0432\u044F\u0437\u0430\u0442\u044C\u0441\u044F \u0441 \u043D\u0430\u043C\u0438" };
  function openLead(mode, id) {
    lead = { mode, item: items.find((x) => x.id === id) || null };
    const it = lead.item;
    $("#lead-plate").innerHTML = it ? plateSVG(it.plate) : "";
    $("#lead-dlg-title").textContent = it ? `\u041F\u043E\u043A\u0443\u043F\u043A\u0430 ${plateText(it.plate)}` : LEAD_TITLES[mode] || "\u0417\u0430\u044F\u0432\u043A\u0430";
    $("#lead-form").hidden = false;
    $("#lead-ok").hidden = true;
    if (plateDlg.open) plateDlg.close();
    leadDlg.showModal();
  }
  $("#lead-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (fd.get("website")) return;
    e.target.hidden = true;
    const ok = $("#lead-ok");
    ok.hidden = false;
    const what = lead.item ? `\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043D\u043E\u043C\u0435\u0440 ${plateText(lead.item.plate)} \u043F\u0440\u0438\u043D\u044F\u0442\u0430.` : "\u0417\u0430\u044F\u0432\u043A\u0430 \u043F\u0440\u0438\u043D\u044F\u0442\u0430.";
    ok.textContent = `\u0421\u043F\u0430\u0441\u0438\u0431\u043E, ${fd.get("name")}! ${what} \u041F\u0435\u0440\u0435\u0437\u0432\u043E\u043D\u0438\u043C, \u0447\u0442\u043E\u0431\u044B \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043D\u0430\u043B\u0438\u0447\u0438\u0435 \u0438 \u0446\u0435\u043D\u0443. \u042D\u0442\u043E \u0434\u0435\u043C\u043E: \u043F\u0438\u0441\u044C\u043C\u043E \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u043B\u043E\u0441\u044C.`;
    e.target.reset();
  });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    for (const d of [plateDlg, leadDlg, fltDlg]) {
      let down = false;
      const outside = (e) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      d.addEventListener("pointerdown", (e) => {
        down = outside(e);
      });
      d.addEventListener("pointerup", (e) => {
        if (down && outside(e)) d.close();
      });
    }
  }
  var CALM = matchMedia("(prefers-reduced-motion: reduce)");
  var tiltHost = null;
  var tiltEv = null;
  var tiltRaf = 0;
  function resetTilt() {
    if (!tiltHost) return;
    for (const k of ["--rx", "--ry", "--gx"]) tiltHost.style.removeProperty(k);
    tiltHost.classList.remove("is-tilt");
    tiltHost = null;
  }
  function applyTilt() {
    tiltRaf = 0;
    const e = tiltEv, host = e.target.closest?.("[data-tilt]");
    if (host !== tiltHost) resetTilt();
    if (!host) return;
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    tiltHost = host;
    host.classList.add("is-tilt");
    host.style.setProperty("--rx", `${((0.5 - y) * 16).toFixed(2)}deg`);
    host.style.setProperty("--ry", `${((x - 0.5) * 20).toFixed(2)}deg`);
    host.style.setProperty("--gx", x.toFixed(3));
  }
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || CALM.matches) return resetTilt();
    tiltEv = e;
    tiltRaf ||= requestAnimationFrame(applyTilt);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetTilt);
  var hero = $(".hero");
  var heroRaf = 0;
  var heroEv = null;
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || CALM.matches) return;
    heroEv = e;
    heroRaf ||= requestAnimationFrame(() => {
      heroRaf = 0;
      const still = tpl.contains(document.activeElement);
      const x = still ? 0 : heroEv.clientX / innerWidth - 0.5, y = still ? 0 : heroEv.clientY / innerHeight - 0.5;
      sceneBox.style.setProperty("--sx", `${(x * 5).toFixed(2)}deg`);
      sceneBox.style.setProperty("--sy", `${(-y * 3).toFixed(2)}deg`);
    });
  }, { passive: true });
  var bar = $("#top-bar");
  function goSearch() {
    closeKeypad();
    const low = innerHeight < 500;
    (low ? tpl : $("#finder")).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: low ? "center" : "start" });
    if (!TOUCH) (cells.find((c) => !c.value) || cells[0]).focus({ preventScroll: true });
  }
  new IntersectionObserver(([e]) => {
    const past = !e.isIntersecting && e.boundingClientRect.top < 0;
    bar.classList.toggle("show-mini", past);
  }).observe(tpl);
  addEventListener("scroll", () => bar.classList.toggle("is-stuck", scrollY > 4), { passive: true });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open],[data-lead],[data-lead-mode],[data-to-search],[data-reset],[data-demo-contact]");
    if (!t) return;
    if (t.dataset.open) openPlate(Number(t.dataset.open));
    else if (t.hasAttribute("data-lead")) openLead("buy", Number(t.dataset.lead));
    else if (t.dataset.leadMode) openLead(t.dataset.leadMode);
    else if (t.hasAttribute("data-demo-contact")) {
      e.preventDefault();
      openLead("contact");
    } else if (t.hasAttribute("data-to-search")) goSearch();
    else if (t.hasAttribute("data-reset")) resetAll();
  });
  function resetAll() {
    cells.forEach((c) => {
      c.value = "";
    });
    form.reset();
    $("#f-region").value = "all";
    $("#f-budget").value = "";
    $("#f-sort").value = "priority";
    $("#f-min").value = "";
    $("#f-max").value = "";
    syncCells();
    goSearch();
  }
  $("#reset-btn").addEventListener("click", resetAll);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    closeKeypad();
    document.activeElement?.blur?.();
    $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  moreBtn.addEventListener("click", () => {
    shown += PAGE;
    apply({ keepPage: true });
  });
  MOBILE.addEventListener("change", () => {
    if (!MOBILE.matches && fltDlg.open) fltDlg.close();
  });
  onExternalChange((s) => {
    state = s;
    items = storefrontItems(state);
    renderStats();
    renderTop();
    apply({ keepPage: true });
  });
  ensurePlateDefs();
  document.querySelectorAll("[data-logo]").forEach((el) => {
    el.innerHTML = logoPlateSVG({ label: "\u041A\u0440\u0430\u0441\u0438\u0432\u044B\u0435 \u043D\u043E\u043C\u0435\u0440\u0430" });
  });
  buildTemplate();
  buildChips();
  readURL();
  renderStats();
  renderTop();
  apply({ keepPage: true });
})();

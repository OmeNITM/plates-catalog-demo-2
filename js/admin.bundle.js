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
  function toPlateLetter(ch) {
    const u = String(ch || "").toUpperCase();
    if (LETTERS.includes(u)) return u;
    return LATIN_TO_CYR[u] || "";
  }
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
    const byValue = [...items].sort((a, b) => b.src - a.src);
    byValue.slice(0, 10).forEach((it, i) => {
      it.top = true;
      it.priority = 100 - i * 5;
    });
    byValue.slice(10, 30).forEach((it) => {
      it.priority = 40;
    });
    return { items, nextId: count + 1, seed };
  }
  function simulateImport(state2, runSeed) {
    const r = rng(runSeed);
    const byKey = new Map(state2.items.map((it) => [it.key, it]));
    const res = { updated: 0, sold: 0, added: 0, duplicates: 0 };
    for (const it of state2.items) {
      if (it.status !== "active") continue;
      const x = r();
      if (x < 0.03) {
        it.status = "sold";
        res.sold++;
      } else if (x < 0.1) {
        it.src = Math.max(8e3, Math.round(it.src * (0.9 + r() * 0.25) / 500) * 500);
        res.updated++;
      }
    }
    const used = new Set(byKey.keys());
    const incoming = [];
    for (let i = 0; i < 8; i++) incoming.push(makeDemoPlate(r, used));
    const known = state2.items.filter((it) => it.status === "active");
    for (let i = 0; i < 3 && known.length; i++) incoming.push({ ...pick(r, known).plate });
    for (const p of incoming) {
      if (byKey.has(plateKey(p))) {
        res.duplicates++;
        continue;
      }
      const it = buildItem(state2.nextId++, p, demoSourcePrice(r, p, categories(p)));
      state2.items.push(it);
      byKey.set(it.key, it);
      res.added++;
    }
    return res;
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
  function reset() {
    const s = fresh();
    save(s);
    return s;
  }
  function onExternalChange(cb) {
    addEventListener("storage", (e) => {
      if (e.key === KEY) cb(load());
    });
  }

  // site/js/admin.js
  var $ = (s, el = document) => el.querySelector(s);
  var PER = 25;
  var state = load();
  var page = 0;
  var num = (s) => {
    const v = parseFloat(String(s).replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(v) ? v : null;
  };
  var plateText = (p) => `${p.l1} ${p.d} ${p.l23} ${p.region}`;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove("on"), 2200);
  }
  function commit(msg) {
    save(state);
    if (msg) toast(msg);
  }
  function renderMarkup() {
    const s = state.settings;
    $("#m-value").value = s.markup.value;
    $("#m-type").value = s.markup.type;
    $("#m-round").value = String(s.round);
    $("#rules").innerHTML = s.rules.map((r, i) => `<tr>
    <td><label for="r-${i}">${RULE_LABELS[r.key]}</label></td>
    <td><input id="r-${i}" data-rule="${i}" inputmode="decimal" autocomplete="off" placeholder="\u2014" value="${r.value ?? ""}"></td>
    <td><select data-rule-type="${i}" aria-label="\u0422\u0438\u043F \u043D\u0430\u0446\u0435\u043D\u043A\u0438: ${RULE_LABELS[r.key]}"><option value="pct"${r.type === "pct" ? " selected" : ""}>%</option><option value="fix"${r.type === "fix" ? " selected" : ""}>\u20BD</option></select></td>
  </tr>`).join("");
    example();
  }
  function example() {
    const sample = { src: 1e5, markup: null, plate: { region: "78" }, cat: {} };
    $("#m-example").textContent = `\u041F\u0440\u0438\u043C\u0435\u0440: \u043D\u043E\u043C\u0435\u0440 \u0437\u0430 ${formatRub(1e5)} \u0443 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A\u0430 \u0431\u0443\u0434\u0435\u0442 \u0441\u0442\u043E\u0438\u0442\u044C \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 ${formatRub(finalPrice(sample, state.settings))}.`;
  }
  $("#markup").addEventListener("change", (e) => {
    const s = state.settings;
    const t = e.target;
    if (t.id === "m-value") {
      const v = num(t.value);
      if (v == null || v < 0) {
        t.value = s.markup.value;
        return toast("\u041D\u0443\u0436\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 \u043D\u0443\u043B\u044F");
      }
      s.markup.value = v;
    } else if (t.id === "m-type") s.markup.type = t.value;
    else if (t.id === "m-round") s.round = Number(t.value);
    else if (t.dataset.rule) {
      const v = t.value.trim() === "" ? null : num(t.value);
      if (t.value.trim() !== "" && (v == null || v < 0)) {
        t.value = s.rules[t.dataset.rule].value ?? "";
        return toast("\u041D\u0443\u0436\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u0438\u043B\u0438 \u043F\u0443\u0441\u0442\u043E");
      }
      s.rules[t.dataset.rule].value = v;
    } else if (t.dataset.ruleType) s.rules[t.dataset.ruleType].type = t.value;
    else return;
    example();
    renderRows();
    commit("\u041D\u0430\u0446\u0435\u043D\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430 \u2014 \u0446\u0435\u043D\u044B \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u043F\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u0430\u043D\u044B");
  });
  function filtered() {
    const q = $("#q").value.trim().toUpperCase().replace(/\s/g, "");
    const view = $("#view").value;
    let list = state.items;
    if (view === "sold") list = list.filter((it) => it.status === "sold");
    else list = list.filter((it) => it.status === "active");
    if (view === "top") list = list.filter((it) => it.top);
    if (view === "prio") list = list.filter((it) => it.priority > 0);
    if (view === "own") list = list.filter((it) => it.markup);
    if (view === "hidden") list = list.filter((it) => !it.visible);
    if (q) {
      const latin = { A: "\u0410", B: "\u0412", E: "\u0415", K: "\u041A", M: "\u041C", H: "\u041D", O: "\u041E", P: "\u0420", C: "\u0421", T: "\u0422", Y: "\u0423", X: "\u0425" };
      const qc = [...q].map((c) => latin[c] || c).join("");
      list = list.filter((it) => it.key.includes(qc));
    }
    return [...list].sort((a, b) => Number(b.top) - Number(a.top) || b.priority - a.priority || b.src - a.src);
  }
  var FROM = { item: "\u0441\u0432\u043E\u044F", global: "\u043E\u0431\u0449\u0430\u044F" };
  function rowHTML(it) {
    const m = markupFor(it, state.settings);
    const from = FROM[m.from] || RULE_LABELS[m.from]?.replace("\u0420\u0435\u0433\u0438\u043E\u043D: ", "");
    return `<tr data-id="${it.id}" class="${it.status === "sold" ? "is-sold" : ""}">
    <td><div class="pl">${plateSVG(it.plate, { label: plateText(it.plate) })}</div></td>
    <td>${formatRub(it.src)}</td>
    <td><div class="own"><input data-f="mval" inputmode="decimal" placeholder="\u0430\u0432\u0442\u043E" value="${it.markup ? it.markup.value : ""}" aria-label="\u0421\u0432\u043E\u044F \u043D\u0430\u0446\u0435\u043D\u043A\u0430 \u0434\u043B\u044F ${plateText(it.plate)}">
      <select data-f="mtype" aria-label="\u0422\u0438\u043F \u0441\u0432\u043E\u0435\u0439 \u043D\u0430\u0446\u0435\u043D\u043A\u0438"><option value="pct"${(it.markup?.type ?? "pct") === "pct" ? " selected" : ""}>%</option><option value="fix"${it.markup?.type === "fix" ? " selected" : ""}>\u20BD</option></select></div>
      <span class="src-note">\u0441\u0435\u0439\u0447\u0430\u0441: ${from} ${m.type === "fix" ? "+" + formatRub(m.value) : "+" + m.value + "%"}</span></td>
    <td class="final">${formatRub(finalPrice(it, state.settings))}</td>
    <td><input class="prio" data-f="prio" inputmode="numeric" value="${it.priority}" aria-label="\u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 ${plateText(it.plate)}"></td>
    <td><input type="checkbox" data-f="top"${it.top ? " checked" : ""} aria-label="\u0412 \u0442\u043E\u043F-10: ${plateText(it.plate)}"></td>
    <td><input type="checkbox" data-f="vis"${it.visible ? " checked" : ""} aria-label="\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u0430 \u0441\u0430\u0439\u0442\u0435: ${plateText(it.plate)}"></td>
  </tr>`;
  }
  function renderRows() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, pages - 1);
    $("#rows").innerHTML = list.slice(page * PER, page * PER + PER).map(rowHTML).join("") || `<tr><td colspan="7" class="note">\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E</td></tr>`;
    $("#page-info").textContent = `${page + 1} \u0438\u0437 ${pages} \xB7 ${list.length} \u0448\u0442.`;
    $("#prev").disabled = page === 0;
    $("#next").disabled = page >= pages - 1;
    const top = state.items.filter((it) => it.top && it.status === "active").length;
    $("#top-count").textContent = `\u0412 \u0442\u043E\u043F-10 \u0441\u0435\u0439\u0447\u0430\u0441 ${top} \u0438\u0437 10. \u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0432 \u0442\u043E\u043F\u0435 \u0438 \u0432 \u0432\u044B\u0434\u0430\u0447\u0435 \u2014 \u043F\u043E \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442\u0443: \u0431\u043E\u043B\u044C\u0448\u0435 \u0447\u0438\u0441\u043B\u043E \u2014 \u0432\u044B\u0448\u0435.`;
  }
  $("#rows").addEventListener("change", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const it = state.items.find((x) => x.id === Number(tr.dataset.id));
    const f = e.target.dataset.f;
    if (f === "mval" || f === "mtype") {
      const inp = tr.querySelector('[data-f="mval"]'), sel = tr.querySelector('[data-f="mtype"]');
      const v = inp.value.trim() === "" ? null : num(inp.value);
      if (inp.value.trim() !== "" && (v == null || v < 0)) {
        inp.value = it.markup?.value ?? "";
        return toast("\u041D\u0443\u0436\u043D\u043E \u0447\u0438\u0441\u043B\u043E \u0438\u043B\u0438 \u043F\u0443\u0441\u0442\u043E");
      }
      it.markup = v == null ? null : { type: sel.value, value: v };
      commit(v == null ? "\u0421\u0432\u043E\u044F \u043D\u0430\u0446\u0435\u043D\u043A\u0430 \u0441\u043D\u044F\u0442\u0430" : "\u0421\u0432\u043E\u044F \u043D\u0430\u0446\u0435\u043D\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0430");
    } else if (f === "prio") {
      const v = Math.max(0, Math.min(1e3, Math.round(num(e.target.value) ?? 0)));
      it.priority = v;
      commit("\u041F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442 \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D");
    } else if (f === "top") {
      const top = state.items.filter((x) => x.top && x.status === "active").length;
      if (e.target.checked && top >= 10) {
        e.target.checked = false;
        return toast("\u0412 \u0442\u043E\u043F\u0435 \u0443\u0436\u0435 10 \u043D\u043E\u043C\u0435\u0440\u043E\u0432 \u2014 \u0441\u043D\u0430\u0447\u0430\u043B\u0430 \u0443\u0431\u0435\u0440\u0438\u0442\u0435 \u043E\u0434\u0438\u043D");
      }
      it.top = e.target.checked;
      commit(it.top ? "\u0414\u043E\u0431\u0430\u0432\u043B\u0435\u043D \u0432 \u0442\u043E\u043F-10" : "\u0423\u0431\u0440\u0430\u043D \u0438\u0437 \u0442\u043E\u043F-10");
    } else if (f === "vis") {
      it.visible = e.target.checked;
      commit(it.visible ? "\u041D\u043E\u043C\u0435\u0440 \u043F\u043E\u043A\u0430\u0437\u0430\u043D \u043D\u0430 \u0441\u0430\u0439\u0442\u0435" : "\u041D\u043E\u043C\u0435\u0440 \u0441\u043A\u0440\u044B\u0442 \u0441 \u0441\u0430\u0439\u0442\u0430");
    }
    const focusF = f;
    renderRows();
    $(`tr[data-id="${it.id}"] [data-f="${focusF}"]`)?.focus();
  });
  $("#q").addEventListener("input", () => {
    page = 0;
    renderRows();
  });
  $("#view").addEventListener("change", () => {
    page = 0;
    renderRows();
  });
  $("#prev").addEventListener("click", () => {
    page--;
    renderRows();
  });
  $("#next").addEventListener("click", () => {
    page++;
    renderRows();
  });
  function renderImport() {
    const active = state.items.filter((it) => it.status === "active");
    const last = state.imports[state.imports.length - 1];
    $("#stats").innerHTML = [
      [active.length, "\u043D\u043E\u043C\u0435\u0440\u043E\u0432 \u0432 \u043F\u0440\u043E\u0434\u0430\u0436\u0435"],
      [state.items.filter((it) => it.status === "sold").length, "\u0441\u043D\u044F\u0442\u043E \u043A\u0430\u043A \u043F\u0440\u043E\u0434\u0430\u043D\u043D\u044B\u0435"],
      [new Set(state.items.map((it) => it.key)).size === state.items.length ? "0" : "!", "\u0434\u0443\u0431\u043B\u0435\u0439 \u0432 \u0431\u0430\u0437\u0435"],
      [new Date(last.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), "\u043F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0430"]
    ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join("");
    $("#log").innerHTML = [...state.imports].reverse().slice(0, 8).map((r) => `<tr>
    <td>${new Date(r.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${r.first ? " (\u043F\u0435\u0440\u0432\u0430\u044F)" : ""}</td>
    <td>${r.added}</td><td>${r.updated}</td><td>${r.sold}</td><td>${r.duplicates}</td></tr>`).join("");
  }
  $("#run-import").addEventListener("click", () => {
    const res = simulateImport(state, Date.now() & 4294967295);
    state.imports.push({ at: Date.now(), ...res });
    if (state.imports.length > 30) state.imports.splice(0, state.imports.length - 30);
    commit(`\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430: +${res.added} \u043D\u043E\u0432\u044B\u0445, ${res.updated} \u0446\u0435\u043D \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u043E, ${res.sold} \u0441\u043D\u044F\u0442\u043E, ${res.duplicates} \u0434\u0443\u0431\u043B\u0435\u0439 \u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043E`);
    renderImport();
    renderRows();
  });
  $("#reset-demo").addEventListener("click", () => {
    if (!confirm("\u0412\u0435\u0440\u043D\u0443\u0442\u044C \u0434\u0435\u043C\u043E-\u0434\u0430\u043D\u043D\u044B\u0435 \u043A \u0438\u0441\u0445\u043E\u0434\u043D\u044B\u043C? \u041D\u0430\u0446\u0435\u043D\u043A\u0438, \u043F\u0440\u0438\u043E\u0440\u0438\u0442\u0435\u0442\u044B \u0438 \u0442\u043E\u043F \u0441\u0431\u0440\u043E\u0441\u044F\u0442\u0441\u044F.")) return;
    state = reset();
    renderAll();
    toast("\u0414\u0435\u043C\u043E-\u0434\u0430\u043D\u043D\u044B\u0435 \u0441\u0431\u0440\u043E\u0448\u0435\u043D\u044B");
  });
  $("#mail-test").addEventListener("click", () => {
    const to = $("#mail-to");
    if (!to.checkValidity() || !to.value) {
      to.reportValidity();
      return;
    }
    $("#mail-status").textContent = `\u0414\u0435\u043C\u043E: \u043D\u0430 \u0441\u0430\u0439\u0442\u0435 \u0441\u044E\u0434\u0430 \u043F\u0440\u0438\u0434\u0451\u0442 \u043E\u0442\u0447\u0451\u0442 \u043E\u0431 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0435 \u043F\u0438\u0441\u044C\u043C\u0430 \u043D\u0430 ${to.value} (\u043F\u0440\u0438\u043D\u044F\u0442\u043E \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u0438\u043B\u0438 \u043E\u0448\u0438\u0431\u043A\u0430 SMTP).`;
  });
  function renderAll() {
    renderMarkup();
    renderRows();
    renderImport();
  }
  onExternalChange((s) => {
    state = s;
    renderAll();
  });
  ensurePlateDefs();
  document.querySelectorAll("[data-blank-plate]").forEach((el) => {
    el.innerHTML = logoPlateSVG();
  });
  renderAll();
})();

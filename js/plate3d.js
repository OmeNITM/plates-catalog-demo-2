// Объёмная пластина в карточке номера: WebGL (three.js 0.180, MIT), грузится только при первом открытии карточки.
// Нет WebGL — остаётся обычный SVG-номер. Размеры в «дециметрах»: 5,2 × 1,12 = 520 × 112 мм, как в plate.js.
import {
  ACESFilmicToneMapping, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, Scene, Shape, ShapeGeometry, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PLATE, mainSlots, toGlyphs, REGION_CX, regionLayout, rusLayout } from './plate.js';

const TW = 2080, K = TW / PLATE.w, TH = PLATE.h * K; // 4 точки на миллиметр
const REST = { yaw: -0.3, pitch: 0.1 };

function canvas() {
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(K, K);
  return [c, g];
}

function drawInk(g, plate, color) {
  const P = PLATE, i = P.frameInset;
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = P.frameStroke + .4;
  g.beginPath(); g.roundRect(i + 1, i + 1, P.w - 2 * i - 2, P.h - 2 * i - 2, 9); g.stroke();
  g.fillRect(P.divider - 1, i + P.frameStroke, 2, P.h - 2 * (i + P.frameStroke));
  g.textAlign = 'center';
  const chars = toGlyphs(plate), slots = mainSlots(chars);
  chars.forEach((c, n) => { g.font = `500 ${slots[n].size}px Plate`; g.fillText(c, slots[n].cx, P.baseline); });
  const r = regionLayout(plate.region);
  g.font = `500 ${r.size}px Plate`; g.textAlign = 'left';
  r.x.forEach((x, n) => g.fillText(plate.region[n], x, P.regionBaseline));
}

function drawRus(g) {
  const r = rusLayout();
  g.textAlign = 'left'; g.fillStyle = '#111'; g.font = `700 ${r.size}px Display`;
  g.fillText('RUS', r.x, r.baseline);
  ['#ffffff', '#0033a0', '#d52b1e'].forEach((c, n) => { g.fillStyle = c; g.fillRect(r.fx, r.fy + n * PLATE.flagH / 3, PLATE.flagW, PLATE.flagH / 3); });
  g.strokeStyle = '#666'; g.lineWidth = .35; g.strokeRect(r.fx, r.fy, PLATE.flagW, PLATE.flagH);
}

// Карта нормалей из высот: символы и рамка выдавлены из листа.
function normalMap(plate) {
  const [c, g] = canvas();
  g.fillStyle = '#000'; g.fillRect(0, 0, PLATE.w, PLATE.h);
  if ('filter' in g) g.filter = `blur(${1.1 * K / 4}px)`;
  drawInk(g, plate, '#fff');
  const src = g.getImageData(0, 0, TW, TH), h = src.data, out = g.createImageData(TW, TH), o = out.data;
  const at = (x, y) => h[(Math.min(TH - 1, Math.max(0, y)) * TW + Math.min(TW - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const dx = (at(x - 2, y) - at(x + 2, y)) * 1.5, dy = (at(x, y + 2) - at(x, y - 2)) * 1.5, l = 1 / Math.hypot(dx, dy, 1), p = (y * TW + x) * 4;
    o[p] = (dx * l * .5 + .5) * 255; o[p + 1] = (dy * l * .5 + .5) * 255; o[p + 2] = (l * .5 + .5) * 255; o[p + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return new CanvasTexture(c);
}

function rounded(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

// Лицевая сторона с координатами текстуры 0…1; back — та же фигура, видимая сзади.
function sheet(back) {
  const g = new ShapeGeometry(rounded(5.2, 1.12, .11), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.2 + .5, p.getY(i) / 1.12 + .5);
  if (back) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.rotateY(Math.PI); }
  return g;
}

let shared = null;
function stage() {
  if (shared) return shared;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene(), camera = new PerspectiveCamera(20, 2.4, .1, 60), group = new Group();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture;
  pm.dispose();
  const key = new DirectionalLight('#fff4e0', 1.5); key.position.set(-3, 4, 6);
  scene.add(group, key);

  const bodyG = new ExtrudeGeometry(rounded(5.3, 1.22, .14), { depth: .12, bevelEnabled: true, bevelThickness: .045, bevelSize: .045, bevelSegments: 5, curveSegments: 12 });
  bodyG.translate(0, 0, -.06);
  const body = new Mesh(bodyG, new MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: .2 }));
  const front = new Mesh(sheet(false), new MeshPhysicalMaterial({ roughness: .38, clearcoat: .55, clearcoatRoughness: .16 }));
  front.position.z = .1075;
  const back = new Mesh(sheet(true), new MeshStandardMaterial({ color: '#aeb2b8', metalness: .95, roughness: .42 }));
  back.position.z = -.1075;
  group.add(body, front, back);
  shared = { renderer, scene, camera, group, front, back };
  return shared;
}

function dress(st, plate) {
  const [c, g] = canvas();
  g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, PLATE.w, PLATE.h);
  drawInk(g, plate, '#0c0d0f'); drawRus(g);
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace;
  const aniso = Math.min(8, st.renderer.capabilities.getMaxAnisotropy());
  const nrm = normalMap(plate);
  map.anisotropy = nrm.anisotropy = aniso;
  for (const m of [st.front.material, st.back.material]) { m.map?.dispose(); m.normalMap?.dispose(); }
  st.front.material.map = map; st.front.material.normalMap = nrm; st.back.material.normalMap = nrm;
  st.front.material.needsUpdate = st.back.material.needsUpdate = true;
}

// Ставит пластину в host и возвращает функцию остановки.
async function mount(host, plate, { label, calm = false } = {}) {
  await Promise.all([document.fonts.load('500 40px Plate', '0A'), document.fonts.load('700 20px Display', 'RUS')]);
  const st = stage(), el = st.renderer.domElement;
  dress(st, plate);
  el.className = 'plate3d';
  el.tabIndex = 0;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${label}: объёмный номер. Поверните мышью, пальцем или стрелками`);
  host.append(el);

  const FROM = -1.2, INTRO = 1100;
  let yaw = calm ? REST.yaw : FROM, pitch = REST.pitch, vYaw = 0, intro = !calm, t0 = 0, drag = null, raf = 0, alive = true;
  const draw = () => {
    // Ближний край в перспективе крупнее, и повёрнутый номер уезжал бы вбок: возвращаем его в середину кадра.
    // 2.7 — половина ширины корпуса.
    const z = st.camera.position.z, a = 2.7, x = a * Math.cos(yaw), d = a * Math.sin(yaw);
    st.group.position.x = -(x / (z + d) - x / (z - d)) / 2 * z;
    st.group.rotation.set(pitch, yaw, 0); st.renderer.render(st.scene, st.camera);
  };
  const tick = now => {
    raf = 0;
    if (!alive) return;
    if (intro) { // по времени, а не по кадрам: на слабом телефоне заканчивается так же вовремя
      t0 ||= now;
      const k = Math.min(1, (now - t0) / INTRO);
      yaw = REST.yaw + (FROM - REST.yaw) * (1 - k) ** 3;
      if (k === 1) intro = false;
    }
    else if (!drag) { yaw += vYaw; vYaw *= .94; if (Math.abs(vYaw) < .0004) vYaw = 0; }
    draw();
    if (intro || vYaw || drag) raf = requestAnimationFrame(tick);
  };
  const wake = () => { raf ||= requestAnimationFrame(tick); };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    st.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    st.renderer.setSize(w, h, false);
    st.camera.aspect = w / h;
    // Пластина с запасом входит в кадр по ширине в любом положении.
    st.camera.position.z = 5.9 / 2 / Math.tan(st.camera.fov * Math.PI / 360) / st.camera.aspect + .6;
    st.camera.updateProjectionMatrix();
    draw();
  };
  const down = e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY }; intro = false; vYaw = 0; el.setPointerCapture(e.pointerId); el.classList.add('is-drag'); wake(); };
  const move = e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) * .0085, dy = (e.clientY - drag.y) * .006;
    drag = { x: e.clientX, y: e.clientY };
    yaw += dx; vYaw = calm ? 0 : dx;
    if (e.pointerType === 'mouse') pitch = Math.max(-.55, Math.min(.7, pitch + dy));
  };
  const up = () => { drag = null; el.classList.remove('is-drag'); wake(); };
  const key = e => {
    const s = { ArrowLeft: [-.18, 0], ArrowRight: [.18, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
    if (!s) return;
    e.preventDefault(); intro = false; vYaw = 0;
    yaw += s[0]; pitch = Math.max(-.55, Math.min(.7, pitch + s[1])); wake();
  };
  const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key]];
  on.forEach(([t, f]) => el.addEventListener(t, f));
  const ro = new ResizeObserver(size); ro.observe(host);
  size(); wake();
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); on.forEach(([t, f]) => el.removeEventListener(t, f)); el.remove(); };
}

globalThis.Plate3D = { mount };

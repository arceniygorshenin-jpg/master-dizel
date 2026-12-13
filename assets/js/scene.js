import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { FontLoader } from './FontLoader.js';
import { TextGeometry } from './TextGeometry.js';
import { buildInjectorMD } from './injector-model.js?v=2';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => innerWidth < 900;

function canWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
const fail = () => document.querySelector('.hero').classList.add('no3d');
if (!canWebGL()) { fail(); throw new Error('no webgl'); }

function makeRenderer(canvas, alpha) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  return r;
}
function envFor(renderer, scene, intensity = 1) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = intensity;
}
// visibility-driven render loop
function loop(el, fn) {
  let vis = false, raf = 0;
  const tick = t => { raf = requestAnimationFrame(tick); fn(t); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; } }, { rootMargin: '100px' }).observe(el);
}
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

/* ===================== MATERIALS ===================== */
const M = {
  steel: new THREE.MeshPhysicalMaterial({ color: 0xe1e5e8, metalness: 1, roughness: 0.2 }),
  steelSatin: new THREE.MeshPhysicalMaterial({ color: 0xb9bfc5, metalness: 1, roughness: 0.42 }),
  steelDark: new THREE.MeshPhysicalMaterial({ color: 0x80878e, metalness: 1, roughness: 0.32 }),
  red: new THREE.MeshPhysicalMaterial({ color: 0xe43315, metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }),
  ink: new THREE.MeshPhysicalMaterial({ color: 0x1b1c1e, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
  plastic: new THREE.MeshPhysicalMaterial({ color: 0x141516, metalness: 0, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  gear: new THREE.MeshPhysicalMaterial({ color: 0xc3c9ce, metalness: 1, roughness: 0.32, anisotropy: 0.7, anisotropyRotation: Math.PI / 2 }),
  lip: new THREE.MeshPhysicalMaterial({ color: 0x9aa1a8, metalness: 1, roughness: 0.18 }),
  copper: new THREE.MeshPhysicalMaterial({ color: 0xd08a55, metalness: 1, roughness: 0.28 }),
  seal: new THREE.MeshPhysicalMaterial({ color: 0xe43315, metalness: 0, roughness: 0.55 }),
};

/* ===================== HERO: 3D-эмблема ===================== */
// C-образная шестерня: зубчатый обод с вырезом-окном, как на эмблеме с формы мастеров
function gearShape({ rTip, rRoot, rIn, n, gapAt = 0, gapW = 1.05, phase = 0 }) {
  const s = new THREE.Shape();
  const a0 = gapAt + gapW / 2, a1 = gapAt - gapW / 2 + Math.PI * 2;
  const pitch = Math.PI * 2 / n, steps = n * 48;
  const prof = a => { let ph = (((a - phase) / pitch) % 1 + 1) % 1; const d = Math.abs(ph - 0.5) * 2; // 0 центр зуба
    if (d < 0.34) return rTip; if (d > 0.62) return rRoot; const k = (d - 0.34) / 0.28; return rTip + (rRoot - rTip) * (k * k * (3 - 2 * k)); };
  for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps, r = prof(a); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let i = 0; i <= 96; i++) { const a = a1 - (a1 - a0) * i / 96; s.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn); }
  s.closePath(); return s;
}
const SHEAR = new THREE.Matrix4().set(1, 0.2, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
function word(font, str, size, mat, depth) {
  const g = new TextGeometry(str, { font, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: depth * 0.18, bevelSize: size * 0.018, bevelSegments: 4 });
  g.applyMatrix4(SHEAR); g.computeBoundingBox();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

async function hero() {
  const section = document.querySelector('.hero'), canvas = document.querySelector('.hero-canvas');
  const renderer = makeRenderer(canvas, true);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); envFor(renderer, scene, 1.0);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  const font = await new FontLoader().loadAsync('assets/3d/roboto-bold.typeface.json');

  const emblem = new THREE.Group(); scene.add(emblem);
  const rig = new THREE.Group(); emblem.add(rig);
  // шестерни: передаточное 2:1, чтобы после полного оборота эмблема собиралась заново
  const N1 = 14, N2 = 7, r1 = 1.5, r2 = 0.75, mod = 2 * r1 / N1;
  const ext = d => ({ depth: d, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4, curveSegments: 8 });
  const g1 = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape({ rTip: r1 + mod * 0.95, rRoot: r1 - mod * 1.1, rIn: 0.98, n: N1, gapAt: 0.08, gapW: 1.0 }), ext(0.32)), M.gear);
  const theta = -1.02; // направление на малую шестерню
  const c2 = new THREE.Vector2(Math.cos(theta), Math.sin(theta)).multiplyScalar(r1 + r2);
  // зацепление: зуб первой (центр в (k+½)·шаг) напротив впадины второй (j·шаг) на линии центров
  const p1s = 2 * Math.PI / N1;
  const couple = a1 => -(N1 / N2) * (a1 - (theta - 0.5 * p1s)) + theta + Math.PI;
  const g2 = new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape({ rTip: r2 + mod * 0.95, rRoot: r2 - mod * 1.1, rIn: 0.44, n: N2, gapAt: 0.2 - couple(0), gapW: 1.25, phase: 0 }), ext(0.3)), M.gear);
  // проточенный буртик по внутреннему краю — деталь, а не плоская заготовка
  const lipShape = (rIn, w, gapAt, gapW) => { const sh = new THREE.Shape(); const a0 = gapAt + gapW / 2 + 0.06, a1 = gapAt - gapW / 2 - 0.06 + Math.PI * 2;
    for (let i = 0; i <= 120; i++) { const a = a0 + (a1 - a0) * i / 120; i ? sh.lineTo(Math.cos(a) * (rIn + w), Math.sin(a) * (rIn + w)) : sh.moveTo(Math.cos(a) * (rIn + w), Math.sin(a) * (rIn + w)); }
    for (let i = 0; i <= 120; i++) { const a = a1 - (a1 - a0) * i / 120; sh.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn); } return sh; };
  const lipExt = { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 };
  const l1 = new THREE.Mesh(new THREE.ExtrudeGeometry(lipShape(0.98, 0.17, 0.08, 1.0), lipExt), M.lip); l1.position.z = 0.36; g1.add(l1);
  const l2 = new THREE.Mesh(new THREE.ExtrudeGeometry(lipShape(0.44, 0.12, 0.2 - couple(0), 1.25), lipExt), M.lip); l2.position.z = 0.34; g2.add(l2);
  [g1, g2, l1, l2].forEach(g => { g.castShadow = g.receiveShadow = true; });
  const p1 = new THREE.Group(), p2 = new THREE.Group(); p1.add(g1); p2.add(g2); p2.position.set(c2.x, c2.y, 0.01);
  rig.add(p1, p2);
  // слова
  const M1 = word(font, 'М', 1.42, M.red, 0.34), a1w = word(font, 'астер', 0.7, M.red, 0.24);
  const D1 = word(font, 'Д', 0.98, M.ink, 0.3), d1w = word(font, 'изель', 0.56, M.ink, 0.2);
  M1.position.set(-0.62, -0.5, 0.42); a1w.position.set(M1.position.x + M1.geometry.boundingBox.max.x + 0.06, -0.5, 0.42);
  D1.position.set(c2.x - 0.38, c2.y - 0.36, 0.42); d1w.position.set(D1.position.x + D1.geometry.boundingBox.max.x + 0.05, c2.y - 0.36, 0.42);
  rig.add(M1, a1w, D1, d1w);
  // центрируем
  const box = new THREE.Box3().setFromObject(rig), ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  rig.position.set(-ctr.x, -ctr.y, 0);

  // стена с мягкой тенью — эмблема висит на дистанционных держателях, как вывеска в клиентской зоне
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.11 }));
  wall.position.z = -0.42; wall.receiveShadow = true; emblem.add(wall);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c0c6, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 18; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 30 });
  scene.add(key, key.target); key.target.position.set(0, 0, 0);
  const rimL = new THREE.PointLight(0xffe2c4, 6, 12, 2); rimL.position.set(-3, 2.5, 2.5); scene.add(rimL);

  // раскладка: на компьютере эмблема справа, на телефоне сверху
  function layout() {
    const w = section.clientWidth, h = section.clientHeight; renderer.setSize(w, h, false);
    camera.aspect = w / h; const small = isSmall();
    const fitH = small ? size.y * 2.7 : size.y * 1.95, fitW = small ? size.x * 1.45 : size.x * 2.6;
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const dist = Math.max(fitH / 2 / Math.tan(vfov / 2), fitW / 2 / Math.tan(vfov / 2) / camera.aspect);
    camera.position.set(0, 0, dist); camera.updateProjectionMatrix();
    const vh = 2 * dist * Math.tan(vfov / 2), vw = vh * camera.aspect;
    emblem.position.set(small ? 0 : vw * 0.25, small ? vh * 0.27 : vh * 0.02, 0);
    key.target.position.copy(emblem.position);
  }
  layout(); addEventListener('resize', layout);
  section.classList.add('has3d'); requestAnimationFrame(() => canvas.classList.add('ready'));

  // взаимодействие: тянем шестерню — вторая крутится в обратную сторону; свет идёт за курсором
  let ang = 0, vel = reduce ? 0 : 0.22, drag = false, lastA = 0, lastT = 0, px = 0.35, py = 0.25, tpx = 0.35, tpy = 0.25, idleSince = 0;
  const hint = document.querySelector('.hero-hint');
  const toLocal = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)]; };
  const gearCenterScreen = () => { const v = new THREE.Vector3(); p1.getWorldPosition(v); v.project(camera); return v; };
  const angleAt = e => { const [x, y] = toLocal(e), c = gearCenterScreen(); return Math.atan2((y - c.y) / camera.aspect, (x - c.x)); };
  const ray = new THREE.Raycaster();
  const hit = e => { const [x, y] = toLocal(e); ray.setFromCamera({ x, y }, camera); return ray.intersectObjects([g1, g2, M1, a1w, D1, d1w], false).length > 0; };
  canvas.addEventListener('pointerdown', e => {
    if (!hit(e)) return; drag = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag');
    lastA = angleAt(e); lastT = performance.now(); vel = 0; hint.classList.add('used');
  });
  canvas.addEventListener('pointermove', e => {
    const [x, y] = toLocal(e); tpx = x; tpy = y;
    if (!drag) { canvas.style.cursor = hit(e) ? 'grab' : 'default'; return; }
    const a = angleAt(e); let d = a - lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    const now = performance.now(), dt = Math.max(1, now - lastT) / 1000; ang += d; vel = d / dt; lastA = a; lastT = now;
  });
  const up = () => { if (!drag) return; drag = false; canvas.classList.remove('drag'); idleSince = performance.now(); vel = THREE.MathUtils.clamp(vel, -14, 14); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  let last = performance.now(), introT = 0;
  const heroRect = { top: 0, h: 1 };
  loop(section, t => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; introT = Math.min(1, introT + dt / 2.2);
    if (!drag) {
      const settling = performance.now() - idleSince > 900 && Math.abs(vel) < 1.2;
      if (settling) { // доводка: эмблема собирается в исходное положение
        const target = Math.round(ang / (2 * Math.PI)) * 2 * Math.PI; vel = damp(vel, 0, 4, dt); ang = damp(ang, target, 2.6, dt);
      } else { vel *= Math.exp(-1.6 * dt); ang += vel * dt; }
    }
    const intro = 1 - Math.pow(1 - introT, 4);
    const a1 = ang + (1 - intro) * -2.4;
    g1.rotation.z = a1; g2.rotation.z = couple(a1);
    px = damp(px, tpx, 3, dt); py = damp(py, tpy, 3, dt);
    const sc = Math.min(1, Math.max(0, scrollY / (section.offsetHeight || 1)));
    emblem.rotation.y = px * 0.14 - sc * 0.5; emblem.rotation.x = -py * 0.08 + sc * 0.25;
    key.position.set(emblem.position.x + px * 2.6 + 0.8, emblem.position.y + py * 1.8 + 3.2, 8.5);
    rimL.position.set(-px * 3 - 2, 2.5 - py, 2.6);
    renderer.render(scene, camera);
  });
}

/* ===================== ФОРСУНКА Common Rail ===================== */
function injector() {
  const section = document.querySelector('.inj'), sticky = section.querySelector('.inj-sticky');
  const canvas = section.querySelector('.inj-canvas'), labelsEl = section.querySelector('.inj-labels');
  const steps = [...section.querySelectorAll('.inj-steps li')];
  const renderer = makeRenderer(canvas, false); renderer.setClearColor(0x131517, 1);
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 100);
  const { model, pieces, tip } = buildInjectorMD();
  const pivot = new THREE.Group(); pivot.rotation.order = 'ZXY'; pivot.add(model); scene.add(pivot);
  // слой распыла поверх 3D: на стенде форсунка «льёт»
  const spray = document.createElement('canvas'); spray.className = 'inj-spray'; spray.setAttribute('aria-hidden', 'true');
  canvas.after(spray); const sc = spray.getContext('2d');
  const drops = Array.from({ length: 420 }, () => [Math.random(), Math.random() + Math.random() + Math.random() - 1.5, 0.2 + Math.random() * 0.7, Math.floor(Math.random() * 4)]);
  // подписи: деталь, цена из прайса, точка на детали (в координатах модели)
  const X = {
    valve: { name: 'Электромагнитный клапан', price: 'Ремонт Delphi с новым клапаном — от 6 500 ₽', anchor: [0.62, 3.25, 0], side: 'r' },
    multi: { name: 'Мультипликатор', price: 'Ремонт с мультипликатором — от 7 000 ₽', anchor: [0.8, 2.4, 0], side: 'r', mside: 'l', manchor: [-0.8, 2.4, 0] },
    body: { name: 'Корпус и штуцер подачи', price: 'Проверка на стенде — от 1 000 ₽', anchor: [0.58, 0.45, 0], side: 'r' },
    needle: { name: 'Игла и пружина', price: 'Входят в ремкомплект', anchor: [-0.27, -1.1, 0], side: 'l' },
    nozzle: { name: 'Распылитель', price: 'Ремонт: распылитель + ремкомплект — от 5 000 ₽', anchor: [0.3, -3.25, 0], side: 'r' },
  };
  const lbls = {};
  for (const [k, v] of Object.entries(X)) {
    const el = document.createElement('div'); el.className = 'lbl' + (v.side === 'l' ? ' left' : '');
    const pr = v.price.replace(/(\d) (\d)/g, '$1\u00a0$2').replace(/от (\d)/, 'от\u00a0$1').replace(/ ₽/, '\u00a0₽');
    el.innerHTML = `<i></i><div><strong>${v.name}</strong><em>${pr}</em></div>`; labelsEl.appendChild(el); lbls[k] = el;
  }
  let camZ = 17, fracX = 0, W = 1, H = 1, dpr = 1;
  const visW = z => 2 * z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  function layout() {
    W = sticky.clientWidth; H = sticky.clientHeight; renderer.setSize(W, H, false);
    dpr = Math.min(devicePixelRatio, 1.5); spray.width = Math.round(W * dpr); spray.height = Math.round(H * dpr);
    camera.aspect = W / H; const small = isSmall();
    camZ = small ? 19 : 17; camera.position.set(0, 0, camZ); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    fracX = small ? 0 : 0.17;
  }
  layout(); addEventListener('resize', layout);
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const band = (p, a, b) => (p - a) / (b - a);
  let pS = 0, last = performance.now(), px = 0, tpx = 0, sec = 0;
  section.addEventListener('pointermove', e => { tpx = e.clientX / innerWidth * 2 - 1; });
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  function drawSpray(amount, after) {
    sc.setTransform(dpr, 0, 0, dpr, 0, 0); sc.clearRect(0, 0, W, H);
    if (amount < 0.01) return;
    v3.copy(tip); model.localToWorld(v3); v3.project(camera);
    v4.set(0, -4.6, 0); model.localToWorld(v4); v4.project(camera);
    const x0 = (v3.x + 1) / 2 * W, y0 = (1 - v3.y) / 2 * H, x1 = (v4.x + 1) / 2 * W, y1 = (1 - v4.y) / 2 * H;
    const dir = Math.atan2(y1 - y0, x1 - x0), size = Math.min(W, H) * (isSmall() ? 0.2 : 0.17);
    // до ремонта факел рваный и кривой, после — ровный конус
    const angles = after ? [-0.34, -0.12, 0.12, 0.34] : [-0.42, -0.2, 0.05, 0.5];
    const power = after ? [1, 1, 1, 1] : [1, 0.35, 0.9, 0.55];
    sc.save(); sc.translate(x0, y0); sc.rotate(dir); sc.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      sc.save(); sc.rotate(angles[i]);
      const L = size * power[i], grad = sc.createLinearGradient(0, 0, L, 0);
      grad.addColorStop(0, 'rgba(255,236,196,.85)'); grad.addColorStop(.22, 'rgba(246,170,60,.42)'); grad.addColorStop(.65, 'rgba(240,140,28,.07)'); grad.addColorStop(1, 'rgba(240,150,30,0)');
      sc.fillStyle = grad;
      for (const n of [.03, .08, .17]) { sc.globalAlpha = amount * (n > .04 ? .45 : .7); sc.beginPath(); sc.moveTo(-2, 0); sc.lineTo(L, L * n); sc.lineTo(L, -L * n); sc.fill(); }
      sc.restore();
    }
    for (const [n, e, r, i] of drops) {
      const u = (n + sec * .82) % 1, a = angles[i] + e * (after ? .05 + .12 * u : .1 + .3 * u), L = size * power[i];
      sc.globalAlpha = amount * Math.pow(1 - u, 1.2) * .9; sc.fillStyle = i % 2 ? '#f6a83a' : '#ffe0a8';
      const d = after ? 1 : 1.6;
      sc.fillRect(Math.cos(a) * u * L, Math.sin(a) * u * L, r * 1.7 * d, r * 1.3 * d);
    }
    sc.restore();
  }
  loop(section, t => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!reduce) sec += dt;
    const r = section.getBoundingClientRect(), span = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span)); pS = damp(pS, p, 6, dt);
    // 0–.16 стенд до · .16–.42 разборка · .42–.64 детали · .64–.84 сборка · .84–1 стенд после
    const ex = ease(band(pS, 0.16, 0.4)) * (1 - ease(band(pS, 0.64, 0.84)));
    const small = isSmall(), K = small ? 1.0 : 0.88;
    for (const k in pieces) pieces[k].g.position.set(0, pieces[k].d * ex * K, 0);
    px = damp(px, tpx, 2.5, dt);
    const spin = (reduce ? 0 : sec * 0.25) + pS * Math.PI * 1.2;
    // собранная — по диагонали, как на стенде; разобранная — почти вертикально, чтобы подписи не налезали
    pivot.rotation.set(-0.36 * (1 - ex) + 0.05, spin * (1 - ex) - 0.39 * ex + px * 0.18, (small ? -0.5 : -0.77) * (1 - ex) - 0.08 * ex);
    const cz = camZ + (small ? 9 : 13) * ex; camera.position.z = cz;
    pivot.position.set(visW(cz) * (fracX - (small ? 0 : 0.07) * ex), (small ? -0.75 * (1 - ex) - 0.1 * ex : -0.4 * ex) + (reduce ? 0 : 0.03 * Math.sin(sec * 0.8)), 0);
    pivot.scale.setScalar(small ? 0.72 + 0.2 * ex : 1.04);
    renderer.render(scene, camera);
    const before = 1 - ease(band(pS, 0.1, 0.17)), after = ease(band(pS, 0.86, 0.93));
    drawSpray(Math.max(before, after) * (1 - ex), after > before);
    const stage = pS < 0.16 ? 0 : pS < 0.42 ? 1 : pS < 0.64 ? 2 : pS < 0.84 ? 3 : 4;
    steps.forEach((li, i) => li.classList.toggle('on', i === stage));
    // подписи
    const showL = ex > 0.82;
    sticky.classList.toggle('apart', ex > 0.25);
    for (const [k, el] of Object.entries(lbls)) {
      const a = (small && X[k].manchor) || X[k].anchor; v3.set(a[0], a[1], a[2]); pieces[k].g.localToWorld(v3); v3.project(camera);
      const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; const left = ((small && X[k].mside) || X[k].side) === 'l';
      el.classList.toggle('left', left);
      el.style.setProperty('--len', (small ? 14 : 56) + 'px');
      const ew = el.offsetWidth; let lx = left ? x - ew : x;
      lx = Math.max(8, Math.min(W - ew - 8, lx));
      el.style.transform = `translate(${lx}px, ${y - 20}px)`;
      el.classList.toggle('show', showL && v3.z < 1);
    }
  });
}

hero().catch(err => { fail(); console.warn('hero 3D', err); });
injector();

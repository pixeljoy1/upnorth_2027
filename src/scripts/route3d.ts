/**
 * The route in 3D, in the brochure's drawing style: pale contour rows on night, one orange line.
 * Data contract: docs/06-3d-route.md. A walk up and down (Chanderkhani) tells its story from the places in the data file.
 * A long road or a climb gives each card its own path, `data-path` in Route3D.astro, and stops at every pass on the way.
 */
import { AmbientLight, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Fog, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer } from 'three';

import { startDash } from './dash';

interface Place { id?: string; name: string; alt: number | null; v?: number; at?: number; pass?: boolean }
interface Terrain { status: string; cols: number; rows: number; tall?: number; base?: number; size?: [number, number]; u: [number, number]; v: [number, number]; heights: number[][]; route: [number, number, number, number?][]; places: Place[] }

const NIGHT = '#151716', PALE = '#e6e2d8', ORANGE = '#e8932f';
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Twice the rows and columns, on a smooth curve through the measured heights, so that the land reads as land up close. */
function smooth(d: Terrain) {
  const twice = (a: number[]) => { const o: number[] = []; for (let i = 0; i < a.length - 1; i++) { const p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], s = a[Math.min(a.length - 1, i + 2)]; o.push(q, (9 * (q + r) - p - s) / 16); } o.push(a[a.length - 1]); return o; };
  const wide = d.heights.map(twice), out: number[][] = Array.from({ length: d.rows * 2 - 1 }, () => []);
  for (let c = 0; c < d.cols * 2 - 1; c++) twice(wide.map((row) => row[c])).forEach((h, r) => { out[r][c] = h; });
  d.heights = out; d.rows = out.length; d.cols = out[0].length;
}

export async function startRoute(box: HTMLElement, ask: () => void) {
  const canvas = box.querySelector('canvas')!;
  const data: Terrain = await (await fetch(box.dataset.route3d!)).json();
  const long = !!data.size; // a road or a climb, with its own size and its own story
  const [WIDE, DEEP] = data.size ?? [7.5, 12]; // scene units: across, along
  if (long && (navigator.hardwareConcurrency ?? 8) > 4) smooth(data); // simple phones keep the plain grid
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene();
  scene.background = new Color(NIGHT);
  scene.fog = new Fog(NIGHT, 7, 19);
  scene.add(new AmbientLight());
  const camera = new PerspectiveCamera(38, 1, 0.1, 140);

  const base = data.base ?? data.places[0].alt!, TALL = data.tall ?? 1.55 / 1000; // scene units per metre of height
  const at = (u: number, v: number, h: number) => new Vector3(u * WIDE, (h - base) * TALL, (0.5 - v) * DEEP);

  // dark land that hides what is behind it
  const land = new PlaneGeometry(1, 1, data.cols - 1, data.rows - 1);
  const pos = land.attributes.position as BufferAttribute;
  const uAt = (c: number) => mix(data.u[0], data.u[1], c / (data.cols - 1));
  const vAt = (r: number) => mix(data.v[0], data.v[1], r / (data.rows - 1));
  for (let r = 0; r < data.rows; r++) for (let c = 0; c < data.cols; c++) { const p = at(uAt(c), vAt(r), data.heights[r][c]); pos.setXYZ(r * data.cols + c, p.x, p.y, p.z); }
  const ground = new MeshBasicMaterial({ color: NIGHT, side: 2, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  // on a climb, height is the story: a faint contour every 500 m, and a bright one that rises with the climber
  const climb = data.status === 'indicative', level = { value: 0 }, rule = { value: 0.27 }, dash = startDash(box), bike = dash && box.querySelector('[data-dash=bike]');
  // the land ends softly, never as a cut-out tile
  const rim = (s: { uniforms: object; vertexShader: string; fragmentShader: string }) => {
    Object.assign(s.uniforms, { uRim: { value: [WIDE / 2, DEEP / 2] } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRim; uniform vec2 uRim;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 inner = uRim - abs(position.xz); vRim = smoothstep(0.0, 2.6, min(inner.x, inner.y));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim;');
  };
  if (long) ground.onBeforeCompile = (s) => {
    rim(s); Object.assign(s.uniforms, { uLevel: level, uBase: { value: base }, uTall: { value: TALL }, uStep: { value: climb ? 500 : 1000 }, uOwn: { value: climb ? 1 : 0 }, uRule: rule });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uLevel, uBase, uTall, uStep, uOwn, uRule;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float metre = vUp / uTall + uBase, px = max(fwidth(metre), 0.0001);
        float step500 = abs(fract(metre / uStep - 0.5) - 0.5) * uStep;
        float rule = 1.0 - smoothstep(0.6, 1.7, step500 / px);
        float under = (1.0 - smoothstep(-60.0, 0.0, metre - uLevel)) * 0.02; // ground already climbed stays a little lighter
        float now = abs(metre - uLevel), lit = 1.0 - smoothstep(1.0, 2.4, now / px), glow = exp(-now / 38.0) * 0.2;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.88, 0.83), clamp(rule * uRule + (lit * 0.95 + glow + under) * uOwn, 0.0, 1.0) * vRim);`);
  };
  scene.add(new Mesh(land, ground));

  // contour rows, in one draw
  const pairs: number[] = [];
  for (let r = 0; r < data.rows; r++) for (let c = 1; c < data.cols; c++) pairs.push(r * data.cols + c - 1, r * data.cols + c);
  const lift = new Float32Array(pos.array as Float32Array); for (let i = 1; i < lift.length; i += 3) lift[i] += 0.006;
  const rows = new BufferGeometry(); rows.setAttribute('position', new BufferAttribute(lift, 3)); rows.setIndex(pairs);
  const threads = new LineBasicMaterial({ color: PALE, transparent: true, opacity: climb ? 0.34 : long ? 0.42 : 0.62 });
  if (long) threads.onBeforeCompile = (s) => { rim(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vRim;'); };
  scene.add(new LineSegments(rows, threads));

  // route: a faint full line, and a bright one that grows. Lifted to clear the land between rows.
  const landAt = (u: number, v: number) => {
    const c = ((u - data.u[0]) / (data.u[1] - data.u[0])) * (data.cols - 1), r = ((v - data.v[0]) / (data.v[1] - data.v[0])) * (data.rows - 1);
    const c0 = Math.min(data.cols - 2, Math.max(0, Math.floor(c))), r0 = Math.min(data.rows - 2, Math.max(0, Math.floor(r)));
    const H = data.heights, k = c - c0, q = r - r0;
    return mix(mix(H[r0][c0], H[r0][c0 + 1], k), mix(H[r0 + 1][c0], H[r0 + 1][c0 + 1], k), q);
  };
  const clear = long ? 0.045 / TALL : 34;
  const line = data.route.map(([u, v, h]) => at(u, v, Math.max(h, landAt(u, v)) + clear));
  const curve = new CatmullRomCurve3(line);
  if (long) curve.arcLengthDivisions = line.length * 4;
  const SEG = long ? 1400 : 420, RAD = 6, dotted = climb;
  scene.add(new Mesh(new TubeGeometry(curve, SEG, 0.011, 4), new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: dotted ? 0.22 : 0.4 })));
  // an indicative line is drawn as dots, so that nobody takes it for a surveyed track
  const DOTS = Math.round(Math.min(260, curve.getLength() / 0.1)), tube = dotted ? new SphereGeometry(0.028, 10, 8) : new TubeGeometry(curve, SEG, long ? 0.018 : 0.03, RAD);
  const paint = new MeshBasicMaterial({ color: ORANGE, fog: false });
  const dots = dotted ? new InstancedMesh(tube, paint, DOTS + 1) : null;
  if (dots) for (let i = 0; i <= DOTS; i++) dots.setMatrixAt(i, new Matrix4().setPosition(curve.getPointAt(i / DOTS)));
  if (dots) dots.frustumCulled = false;
  scene.add(dots ?? new Mesh(tube, paint));
  // seen from far off the same line is drawn broader; behind a ridge it stays faintly visible
  const broad = long && !dotted ? new TubeGeometry(curve, SEG, 0.05, RAD) : null, broadMesh = broad && new Mesh(broad, paint);
  if (broadMesh) scene.add(broadMesh);
  const faint = long && new Mesh(new TubeGeometry(curve, SEG, dotted ? 0.022 : 0.04, 4), new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.45, depthTest: false, fog: false }));
  if (faint) scene.add(faint);
  if (long && !dotted) { const ghost = new Mesh(tube, new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.3, depthTest: false, fog: false })); ghost.renderOrder = 2; scene.add(ghost); }
  // kilometres of road at a share of the line
  const kmAt = (s: number) => { if (!dash) return 0; const x = curve.getUtoTmapping(Math.min(1, Math.max(0, s)), 0) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(x)); return mix(dash.ride.at[i], dash.ride.at[i + 1], x - i); };
  if (bike && dash && !dotted) { // the road takes the colour of its gradient, as in the profile
    const steps = ['#a5a298', PALE, '#f3cf97', ORANGE, '#dc6a1f', '#cf3f14'].map((c) => new Color(c)), g = dash.ride.g;
    for (const [shape, sides] of [[tube, RAD], [broad!, RAD]] as const) { const colors = new Float32Array((SEG + 1) * (sides + 1) * 3); for (let i = 0; i <= SEG; i++) { const v = g[Math.min(g.length - 1, Math.round(kmAt(i / SEG) / dash.ride.step))], c = steps[v < 0 ? 0 : v < 2 ? 1 : v < 4 ? 2 : v < 6 ? 3 : v < 8 ? 4 : 5]; for (let k = 0; k <= sides; k++) c.toArray(colors, (i * (sides + 1) + k) * 3); } shape.setAttribute('color', new BufferAttribute(colors, 3)); }
    paint.vertexColors = true; paint.color.set('#ffffff');
  }
  const grow = (share: number) => { if (dots) dots.count = Math.floor(DOTS * share + 0.001) + 1; else { tube.setDrawRange(0, Math.floor(SEG * share) * RAD * 6); broad?.setDrawRange(0, Math.floor(SEG * share) * RAD * 6); } };
  const walker = new Mesh(new SphereGeometry(long ? 0.065 : 0.085, 20, 14), new MeshBasicMaterial({ color: '#ffffff', fog: false, depthTest: !long, transparent: long }));
  walker.renderOrder = 3; scene.add(walker);

  // places, as real text over the canvas
  const v0 = data.route[0][1], v1 = data.route[data.route.length - 1][1];
  const lengths = curve.getLengths(400);
  const along = (v: number) => { // share of the walked distance at which the route reaches v
    let best = 0, gap = Infinity;
    for (let i = 0; i <= 400; i++) { const p = curve.getPoint(i / 400); const d = Math.abs(0.5 - p.z / DEEP - v); if (d < gap) { gap = d; best = i; } }
    return lengths[best] / lengths[400];
  };
  const tags = box.querySelector('.route3d-tags')!;
  const share = (i: number) => { const d = curve.arcLengthDivisions, l = curve.getLengths(); return l[Math.round((i / (line.length - 1)) * d)] / l[d]; };
  const seen: Vector3[] = [], pins: Mesh[] = [];
  const pinPaint = new MeshBasicMaterial({ color: ORANGE, fog: false });
  const places = data.places.map((p) => {
    const s = p.at !== undefined ? share(p.at) : p.v! <= v0 ? 0 : p.v! >= v1 ? 1 : along(p.v!);
    const w = curve.getPointAt(s), again = seen.some((q) => q.distanceTo(w) < 0.02); seen.push(w); // a road may come back to a town
    const el = document.createElement('div'); el.className = `route3d-tag${p.pass ? ' pass' : ''}`;
    const b = document.createElement('b'); b.textContent = p.name; el.append(b);
    if (p.alt) { const m = document.createElement('small'); m.textContent = `${p.alt.toLocaleString('en-IN')} m`; el.append(m); }
    if (!again) { tags.append(el); const pin = new Mesh(new SphereGeometry(long && !p.pass ? 0.042 : 0.05, 14, 10), pinPaint); pin.position.copy(w); scene.add(pin); pins.push(pin); }
    return { ...p, s, el, w, again, wide: 0 };
  });
  for (const p of places) p.wide = p.el.offsetWidth;

  // the story: overview, one leg up for each place, then all the way down
  const stops = places.map((p) => p.s);
  const steps = [...box.querySelectorAll<HTMLElement>('.route3d-step')];
  const paths = long
    ? steps.map((el) => (el.dataset.path ?? '').split(' ').filter(Boolean).map((id) => places.findIndex((p) => p.id === id)))
    : [[0], ...stops.slice(1).map((_, i) => [i, i + 1]), [places.length - 1, 0]];
  // one card's path as a timeline of [when, share of the route, place it rests at]: longer stretches take longer, and every pass gets a rest
  const lines = paths.map((ids) => {
    const at = ids.length ? ids : [0], t: [number, number, number][] = [[0, stops[at[0]], at[0]]]; let now = 0;
    for (let i = 1; i < at.length; i++) { now += 0.05 + Math.sqrt(Math.abs(stops[at[i]] - stops[at[i - 1]])); t.push([now, stops[at[i]], at[i]]); if (i < at.length - 1) { now += places[at[i]].pass ? 0.12 : 0.025; t.push([now, stops[at[i]], at[i]]); } }
    return t.map(([w, s, p]) => [now ? w / now : 0, s, p] as [number, number, number]);
  });
  const furthest = lines.map((_, n) => Math.max(...lines.slice(0, n).flat().map((q) => q[1]), 0));
  // the distance covered before each card, and within it
  const legs = lines.map((l) => l.slice(1).map((q, i) => Math.abs(kmAt(q[1]) - kmAt(l[i][1])))), before = legs.map((_, n) => legs.slice(0, n).flat().reduce((a, b) => a + b, 0)), journey = legs.flat().reduce((a, b) => a + b, 0);
  const hudDay = box.querySelector('[data-hud-day]')!, hudAlt = box.querySelector('[data-hud-alt]')!;
  const altitude = (s: number) => {
    if (long) { const x = curve.getUtoTmapping(s, 0) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(x)); return mix(data.route[i][3]!, data.route[i + 1][3]!, x - i); }
    let i = 1; while (i < places.length - 1 && s > stops[i]) i++; const k = Math.min(1, Math.max(0, (s - stops[i - 1]) / (stops[i] - stops[i - 1]))); return mix(places[i - 1].alt!, places[i].alt!, k);
  };
  // the ground under the line, for the contour that rises
  const groundAt = (s: number) => { const x = curve.getUtoTmapping(s, 0) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(x)), q = (j: number) => landAt(data.route[j][0], data.route[j][1]); return mix(q(i), q(i + 1), x - i); };
  const scale = box.querySelector<HTMLElement>('.height'), hudGain = box.querySelector('[data-hud-gain]');
  const lowest = places[0].alt ?? altitude(0), highest = places[places.length - 1].alt ?? 0, startKnown = places[0].alt != null;
  // a slow, smoothed sense of which way the road runs, so that the view leans with it and never spins
  const LEAN = 120, lean = Array.from({ length: LEAN + 1 }, (_, i) => { const a = curve.getPointAt(Math.max(0, i / LEAN - 0.05)), b = curve.getPointAt(Math.min(1, i / LEAN + 0.05)); return (b.x - a.x) / (Math.hypot(b.x - a.x, b.z - a.z) || 1); });
  const leanAt = (s: number) => { const x = Math.min(LEAN - 0.001, s * LEAN), i = Math.floor(x); return mix(lean[i], lean[i + 1], x - i); };

  // on a climb the view swings until the summit stands ahead, stays low, and never dips into a hillside
  const summitAt = line[line.length - 1];
  const AIM = 120, aim = Array.from({ length: AIM + 1 }, (_, i) => { const p = curve.getPointAt(i / AIM), x = summitAt.x - p.x, z = summitAt.z - p.z, far = Math.hypot(x, z); return { a: Math.max(-1.25, Math.min(1.25, Math.atan2(-x, Math.max(0.35, -z)))), k: Math.min(1, far / 2.5) }; });
  for (let i = AIM - 1; i >= 0; i--) if (aim[i].k < 1 && i > AIM * 0.5) aim[i].a = aim[i].a * aim[i].k + aim[i + 1].a * (1 - aim[i].k);
  const calm = aim.map((_, i) => { let sum = 0, n = 0; for (let k = -10; k <= 10; k++) { const q = aim[Math.min(AIM, Math.max(0, i + k))]; sum += q.a; n++; } return sum / n; });
  const aimAt = (s: number) => { const x = Math.min(AIM - 0.001, s * AIM), i = Math.floor(x); return mix(calm[i], calm[i + 1], x - i); };
  const inland = (x: number, z: number) => { const u = x / WIDE, v = 0.5 - z / DEEP; return Math.abs(u) > 0.5 || v < 0 || v > 1 ? -9 : (landAt(u, v) - base) * TALL; };
  const clearView = () => { for (let i = 1; i <= 10; i++) { const t = i / 10, y = inland(mix(spot.x, eye.x, t), mix(spot.z, eye.z, t)) + 0.12 + 0.35 * t; eye.y = Math.max(eye.y, spot.y + (y - spot.y) / t); } };

  // drag to look around; scrolling brings the view home
  let turn = 0, dragging = false, startX = 0, startTurn = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; startX = e.clientX; startTurn = turn; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) { turn = Math.max(-1.1, Math.min(1.1, startTurn + (e.clientX - startX) * 0.004)); ask(); } });
  const drop = () => { dragging = false; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  let w = 0, h = 0, lastScroll = scrollY;
  const size = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 900 ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  canvas.addEventListener('webglcontextlost', () => box.classList.add('flat'));

  // names on a long road: the place we stand at first, then passes, then the rest where there is room
  const label = (s: number, near: number, small: boolean, standing?: string) => {
    const boxes: number[][] = [];
    const rank = (p: (typeof places)[number]) => (p.id === standing ? 0 : near > 0.4 ? Math.abs(p.s - s) + (p.pass ? 0 : 0.1) - (climb && p.alt ? 0.05 : 0) : (p.pass || p === places[0] || p === places[places.length - 1] ? 1 : p.alt ? 1.5 : 2));
    for (const p of [...places].sort((a, b) => rank(a) - rank(b))) {
      if (p.again) continue;
      const q = p.w.clone().project(camera), x = (q.x * 0.5 + 0.5) * w, y = (-q.y * 0.5 + 0.5) * h, half = p.wide / 2 + 8;
      const room = [x - half, y - 62, x + half, y - 10], card = !small && near > 0.5 && x - half < 470 && y > h * 0.25 && y < h * 0.8;
      const inside = q.z < 1 && x > half + 12 && x < w - half - 12 && y > (!small ? 176 : near < 0.4 ? 290 : 200) && y < h - 40 && !card && !(climb && !small && x + half > w - 250) && !(dash && (small ? y < 390 : x + half > w - 350 || y > h - 250)) && !(y < 250 && x + half > w - (small ? 200 : 330)) && (near < 0.4 || p.w.distanceTo(walker.position) < 5.5)
        && !boxes.some((b) => room[0] < b[2] && b[0] < room[2] && room[1] < b[3] && b[1] < room[3]);
      if (inside) boxes.push(room);
      p.el.style.opacity = inside ? '1' : '0';
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - ${p.id === standing ? 22 : 14}px))`;
    }
  };

  // the opening view: stand just far enough back for the whole route to fit beside the title and above the enquiry bar
  const HIGH = dotted ? 0.22 : 0.72, whole = { x: 0, z: 0, dist: 20, for: 0 };
  const fit = (small: boolean) => {
    const [l, r, b, t] = small ? (dash ? [-0.8, 0.8, -0.7, bike ? -0.28 : -0.33] : [-0.84, dotted ? 0.56 : 0.84, -0.5, 0.14]) : dash ? [-0.24, 0.42, -0.34, 0.56] : [-0.24, dotted ? 0.36 : 0.72, -0.56, dotted ? 0.44 : 0.56], some = line.filter((_, i) => i % 12 === 0).concat(line[line.length - 1]);
    whole.x = whole.z = 0; whole.dist = 20;
    for (let i = 0; i < 30; i++) {
      const d = whole.dist, a = 0.12; camera.position.set(whole.x + Math.sin(a) * Math.cos(HIGH) * d, 0.4 + Math.sin(HIGH) * d, whole.z + Math.cos(a) * Math.cos(HIGH) * d); camera.lookAt(whole.x, 0.4, whole.z); camera.updateMatrixWorld();
      const xs = some.map((p) => p.clone().project(camera)), x0 = Math.min(...xs.map((p) => p.x)), x1 = Math.max(...xs.map((p) => p.x)), y0 = Math.min(...xs.map((p) => p.y)), y1 = Math.max(...xs.map((p) => p.y));
      whole.dist = Math.min(80, Math.max(6, d * mix(1, Math.max((x1 - x0) / (r - l), (y1 - y0) / (t - b)), 0.6)));
      const half = Math.tan((camera.fov * Math.PI) / 360) * d;
      whole.x += ((x0 + x1) / 2 - (l + r) / 2) * half * camera.aspect * 0.7; whole.z -= (((y0 + y1) / 2 - (b + t) / 2) * half * 0.7) / Math.sin(HIGH);
    }
    whole.for = camera.aspect;
  };

  const shift = (near: number, small: boolean) => { camera.setViewOffset(w, h, 0, h * (small ? mix(-0.09, 0.09, near) : 0.06), w, h); };
  let close = 0;
  const eye = new Vector3(), look = new Vector3(), spot = new Vector3();
  box.classList.add('live');
  box.querySelector<HTMLElement>('.route3d-flat')!.hidden = true;

  return () => {
    const r = box.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    size();
    if (!dragging && scrollY !== lastScroll) turn *= 0.9;
    lastScroll = scrollY;

    // which step, and how far through it
    const f = Math.max(0, Math.min(steps.length - 0.001, (-r.top + innerHeight * 0.45) / innerHeight));
    const n = Math.min(steps.length - 1, Math.floor(f));
    const last = n === steps.length - 1;
    const go = Math.min(1, Math.max(0, (f - n) / 0.86));
    const story = lines[Math.min(n, lines.length - 1)], summit = long && last && story.length > 1 && !!places[story[story.length - 1][2]].pass; // the last card may end on top: climb, then draw back
    const k = ease(summit ? Math.min(1, go / 0.6) : go);
    let q = 1; while (q < story.length - 1 && k > story[q][0]) q++;
    const [t0, s0, p0] = story[Math.max(0, q - 1)], [t1, s1, p1] = story[Math.min(q, story.length - 1)];
    const part = t1 > t0 ? (k - t0) / (t1 - t0) : 0;
    const s = mix(s0, s1, story.length > 2 ? ease(part) : part);
    const rest = part < 0.02 || s0 === s1 ? p0 : part > 0.98 ? p1 : -1; // standing at a place
    grow(last ? 1 : Math.max(furthest[n], ...story.filter((x) => x[0] <= k).map((x) => x[1]), s));
    curve.getPointAt(s, spot); walker.position.copy(spot);
    const here = rest >= 0 ? places[rest] : null, tall = here?.alt ?? altitude(s), about = dotted && !here?.alt;
    hudAlt.textContent = `${(about ? Math.round(tall / 100) * 100 : Math.round(tall)).toLocaleString('en-IN')} m`;
    if (climb) {
      level.value = groundAt(s);
      scale?.style.setProperty('--at', String(Math.max(0, Math.min(1, (tall - lowest) / (highest - lowest)))));
      if (hudGain) { const gain = Math.max(0, tall - lowest), round = about || !startKnown ? 100 : 10; hudGain.textContent = `${(Math.round(gain / round) * round).toLocaleString('en-IN')} m above the start`; }
      scale?.querySelectorAll<HTMLElement>('li').forEach((li) => li.classList.toggle('on', li.dataset.stop === here?.id));
    }
    if (dash) { const km = kmAt(s), i = Math.max(1, Math.min(q, story.length - 1)), done = story.length > 1 ? legs[n].slice(0, i - 1).reduce((a, b) => a + b, 0) + Math.abs(km - kmAt(s0)) : 0; dash.set({ km, ridden: before[n] + done, total: journey, stage: done, far: kmAt(Math.max(furthest[n], ...story.filter((x) => x[0] <= k).map((x) => x[1]), s)), back: s1 < s0, moving: s1 !== s0 && rest < 0 }); }
    hudDay.textContent = here?.pass ? here.name : steps[n].dataset.day ?? (n === 0 ? 'Start' : `Day ${n}`);

    // overview first, then close behind the walker, then back out for the way down
    const near = n === 0 ? 0 : n === 1 ? k : last ? 1 - (summit ? ease(Math.max(0, (go - 0.6) / 0.4)) : k) * 0.85 : 1;
    const small = w < 900;
    if (!climb) rule.value = 0.17 * near;
    if (dash && whole.for !== camera.aspect) { shift(0, small); fit(small); } // instruments take the top of a phone and the foot of a wide screen
    if (dash) shift(near, small);
    if (long) {
      const side = small ? 0 : -1.1 * near;
      if (whole.for !== camera.aspect) fit(small);
      close += ((here?.pass ? 1 : 0) - close) * 0.08; if (Math.abs((here?.pass ? 1 : 0) - close) > 0.004) ask(); // lean in at a pass
      const up = climb ? ease(Math.min(1, Math.max(0, (spot.y - line[0].y) / (summitAt.y - line[0].y) - 0.6) / 0.4)) : 0; // near the top the camera sinks below the climber, so the summit stands against the sky
      const ang = turn + mix(0.12, climb ? aimAt(s) : -0.75 * leanAt(s), near), dist = mix(whole.dist, (small ? 8.2 : 6.6) - close * 1.4, near), high = mix(HIGH, climb ? 0.26 - 0.2 * up : 0.42 - close * 0.1, near);
      look.set(mix(whole.x, spot.x + side * Math.cos(ang), near), mix(0.4, spot.y + (climb ? 0.75 - 0.6 * up : 0.3), near), mix(whole.z, spot.z - 0.6 - side * Math.sin(ang), near));
      eye.set(look.x + Math.sin(ang) * Math.cos(high) * dist, look.y + Math.sin(high) * dist, look.z + Math.cos(ang) * Math.cos(high) * dist);
      if (climb && near > 0) { const y = eye.y; clearView(); eye.y = mix(y, eye.y, near); }
      const grown = Math.max(1, dist / 7.5); walker.scale.setScalar(grown ** 0.8); for (const p of pins) p.scale.setScalar(grown ** 0.55); if (broadMesh) broadMesh.visible = dist > 11; if (faint) faint.visible = dist > 11;
      (scene.fog as Fog).near = dist * mix(0.9, 0.8, near); (scene.fog as Fog).far = dist + mix(DEEP * 0.9, climb ? 22 : 12, near);
    } else {
      const side = small ? 0 : -1.15 * near; // leave room for the card on the left
      look.set(mix(0, spot.x + side, near), mix(2.0, spot.y + 0.35, near), mix(-1.2, spot.z - 1.2, near));
      const ang = turn + mix(0.05, 0.28, near), dist = mix(small ? 17.5 : 13.2, small ? 8.4 : 6.6, near);
      eye.set(look.x + Math.sin(ang) * dist, look.y + mix(4.4, 2.7, near), look.z + Math.cos(ang) * dist);
      (scene.fog as Fog).near = dist * 0.75; (scene.fog as Fog).far = dist + 11;
    }
    camera.position.copy(eye); camera.lookAt(look);
    renderer.render(scene, camera);

    if (long) return label(s, near, small, here?.id);
    for (const p of places) {
      const q = p.w.clone().project(camera);
      const x = (q.x * 0.5 + 0.5) * w, y = (-q.y * 0.5 + 0.5) * h;
      const inside = q.z < 1 && x > 70 && x < w - 70 && y > 150 && y < h - 40;
      p.el.style.opacity = inside && (near < 0.4 || Math.abs(p.s - s) < 0.42) ? '1' : '0';
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 16px))`;
    }
  };
}

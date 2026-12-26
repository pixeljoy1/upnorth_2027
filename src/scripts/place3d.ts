/**
 * The ground around base camp. The camp stays in the middle and the view turns around it, with sight lines to what lies nearby
 * and the true skyline below. Data: scripts/build-place.mjs. Units here are kilometres; north is -z.
 */
import { BufferAttribute, BufferGeometry, Color, Fog, Mesh, MeshBasicMaterial, PerspectiveCamera, QuadraticBezierCurve3, CatmullRomCurve3, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer } from 'three';

interface Spot { id: string; name: string; kind: string; x: number; y: number; alt: number | null; km: number; to: number }
interface Land { times: number; camp: number; xs: number[]; ys: number[]; heights: number[][]; river: [number, number][]; places: Spot[] }
interface View { x: number; y: number; dist: number; head: number; pitch: number }

const NIGHT = '#151716', ORANGE = '#e8932f', RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hold = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const around = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180; // the short way round

// where the view stands for each card: the point it looks at, how far back, which way, how steep
const VIEWS: Record<string, View & { sweep: number; phone: number }> = {
  all: { x: 4, y: 12.5, dist: 78, head: -22, pitch: 42, sweep: 24, phone: 1.75 },
  river: { x: 0, y: 2.5, dist: 25, head: 4, pitch: 24, sweep: 14, phone: 1.6 },
  day: { x: 0.9, y: -1.4, dist: 13, head: 40, pitch: 40, sweep: 20, phone: 1.75 },
  valley: { x: 1.4, y: 12.5, dist: 47, head: -6, pitch: 36, sweep: 14, phone: 1.45 },
  pass: { x: 3.8, y: -2.2, dist: 23, head: 104, pitch: 26, sweep: 24, phone: 1.5 },
  peak: { x: 6, y: 18, dist: 74, head: 6, pitch: 40, sweep: 18, phone: 1.85 },
};

export async function startPlace(box: HTMLElement, ask: () => void) {
  const canvas = box.querySelector('canvas')!;
  const answer = await fetch(box.dataset.place3d!);
  if (!answer.ok) throw new Error('no ground');
  const data: Land = await answer.json(), { xs, ys, heights } = data, cols = xs.length, rows = ys.length, TALL = data.times / 1000;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene(); scene.background = new Color(NIGHT); const fog = new Fog(NIGHT, 40, 90); scene.fog = fog;
  const camera = new PerspectiveCamera(36, 1, 0.3, 220);

  const cell = (a: number[], v: number) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return [lo, hold((v - a[lo]) / (a[lo + 1] - a[lo]))]; };
  const metresAt = (x: number, y: number) => { const [c, k] = cell(xs, x), [r, q] = cell(ys, y); return mix(mix(heights[r][c], heights[r][c + 1], k), mix(heights[r + 1][c], heights[r + 1][c + 1], k), q); };
  const base = metresAt(0, 0), point = (x: number, y: number, lift = 0) => new Vector3(x, (metresAt(x, y) - base) * TALL + lift, -y);

  // the land: shaded by one low light, with a contour every 100 m and distance rings around the camp
  const flat = new Float32Array(cols * rows * 3), faces = new Uint32Array((cols - 1) * (rows - 1) * 6);
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++) { flat[i++] = xs[c]; flat[i++] = (heights[r][c] - base) * TALL; flat[i++] = -ys[r]; }
  for (let r = 0, i = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c; faces.set([a, a + 1, a + cols, a + 1, a + cols + 1, a + cols], i); i += 6; }
  const land = new BufferGeometry(); land.setAttribute('position', new BufferAttribute(flat, 3)); land.setIndex(new BufferAttribute(faces, 1)); land.computeVertexNormals();
  const light = { value: new Vector3(1, 0.6, 0) }, wave = { value: 0 }, rings = { value: 1 };
  const ground = new MeshBasicMaterial({ color: NIGHT, side: 2 });
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLight: light, uWave: wave, uRings: rings, uBase: { value: base }, uTall: { value: TALL }, uLow: { value: [xs[0], -ys[rows - 1]] }, uHigh: { value: [xs[cols - 1], -ys[0]] } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUpward;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUpward = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUpward; uniform vec3 uLight; uniform vec2 uLow, uHigh; uniform float uWave, uRings, uBase, uTall;\nfloat line(float v, float every, float wide) { float px = max(fwidth(v), 0.00001); return (1.0 - smoothstep(wide, wide + 1.0, abs(fract(v / every - 0.5) - 0.5) * every / px)) * smoothstep(3.0, 9.0, every / px); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float metre = vAt.y / uTall + uBase, away = length(vAt.xz), one = max(fwidth(away), 0.00001);
        float lit = max(dot(normalize(vUpward), normalize(uLight)), 0.0);
        float high = smoothstep(1200.0, 5600.0, metre);
        float tone = lit * lit * mix(0.07, 0.62, high) + high * 0.03;
        float marks = line(metre, 100.0, 0.1) * 0.09 + line(metre, 500.0, 0.3) * 0.2;
        vec2 inner = min(vAt.xz - uLow, uHigh - vAt.xz);
        float rim = smoothstep(0.0, 5.0, min(inner.x, inner.y));
        float ring = 0.0; for (int i = 0; i < 3; i++) { float far = i == 0 ? 5.0 : i == 1 ? 10.0 : 20.0; ring = max(ring, 1.0 - smoothstep(0.5, 1.5, abs(away - far) / one)); }
        float dash = step(0.35, fract(atan(vAt.x, vAt.z) * 57.29578 / 2.5));
        float front = smoothstep(uWave - 5.0, uWave, away) * (1.0 - step(uWave, away));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.91, 0.86), clamp(tone + marks + ring * dash * 0.55 * uRings, 0.0, 1.0) * rim);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.576, 0.184), front * front * 0.3 * rim);`);
  };
  scene.add(new Mesh(land, ground));

  // the Beas, pale, and never blue
  const water = new CatmullRomCurve3(data.river.map(([x, y]) => point(x, y, 0.06)));
  scene.add(new Mesh(new TubeGeometry(water, 420, 0.032, 5), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })));

  const tags = box.querySelector('.route3d-tags')!;
  const tag = (name: string, small?: string, kind = '') => { const el = document.createElement('div'); el.className = `route3d-tag ${kind}`; const b = document.createElement(kind === 'ring' ? 'small' : 'b'); b.textContent = name; el.append(b); if (small) { const m = document.createElement('small'); m.textContent = small; el.append(m); } tags.append(el); return el; };
  const signal = new MeshBasicMaterial({ color: ORANGE, fog: false }), ball = new SphereGeometry(1, 16, 12);
  const pin = (at: Vector3, white = false) => { const m = new Mesh(ball, white ? new MeshBasicMaterial({ color: '#ffffff', fog: false }) : signal); m.position.copy(at); scene.add(m); return m; };
  const home = point(0, 0, 0.08), camp = { at: home, el: tag('Base camp', `${data.camp.toLocaleString('en-IN')} m`, 'pass'), pin: pin(home, true) };
  const SEG = 90;
  const spots = data.places.map((p) => {
    const at = point(p.x, p.y, 0.08);
    if (p.alt) at.y = Math.max(at.y, (p.alt - base) * TALL); // a summit is a little higher than its softened ground
    const top = home.clone().lerp(at, 0.5); top.y = Math.max(home.y, at.y) + p.km * 0.12;
    for (let i = 1; i < 20; i++) { const q = home.clone().lerp(at, i / 20); top.y = Math.max(top.y, metresAt(q.x, -q.z) * TALL - base * TALL + p.km * 0.1); }
    const curve = new QuadraticBezierCurve3(home, top, at), sight = [1, 2.4].map((k) => { const g = new TubeGeometry(curve, SEG, 0.0026 * k * (p.km + 5) ** 0.75, 5), m = new Mesh(g, k === 1 ? signal : new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.16, depthWrite: false, fog: false })); m.visible = false; scene.add(m); return m; });
    return { ...p, at, sight, el: tag(p.name, p.alt ? `${p.alt.toLocaleString('en-IN')} m` : `${p.km} km`, p.alt ? 'pass' : ''), pin: pin(at) };
  });
  const circles = [5, 10, 20].map((km) => ({ km, el: tag(`${km} km`, undefined, 'ring') }));

  const steps = [...box.querySelectorAll<HTMLElement>('.route3d-step')], strip = box.querySelector<SVGElement>('.skyline svg')!, view = box.querySelector<HTMLElement>('.skyline-view')!;
  const wayOut = box.querySelector('[data-place-way]')!, degOut = box.querySelector('[data-place-deg]')!;
  const marks = [...box.querySelectorAll<SVGElement>('[data-mark]')], buttons = [...box.querySelectorAll<HTMLButtonElement>('[data-see]')];

  // drag to turn right round; press a name to look at it; scrolling takes the story up again
  let turn = 0, dragging = false, startX = 0, startTurn = 0, seen: (typeof spots)[number] | null = null, seenFrom = 0, w = 0, h = 0, lastScroll = scrollY;
  let now: View | null = null;
  const note = box.querySelector<HTMLElement>('.route3d-note')!;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; startX = e.clientX; startTurn = turn; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) { turn = startTurn - (e.clientX - startX) * 0.25; ask(); } });
  const drop = () => { dragging = false; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('webglcontextlost', () => box.classList.add('flat'));
  for (const b of buttons) b.addEventListener('click', () => { seen = spots.find((p) => p.id === b.dataset.see) ?? null; seenFrom = scrollY; turn = 0; ask(); });

  const size = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 900 ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; };
  const eye = new Vector3(), look = new Vector3();
  box.classList.add('live'); box.querySelector<HTMLElement>('.route3d-flat')!.hidden = true;

  return () => {
    const r = box.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    size();
    const small = w < 900;
    if (!dragging && scrollY !== lastScroll) turn = around(turn) * 0.9;
    lastScroll = scrollY; if (seen && Math.abs(scrollY - seenFrom) > innerHeight * 0.25) seen = null;

    // the card we are at, and how far through it; on a phone each one is taller than the screen, so the ground is seen before its card arrives
    const probe = innerHeight * 0.45, tops = steps.map((el) => el.getBoundingClientRect()), n = Math.max(0, tops.findLastIndex((q) => q.top <= probe)), go = Math.min(0.999, hold((probe - tops[n].top) / tops[n].height)), f = n + go, id = steps[n].dataset.step!;
    // each view turns slowly while its card is read, then moves on to the next in the last third
    const here = VIEWS[id], next = VIEWS[steps[Math.min(n + 1, steps.length - 1)].dataset.step!], move = n < steps.length - 1 ? ease(hold((go - 0.66) / 0.34)) : 0;
    const from = here.head + here.sweep * hold(go / 0.66), far = Math.exp(mix(Math.log(here.dist * (small ? here.phone : 1)), Math.log(next.dist * (small ? next.phone : 1)), move));
    const want: View = seen
      ? { x: seen.x * 0.5, y: seen.y * 0.5, dist: Math.max(8, seen.km * (small ? 2.4 : 1.6)), head: seen.to, pitch: 24 }
      : { x: mix(here.x, next.x, move), y: mix(here.y, next.y, move), dist: far, head: from + around(next.head - from) * move, pitch: mix(here.pitch, next.pitch, move) };
    want.head += turn;
    if (!now) now = { ...want };
    const k = dragging ? 0.5 : 0.14, off = Math.abs(around(want.head - now.head)) + Math.abs(want.dist - now.dist) + Math.abs(want.x - now.x) + Math.abs(want.y - now.y) + Math.abs(want.pitch - now.pitch);
    note.style.opacity = n ? '0' : '1';
    now = off < 0.03 ? { ...want } : { x: mix(now.x, want.x, k), y: mix(now.y, want.y, k), dist: mix(now.dist, want.dist, k), head: now.head + around(want.head - now.head) * k, pitch: mix(now.pitch, want.pitch, k) };
    if (off >= 0.03) ask();

    const a = now.head * RAD, p = now.pitch * RAD, d = now.dist;
    look.copy(point(now.x, now.y)); look.y = mix(look.y, 0.6, 0.6);
    eye.set(look.x - Math.sin(a) * Math.cos(p) * d, look.y + Math.sin(p) * d, look.z + Math.cos(a) * Math.cos(p) * d);
    if (eye.x > xs[0] && eye.x < xs[cols - 1] && -eye.z > ys[0] && -eye.z < ys[rows - 1]) eye.y = Math.max(eye.y, (metresAt(eye.x, -eye.z) - base) * TALL + 0.9);
    camera.position.copy(eye); camera.lookAt(look); camera.setViewOffset(w, h, small ? 0 : -w * 0.13, small ? (n ? h * -0.1 : h * -0.03) : h * 0.08, w, h); camera.updateMatrixWorld();
    fog.near = d * 1.15; fog.far = d + 46;
    // the light goes round with the story, from the east by way of the south to the west
    const sun = mix(75, 285, f / steps.length) * RAD; light.value.set(Math.sin(sun), 0.75, -Math.cos(sun));
    wave.value = n === 0 && !seen ? go * 48 : 0; rings.value = 1;

    const active = seen ? [seen] : spots.filter((q) => q.kind === id);
    spots.forEach((q) => {
      const i = active.indexOf(q), grown = seen ? 1 : ease(hold((go + (n ? 0.12 : 0) - 0.08 * i) / 0.4)), on = i >= 0 && grown > 0;
      for (const m of q.sight) { m.visible = on; m.geometry.setDrawRange(0, Math.floor(SEG * grown) * 30); }
      const shown = i >= 0 || (n === 0 && !!q.alt); q.pin.visible = shown; q.pin.scale.setScalar(d * 0.0052);
    });
    camp.pin.scale.setScalar(d * 0.0068);

    // names, kept apart: camp first, then what the card is about, then the rings
    const taken: number[][] = [], put = (el: HTMLElement, at: Vector3, show: boolean, gap = 12, under = false) => {
      const q = at.clone().project(camera), x = (q.x * 0.5 + 0.5) * w, y = (-q.y * 0.5 + 0.5) * h, wide = el.offsetWidth, tall = el.offsetHeight, side = tall / 2 + gap;
      // above the point if there is room, else beside it
      const mid = Math.abs(x - w / 2) < w / 2 ? Math.max(9, Math.min(w - wide - 9, x - wide / 2)) : x - wide / 2;
      const tries = [[mid, y - tall - gap], [x + side, y - tall / 2], [x - side - wide, y - tall / 2], [mid, y + gap]];
      if (under) tries.unshift(tries.pop()!);
      const free = show && q.z < 1 ? tries.find(([l, t]) => { const e = l + wide, b = t + tall; return l > 8 && e < w - 8 && t > (small ? 228 : 112) && b < h - (small ? 60 : 262) && !(!small && n > 0 && l < 480) && !(!small && e > w - 200 && t < 250) && !taken.some((k) => l - 8 < k[2] && k[0] < e + 8 && t - 2 < k[3] && k[1] < b + 2); }) : undefined;
      if (free) { taken.push([free[0], free[1], free[0] + wide, free[1] + tall]); el.style.transform = `translate(${free[0].toFixed(1)}px, ${free[1].toFixed(1)}px)`; }
      el.style.opacity = free ? '1' : '0';
    };
    // no name may cover the point of another
    for (const q of [...spots.filter((q) => q.pin.visible).map((q) => q.at), camp.at]) { const v = q.clone().project(camera), x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h; taken.push([x - 5, y - 5, x + 5, y + 5]); }
    put(camp.el, camp.at, true, 12, true);
    for (const q of [...spots].sort((s, t) => Number(active.includes(t)) - Number(active.includes(s)))) put(q.el, q.at, active.includes(q) || (n === 0 && !!q.alt));
    for (const c of circles) { const g = (now.head + 128) * RAD, x = Math.sin(g) * c.km, y = Math.cos(g) * c.km; put(c.el, point(Math.max(xs[0], Math.min(xs[cols - 1], x)), Math.max(ys[0], Math.min(ys[rows - 1], y))), c.km < d * 0.62 && c.km > d * 0.09, 4); }

    const head = ((now.head % 360) + 360) % 360, unit = strip.getBoundingClientRect().width / 1080;
    strip.style.transform = `translateX(${(view.clientWidth / 2 - (360 + head) * unit).toFixed(1)}px)`;
    wayOut.textContent = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(head / 45) % 8]; degOut.textContent = `${Math.round(head) % 360}°`;
    for (const m of marks) m.classList.toggle('on', active.some((q) => q.id === m.dataset.mark));
    for (const b of buttons) b.setAttribute('aria-pressed', String(seen?.id === b.dataset.see));
    renderer.render(scene, camera);
  };
}

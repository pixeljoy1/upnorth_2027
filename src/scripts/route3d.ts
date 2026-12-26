/**
 * The route in 3D, in the brochure's drawing style: pale contour rows on night, one orange line.
 * Data contract: docs/06-3d-route.md. Nothing here is specific to Chanderkhani except the four-day story in `legs`,
 * which is worked out from the places in the data file.
 */
import { AmbientLight, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Fog, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer } from 'three';

interface Terrain { cols: number; rows: number; tall?: number; u: [number, number]; v: [number, number]; heights: number[][]; route: [number, number, number][]; places: { name: string; alt: number; v: number }[] }

const NIGHT = '#151716', PALE = '#e6e2d8', ORANGE = '#e8932f';
const WIDE = 7.5, DEEP = 12; // scene units: across, along
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export async function startRoute(box: HTMLElement, ask: () => void) {
  const canvas = box.querySelector('canvas')!;
  const data: Terrain = await (await fetch(box.dataset.route3d!)).json();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene();
  scene.background = new Color(NIGHT);
  scene.fog = new Fog(NIGHT, 7, 19);
  scene.add(new AmbientLight());
  const camera = new PerspectiveCamera(38, 1, 0.1, 60);

  const base = data.places[0].alt, TALL = data.tall ?? 1.55 / 1000; // scene units per metre of height
  const at = (u: number, v: number, h: number) => new Vector3(u * WIDE, (h - base) * TALL, (0.5 - v) * DEEP);

  // dark land that hides what is behind it
  const land = new PlaneGeometry(1, 1, data.cols - 1, data.rows - 1);
  const pos = land.attributes.position as BufferAttribute;
  const uAt = (c: number) => mix(data.u[0], data.u[1], c / (data.cols - 1));
  const vAt = (r: number) => mix(data.v[0], data.v[1], r / (data.rows - 1));
  for (let r = 0; r < data.rows; r++) for (let c = 0; c < data.cols; c++) { const p = at(uAt(c), vAt(r), data.heights[r][c]); pos.setXYZ(r * data.cols + c, p.x, p.y, p.z); }
  scene.add(new Mesh(land, new MeshBasicMaterial({ color: NIGHT, side: 2, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })));

  // contour rows
  const thin = new LineBasicMaterial({ color: PALE, transparent: true, opacity: 0.62 });
  for (let r = 0; r < data.rows; r++) {
    const row = new Float32Array(data.cols * 3);
    for (let c = 0; c < data.cols; c++) { const i = r * data.cols + c; row.set([pos.getX(i), pos.getY(i) + 0.006, pos.getZ(i)], c * 3); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(row, 3));
    scene.add(new Line(g, thin));
  }

  // route: a faint full line, and a bright one that grows. Lifted to clear the land between rows.
  const landAt = (u: number, v: number) => {
    const c = ((u - data.u[0]) / (data.u[1] - data.u[0])) * (data.cols - 1), r = ((v - data.v[0]) / (data.v[1] - data.v[0])) * (data.rows - 1);
    const c0 = Math.min(data.cols - 2, Math.max(0, Math.floor(c))), r0 = Math.min(data.rows - 2, Math.max(0, Math.floor(r)));
    const H = data.heights, k = c - c0, q = r - r0;
    return mix(mix(H[r0][c0], H[r0][c0 + 1], k), mix(H[r0 + 1][c0], H[r0 + 1][c0 + 1], k), q);
  };
  const line = data.route.map(([u, v, h]) => at(u, v, Math.max(h, landAt(u, v)) + 34));
  const curve = new CatmullRomCurve3(line);
  const SEG = 420, RAD = 6;
  scene.add(new Mesh(new TubeGeometry(curve, SEG, 0.011, 4), new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.4 })));
  const tube = new TubeGeometry(curve, SEG, 0.03, RAD);
  scene.add(new Mesh(tube, new MeshBasicMaterial({ color: ORANGE, fog: false })));
  const walker = new Mesh(new SphereGeometry(0.085, 20, 14), new MeshBasicMaterial({ color: '#ffffff', fog: false }));
  scene.add(walker);

  // places, as real text over the canvas
  const v0 = data.route[0][1], v1 = data.route[data.route.length - 1][1];
  const lengths = curve.getLengths(400);
  const along = (v: number) => { // share of the walked distance at which the route reaches v
    let best = 0, gap = Infinity;
    for (let i = 0; i <= 400; i++) { const p = curve.getPoint(i / 400); const d = Math.abs(0.5 - p.z / DEEP - v); if (d < gap) { gap = d; best = i; } }
    return lengths[best] / lengths[400];
  };
  const tags = box.querySelector('.route3d-tags')!;
  const places = data.places.map((p) => {
    const s = p.v <= v0 ? 0 : p.v >= v1 ? 1 : along(p.v);
    const el = document.createElement('div'); el.className = 'route3d-tag';
    const b = document.createElement('b'); b.textContent = p.name; const m = document.createElement('small'); m.textContent = `${p.alt.toLocaleString('en-IN')} m`;
    el.append(b, m); tags.append(el);
    const pin = new Mesh(new SphereGeometry(0.05, 14, 10), new MeshBasicMaterial({ color: ORANGE, fog: false })); const w = curve.getPointAt(s); pin.position.copy(w); scene.add(pin);
    return { ...p, s, el, w };
  });

  // the story: overview, one leg up for each place, then all the way down
  const stops = places.map((p) => p.s);
  const legs = [[0, 0], ...stops.slice(1).map((s, i) => [stops[i], s]), [1, 0]];
  const steps = [...box.querySelectorAll<HTMLElement>('.route3d-step')];
  const hudDay = box.querySelector('[data-hud-day]')!, hudAlt = box.querySelector('[data-hud-alt]')!;
  const altitude = (s: number) => { let i = 1; while (i < places.length - 1 && s > stops[i]) i++; const k = Math.min(1, Math.max(0, (s - stops[i - 1]) / (stops[i] - stops[i - 1]))); return mix(places[i - 1].alt, places[i].alt, k); };

  // drag to look around; scrolling brings the view home
  let turn = 0, dragging = false, startX = 0, startTurn = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; startX = e.clientX; startTurn = turn; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (dragging) { turn = Math.max(-1.1, Math.min(1.1, startTurn + (e.clientX - startX) * 0.004)); ask(); } });
  const drop = () => { dragging = false; };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  let w = 0, h = 0, lastScroll = scrollY;
  const size = () => { const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 900 ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  canvas.addEventListener('webglcontextlost', () => box.classList.add('flat'));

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
    const k = ease(Math.min(1, Math.max(0, (f - n) / 0.86)));
    const [a, b] = legs[Math.min(n, legs.length - 1)];
    const s = mix(a, b, k);
    const reached = n === legs.length - 1 ? 1 : s;
    tube.setDrawRange(0, Math.floor(SEG * reached) * RAD * 6);
    curve.getPointAt(s, spot); walker.position.copy(spot);
    hudAlt.textContent = `${Math.round(altitude(s)).toLocaleString('en-IN')} m`;
    hudDay.textContent = n === 0 ? 'Start' : `Day ${n}`;

    // overview first, then close behind the walker, then back out for the way down
    const near = n === 0 ? 0 : n === 1 ? k : n === legs.length - 1 ? 1 - k * 0.85 : 1;
    const small = w < 900;
    const side = small ? 0 : -1.15 * near; // leave room for the card on the left
    look.set(mix(0, spot.x + side, near), mix(2.0, spot.y + 0.35, near), mix(-1.2, spot.z - 1.2, near));
    const ang = turn + mix(0.05, 0.28, near), dist = mix(small ? 17.5 : 13.2, small ? 8.4 : 6.6, near);
    eye.set(look.x + Math.sin(ang) * dist, look.y + mix(4.4, 2.7, near), look.z + Math.cos(ang) * dist);
    (scene.fog as Fog).near = dist * 0.75; (scene.fog as Fog).far = dist + 11;
    camera.position.copy(eye); camera.lookAt(look);
    renderer.render(scene, camera);

    for (const p of places) {
      const q = p.w.clone().project(camera);
      const x = (q.x * 0.5 + 0.5) * w, y = (-q.y * 0.5 + 0.5) * h;
      const inside = q.z < 1 && x > 70 && x < w - 70 && y > 150 && y < h - 40;
      p.el.style.opacity = inside && (near < 0.4 || Math.abs(p.s - s) < 0.42) ? '1' : '0';
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 16px))`;
    }
  };
}

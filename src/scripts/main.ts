/** All page behaviour. Each part looks for its own markup and does nothing without it. Rules: docs/03-interaction-and-motion.md. */
const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T & HTMLElement>(q)];
const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T & HTMLElement>(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 900px)');
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/* one scroll loop for everything that follows the page */
const followers: (() => void)[] = [];
let queued = false;
const tick = () => { queued = false; followers.forEach((f) => f()); };
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);

/* ---- header ---- */
const head = $('[data-head]')!;
const hero = $('.hero, .route3d, .way');
followers.push(() => {
  // clear over the photograph at the very top, black from the first scroll on
  head.classList.toggle('solid', !hero || scrollY > 40);
  head.classList.toggle('past', !hero || hero.getBoundingClientRect().bottom < head.offsetHeight + 40);
  head.classList.toggle('small', scrollY > 160);
});

const dim = $('[data-dim]')!;
const tops = $$<HTMLButtonElement>('[data-mega]');
let closing = 0;
function showMenu(id: string | null) {
  clearTimeout(closing);
  tops.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.mega === id)));
  $$('[data-mega-panel]').forEach((p) => p.classList.toggle('show', p.dataset.megaPanel === id));
  head.classList.toggle('open', !!id);
  dim.classList.toggle('show', !!id);
}
const later = () => { clearTimeout(closing); closing = window.setTimeout(() => showMenu(null), 180); };
tops.forEach((b) => {
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showMenu(b.dataset.mega!); });
  b.addEventListener('click', (e) => {
    // a mouse has already opened it by hovering; keyboard and touch toggle
    const byMouse = (e as PointerEvent).pointerType === 'mouse';
    showMenu(!byMouse && b.getAttribute('aria-expanded') === 'true' ? null : b.dataset.mega!);
  });
});
$$('a.nav-top').forEach((a) => a.addEventListener('pointerenter', later));
$('.head-nav')?.addEventListener('pointerleave', later);
$$('[data-mega-panel]').forEach((p) => p.addEventListener('pointerenter', () => clearTimeout(closing)));
$('.head-nav')?.addEventListener('focusout', (e) => { const to = (e as FocusEvent).relatedTarget as Node | null; if (to && !$('.head-nav')!.contains(to)) showMenu(null); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = tops.find((b) => b.getAttribute('aria-expanded') === 'true');
  if (open) { showMenu(null); open.focus(); }
});
document.addEventListener('pointerdown', (e) => { if (!head.contains(e.target as Node)) showMenu(null); });

const sheet = $<HTMLDialogElement>('[data-sheet]');
$('[data-menu-open]')?.addEventListener('click', () => { sheet?.showModal(); document.documentElement.style.overflow = 'hidden'; });
$('[data-menu-close]')?.addEventListener('click', () => sheet?.close());
sheet?.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
wide.addEventListener('change', () => sheet?.close());

/* ---- things that arrive once ---- */
const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); $$('[data-wipe]', e.target).forEach((w) => w.classList.add('in')); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('[data-in], [data-gauge]').forEach((el) => seen.observe(el));
$$('[data-wipe]').forEach((el) => seen.observe(el.parentElement!));

/* ---- the compass ring: turns slowly by itself and by hand, and answers to tilt, twist and shake; the north arrow at the top never moves ---- */
type Asks = { requestPermission?: () => Promise<'granted' | 'denied'> };
const near = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180; // the short way round
function turnRing(el: HTMLElement) {
  const idle = 0.9; // degrees a second; the other circles run at their own multiple of it (--pace in Ring.astro)
  const names = $$('a.ring-item', el).map((a, i, all) => ({ a, tag: $$('.ring-names span', el)[i], at: ((i + 0.5) * 360) / all.length, shown: 0 }));
  // with names to show, start with one about to reach the arrow, so the first appears within a few seconds
  let angle = names.length ? 180 / names.length - 9 : 0, aimed: HTMLElement | null = null, speed = idle, last = 0, frame = 0, y = scrollY, held: number | null = null, from = 0, moved = 0, rest = false;
  let tip = 0, roll = 0, tipGoal = 0, rollGoal = 0, base: [number, number] | null = null, shaken = 0, way = 1;
  if (names.length) el.classList.add('names');
  const bearing = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
  const put = (k: string, v: number) => el.style.setProperty(k, v.toFixed(3));
  const step = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (held === null) { speed += ((rest ? 0 : idle) - speed) * Math.min(1, dt * 1.4); angle += speed * dt; } else speed *= Math.exp(-dt * 6);
    angle += (scrollY - y) * 0.03; y = scrollY;
    const ease = Math.min(1, dt * 7); tip += (tipGoal - tip) * ease; roll += (rollGoal - roll) * ease;
    put('--turn', angle); put('--tip', tip); put('--roll', roll);
    // a name fades in as its icon reaches the arrow and out as it leaves; one passing in a fast spin barely lights
    for (const n of names) {
      const off = Math.abs(near(n.at + angle)), goal = aimed ? Number(n.a === aimed) : clamp((7 - off) / 4.5);
      n.shown += (goal - n.shown) * Math.min(1, dt * 6);
      n.tag.style.setProperty('--nx', clamp(Math.sin(((n.at + angle) * Math.PI) / 180) * 22, -4, 4).toFixed(2)); n.tag.style.setProperty('--name', n.shown.toFixed(3));
    }
    frame = requestAnimationFrame(step);
  };

  /* the phone in the hand */
  const spin = (by: number) => { if (held === null) speed = clamp(speed + by, -240, 240); };
  const lean = (e: Event) => {
    const o = e as DeviceOrientationEvent;
    if (o.beta === null || o.gamma === null) return;
    ask?.setAttribute('hidden', '');
    // what counts as level is however this person is holding the phone, and it follows them slowly
    const side = near(o.gamma) * Math.cos((o.beta * Math.PI) / 180);
    base ??= [o.beta, side]; base[0] += near(o.beta - base[0]) * 0.006; base[1] += (side - base[1]) * 0.006;
    tipGoal = clamp(near(o.beta - base[0]) * -0.9, -22, 22); rollGoal = clamp((side - base[1]) * 0.9, -22, 22);
  };
  const stir = (e: DeviceMotionEvent) => {
    const twist = e.rotationRate?.alpha ?? 0, a = e.acceleration;
    if (Math.abs(twist) > 12) spin(clamp(twist, -400, 400) * -0.014); // the circles are left behind for a moment, like water in a turned cup
    if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 13 && performance.now() - shaken > 600) { shaken = performance.now(); way = -way; spin(way * 190); }
  };
  const ask = $('[data-motion]', el);
  const Orient = window.DeviceOrientationEvent as unknown as Asks | undefined, Motion = window.DeviceMotionEvent as unknown as Asks | undefined;
  const listen = (on: boolean) => {
    const f = on ? addEventListener : removeEventListener;
    f('deviceorientation', lean); f('devicemotion', stir as EventListener);
  };
  // some phones, iPhones above all, let a page feel movement only after a tap and a yes: offer that if nothing has been felt
  if (ask && Orient?.requestPermission && matchMedia('(pointer: coarse)').matches) {
    setTimeout(() => { if (!base) ask.removeAttribute('hidden'); }, 1500);
    ask.addEventListener('click', async () => {
      const said = await Promise.all([Orient.requestPermission!(), Motion?.requestPermission?.()]).catch(() => ['denied']);
      ask.setAttribute('hidden', ''); if (said[0] === 'granted') { listen(false); listen(true); }
    });
  }
  // with a mouse, the ring leans towards it
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const stage = el.closest('section') ?? el;
    stage.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), p = e as PointerEvent; rollGoal = clamp((p.clientX - r.left - r.width / 2) / r.width, -1, 1) * 9; tipGoal = clamp((p.clientY - r.top - r.height / 2) / r.height, -1, 1) * -9; });
    stage.addEventListener('pointerleave', () => { rollGoal = tipGoal = 0; });
  }
  // nothing runs and no sensor is read while the ring is out of sight
  new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); listen(e.isIntersecting); if (e.isIntersecting) { last = 0; y = scrollY; base = null; frame = requestAnimationFrame(step); } }).observe(el);

  el.addEventListener('pointerdown', (e) => { if (e.button) return; held = e.pointerId; from = bearing(e); moved = 0; speed = 0; });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== held) return;
    const b = bearing(e), d = ((b - from + 540) % 360) - 180; from = b; moved += Math.abs(d);
    if (moved > 3) el.classList.add('held');
    angle += d; speed = clamp(speed * 0.6 + d * 24, -240, 240);
  });
  const drop = (e: PointerEvent) => { if (e.pointerId === held) { held = null; el.classList.remove('held'); } };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  el.addEventListener('click', (e) => { if (moved > 3 && e.detail) e.preventDefault(); }, true); // a turn is not a tap
  el.addEventListener('dragstart', (e) => e.preventDefault());
  // hold still while someone aims at a name
  $$('a', el).forEach((a) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { rest = true; aimed = a; } }); a.addEventListener('pointerleave', () => { rest = false; aimed = null; }); a.addEventListener('focus', () => { rest = a.matches(':focus-visible'); aimed = rest ? a : null; }); a.addEventListener('blur', () => { rest = false; aimed = null; }); });
}

/* ---- things that follow the scroll ---- */
if (!calm) {
  $$('[data-drift]').forEach((el) => {
    const img = $('img', el)!;
    followers.push(() => { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height); img.style.transform = `translateY(${(p * -9).toFixed(2)}%) scale(1.1)`; });
  });
  $$('[data-turn]').forEach(turnRing);
}
$$('[data-progress]').forEach((el) => followers.push(() => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--p', calm ? '1' : clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.75)).toFixed(3));
}));
/* ---- the opening lines on Home: one follows another in the same place while the camp stays ---- */
const opening = $('[data-opening]');
let opened = 0; // how far through the lines, 0 to 1; the dot on the ridge below walks with it
if (opening && !calm) {
  const lines = $$('.opening-lines > *', opening); let now = 0;
  opening.classList.add('live');
  followers.push(() => {
    opened = clamp(-opening.getBoundingClientRect().top / (opening.offsetHeight - opening.firstElementChild!.clientHeight));
    const n = Math.min(lines.length - 1, Math.floor(opened * lines.length)); if (n === now) return;
    now = n; lines.forEach((l, i) => { l.classList.toggle('on', i === n); l.classList.toggle('past', i < n); });
  });
}
$$<SVGSVGElement>('[data-ridge]').forEach((svg) => {
  const line = $<SVGPathElement>('.ln', svg)!;
  const dot = $('.dot-path', svg)!;
  const pts = line.getAttribute('d')!.slice(1).split('L').map((p) => p.split(' ').map(Number));
  followers.push(() => {
    const r = svg.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight + 60) return;
    const t = calm ? 0.9 : 0.08 + 0.84 * (opening?.contains(svg) ? opened : clamp(1 - r.top / innerHeight));
    const f = t * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(f)); const k = f - i;
    dot.setAttribute('d', `M${(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k).toFixed(1)} ${(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k).toFixed(1)}h0`);
  });
});

/* ---- the film before the footer on Home: two players take turns, one shows while the other gets the next clip ready ---- */
type Clip = { wide: string; small: string; from: number; play: number; rate: number; focus: string };
const film = $('[data-film]');
const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
if (film && !calm && !saving) {
  const clips = JSON.parse(film.dataset.film!) as Clip[], players = $$<HTMLVideoElement>('video', film), button = $<HTMLButtonElement>('[data-film-pause]', film)!;
  const dead = new Set<number>(); let live = 0, now = 0, begun = false, near = false, held = false, turning = false;
  const after = (n: number) => { for (let i = 1; i <= clips.length; i++) { const k = (n + i) % clips.length; if (!dead.has(k)) return k; } return -1; };
  const load = (v: HTMLVideoElement, n: number) => {
    if (n < 0) return; const c = clips[n]; v.dataset.clip = String(n); v.style.objectPosition = c.focus; v.preload = 'auto';
    v.src = `${wide.matches ? c.wide : c.small}#t=${c.from}`; v.defaultPlaybackRate = v.playbackRate = c.rate;
  };
  const run = () => { const v = players[live]; if (near && !held && v.src) v.play().catch(() => {}); else v.pause(); }; // refused, as in low power mode: the photograph stays
  const turn = () => {
    const next = players[1 - live]; if (turning || next.readyState < 3 || !next.dataset.clip) return; // not ready yet: this clip plays on
    turning = true; now = Number(next.dataset.clip); live = 1 - live; run();
  };
  players.forEach((v, i) => {
    v.muted = true;
    v.addEventListener('playing', () => { if (i !== live || v.classList.contains('on')) return; const old = players[1 - i]; v.classList.add('on'); old.classList.replace('on', 'under'); button.hidden = false; setTimeout(() => { old.classList.remove('under'); old.pause(); load(old, after(now)); turning = false; }, 1500); });
    v.addEventListener('timeupdate', () => { const c = clips[now]; if (i === live && v.classList.contains('on') && v.currentTime > c.from + c.play - 1.2 * c.rate) turn(); });
    v.addEventListener('ended', () => { if (i !== live) return; turn(); if (i === live) { v.currentTime = clips[now].from; run(); } });
    v.addEventListener('error', () => { dead.add(Number(v.dataset.clip)); const n = after(now); if (n < 0) return; if (i === live) now = n; load(v, n); if (i === live) run(); });
  });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !begun) { begun = true; load(players[0], 0); } run(); }, { rootMargin: '60% 0px' }).observe(film);
  button.addEventListener('click', () => { held = !held; button.textContent = held ? 'Play film' : 'Pause film'; run(); });
}

/* ---- the way to base camp: the map moves along the road while the steps are read ---- */
$$('[data-way]').forEach((way) => {
  const W = 148, H = 94; // the size of the drawing, in its own units
  // what each step needs to see: middle, then width and height
  const views = [[112, 74, 62, 30], [60, 70, 58, 44], [77, 53, 70, 46], [75, 52, 100, 74]];
  const map = $('.way-map', way)!, land = $<SVGSVGElement>('.way-land', way)!, roads = $<SVGSVGElement>('.way-roads', way)!, dot = $('.way-dot', way)!;
  const pins = $$<SVGGElement>('.way-pin', way).map((g) => { const m = getComputedStyle(g), b = g.getBBox(); return { g, x: parseFloat(m.getPropertyValue('--mx')), y: parseFloat(m.getPropertyValue('--my')), b }; });
  const steps = $$('.way-step', way), legs = $$<SVGPathElement>('.way-leg', way), long = legs.map((l) => l.getTotalLength());
  let goal = calm ? 3 : 0, now = goal, last = 0, frame = 0, w = 0, h = 0, top = 0, big = 1; // h leaves out what the header covers (top)
  const frameOf = (v: number[]) => { const k = Math.min(w / v[2], h / v[3]); return [v[0], v[1], Math.log(k)]; };
  const draw = () => {
    if (!w) return;
    const i = Math.min(views.length - 2, Math.floor(now)), t = now - i, e = t * t * (3 - 2 * t), a = frameOf(views[i]), b = frameOf(views[i + 1]);
    const k = Math.max(w / W, h / H, Math.exp(a[2] + (b[2] - a[2]) * e)), vw = w / k, vh = h / k, up = top / k; // never past the edge of the drawing
    const x = clamp(a[0] + (b[0] - a[0]) * e - vw / 2, 0, W - vw), y = clamp(a[1] + (b[1] - a[1]) * e - vh / 2, 0, H - vh);
    roads.setAttribute('viewBox', `${x.toFixed(3)} ${(y - up).toFixed(3)} ${vw.toFixed(3)} ${(vh + up).toFixed(3)}`); roads.style.setProperty('--u', (1 / k).toFixed(5));
    land.style.transform = `translate3d(${(-x * k).toFixed(2)}px,${(top - y * k).toFixed(2)}px,0) scale(${(k / big).toFixed(5)})`;
    // a name the edge would cut is left out
    for (const { g, x: px, y: py, b } of pins) { const l = (px - x) * k + b.x, t = (py - y) * k + b.y; g.classList.toggle('cut', l < (top ? w * 0.03 : 4) || l + b.width > w - 4 || t < 2 || t + b.height > h - 2); }
    const drawn = calm ? [1, 1, 1] : [clamp(0.45 + now * 0.65), clamp((now - 0.85) / 0.75), clamp((now - 1.7) / 1.1)];
    legs.forEach((l, n) => l.style.setProperty('--l', drawn[n].toFixed(4)));
    const n = drawn[2] ? 2 : drawn[1] ? 1 : 0, p = legs[n].getPointAtLength(long[n] * drawn[n]);
    dot.setAttribute('cx', p.x.toFixed(2)); dot.setAttribute('cy', p.y.toFixed(2)); dot.classList.toggle('on', drawn[2] < 1);
  };
  // the map eases after the finger rather than sticking to it
  const glide = (time: number) => { const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016; last = time; now += (goal - now) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - now) < 0.001) now = goal; draw(); if (now === goal) { frame = 0; last = 0; } else frame = requestAnimationFrame(glide); };
  const size = () => {
    w = map.clientWidth; top = wide.matches ? head.offsetHeight : 0; h = map.clientHeight - top; big = Math.max(w / W, h / H, ...views.map((v) => Math.exp(frameOf(v)[2])));
    land.classList.add('moving'); land.setAttribute('viewBox', `0 0 ${W} ${H}`); land.style.width = `${W * big}px`; land.style.height = `${H * big}px`; draw();
  };
  new ResizeObserver(size).observe(map);
  if (calm) return;
  way.classList.add('live');
  followers.push(() => {
    const box = way.getBoundingClientRect(); if (box.bottom < 0) return;
    // the line the eye reads at: the middle of the screen, or of what the map leaves free on a phone
    const under = wide.matches ? 0 : map.getBoundingClientRect().bottom, line = under + (innerHeight - under) * 0.5;
    const mid = steps.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    let s = 0; for (let i = 0; i < mid.length - 1; i++) s += clamp((line - mid[i]) / (mid[i + 1] - mid[i]));
    goal = s; const on = Math.round(s); steps.forEach((el, i) => el.classList.toggle('on', i === on));
    if (!frame && goal !== now) frame = requestAnimationFrame(glide);
  });
});

/* ---- sideways run: scrolling down moves the panels left ---- */
$$('[data-run]').forEach((run) => {
  if (calm) return;
  const track = $('.run-track', run)!;
  const pin = $('.run-pin', run)!;
  let len = 0;
  const measure = () => {
    run.classList.toggle('js', wide.matches);
    track.style.transform = ''; pin.scrollLeft = 0;
    len = wide.matches ? Math.max(0, track.scrollWidth - innerWidth) : 0;
    run.style.setProperty('--len', String(len));
  };
  measure();
  addEventListener('resize', measure);
  followers.push(() => {
    if (!len) return;
    const p = clamp(-run.getBoundingClientRect().top / len);
    track.style.transform = `translate3d(${(-p * len).toFixed(1)}px,0,0)`;
    run.style.setProperty('--p', p.toFixed(4));
  });
  // keyboard users: bring the focused panel into view by scrolling the page
  track.addEventListener('focusin', (e) => {
    if (!len) return;
    pin.scrollLeft = 0;
    const el = (e.target as HTMLElement).closest<HTMLElement>('.run-panel');
    if (!el || !el.matches(':has(:focus-visible), :focus-visible')) return;
    const left = el.getBoundingClientRect().left - track.getBoundingClientRect().left;
    scrollTo({ top: run.getBoundingClientRect().top + scrollY + Math.min(left, len), behavior: 'instant' });
  });
});

/* ---- chapters ---- */
$$('[data-chapters]').forEach((box) => {
  if (calm) return;
  const items = $$('.chapter', box);
  const tabs = $$('.chapter-tabs button', box);
  box.style.setProperty('--n', String(items.length));
  const set = () => box.classList.toggle('js', wide.matches);
  set(); wide.addEventListener('change', set);
  let now = -1;
  const range = () => box.offsetHeight - innerHeight;
  followers.push(() => {
    if (!wide.matches) return;
    const n = clamp(Math.floor(clamp(-box.getBoundingClientRect().top / range()) * items.length), 0, items.length - 1);
    if (n === now) return;
    now = n;
    items.forEach((el, i) => { el.classList.toggle('on', i === n); el.classList.toggle('past', i < n); });
    tabs.forEach((t, i) => { t.classList.toggle('on', i === n); t.setAttribute('aria-pressed', String(i === n)); });
  });
  tabs.forEach((t, i) => t.addEventListener('click', () => scrollTo({ top: box.getBoundingClientRect().top + scrollY + ((i + 0.4) / items.length) * range(), behavior: 'smooth' })));
});

/* ---- filter and sort on list pages ---- */
$$('[data-tools]').forEach((tools) => {
  const grid = $(tools.dataset.tools!)!;
  const cards = $$('[data-card]', grid);
  const count = $('[data-count]', tools)!;
  const state: Record<string, string> = { grade: '', month: '', sort: 'featured' };
  const apply = () => {
    let shown = 0;
    cards.forEach((c) => {
      const ok = (!state.grade || c.dataset.grade === state.grade) && (!state.month || c.dataset.season![Number(state.month) - 1] === '1');
      c.hidden = !ok; if (ok) shown++;
    });
    const by: Record<string, (a: HTMLElement, b: HTMLElement) => number> = { featured: (a, b) => cards.indexOf(a) - cards.indexOf(b), short: (a, b) => Number(a.dataset.days) - Number(b.dataset.days), high: (a, b) => Number(b.dataset.altitude) - Number(a.dataset.altitude) };
    [...cards].sort(by[state.sort]).forEach((c) => grid.append(c));
    count.textContent = `${shown} of ${cards.length}`;
    ask();
  };
  $$<HTMLButtonElement>('[data-set]', tools).forEach((b) => b.addEventListener('click', () => {
    const [key, value] = b.dataset.set!.split('=');
    state[key] = value;
    $$(`[data-set^="${key}="]`, tools).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    apply();
  }));
  $<HTMLSelectElement>('select', tools)?.addEventListener('change', (e) => { state.month = (e.target as HTMLSelectElement).value; apply(); });
});

/* ---- enquiry: there is no server, so the form writes the message and the visitor sends it ---- */
const form = $<HTMLFormElement>('[data-enquiry]');
if (form) {
  const wanted = new URLSearchParams(location.search).get('journey');
  const pick = form.elements.namedItem('journey') as HTMLSelectElement;
  if (wanted && [...pick.options].some((o) => o.value === wanted)) pick.value = wanted;
  const message = () => {
    const v = (n: string) => String(new FormData(form).get(n) ?? '').trim();
    return [`Namaste UpNorth,`, ``, `Group: ${v('kind')}${v('org') ? `, ${v('org')}` : ''}`, `People: ${v('people')}`, `When: ${v('when') || 'Not decided'}`, `Journey: ${pick.selectedOptions[0].text}`, ...(v('note') ? ['', v('note')] : []), '', v('name')].join('\n');
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const by = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (by === 'email') location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Planning a group trip')}&body=${encodeURIComponent(message())}`;
    else open(`https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
  });
}

/* ---- 3D route: loaded only when it is close ---- */
$$('[data-route3d], [data-place3d]').forEach((el) => {
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    try { if (calm) throw new Error('calm'); followers.push(await (el.dataset.place3d ? (await import('./place3d')).startPlace(el, ask) : (await import('./route3d')).startRoute(el, ask))); ask(); }
    catch { el.classList.add('flat'); }
  }, { rootMargin: '600px' });
  near.observe(el);
});

tick();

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
const hero = $('.hero, .route3d');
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

/* ---- the compass ring: turns slowly by itself and by hand; its arrow finds real north, and it answers to tilt, twist and shake ---- */
type Asks = { requestPermission?: () => Promise<'granted' | 'denied'> };
type Compass = DeviceOrientationEvent & { webkitCompassHeading?: number };
const near = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180; // the short way round
/** Which way the top of the screen faces, in degrees from north. Null if this reading holds no compass. */
function heading(e: Compass) {
  const screenTurn = screen.orientation?.angle ?? 0;
  if (typeof e.webkitCompassHeading === 'number') return e.webkitCompassHeading < 0 ? null : e.webkitCompassHeading + screenTurn;
  if (e.alpha === null || !(e.absolute || e.type === 'deviceorientationabsolute')) return null;
  const [z, x, y] = [e.alpha, e.beta ?? 0, e.gamma ?? 0].map((d) => (d * Math.PI) / 180), { sin, cos } = Math;
  // Lying down, the top edge leads. Held upright that edge points at the sky, so the back of the phone takes over.
  const up = clamp(((e.beta ?? 0) - 55) / 25), east = -cos(x) * sin(z) - up * (cos(y) * sin(z) * sin(x) + cos(z) * sin(y)), north = cos(z) * cos(x) - up * (sin(z) * sin(y) - cos(z) * cos(y) * sin(x));
  return (Math.atan2(east, north) * 180) / Math.PI + screenTurn;
}
function turnRing(el: HTMLElement) {
  const idle = 0.9; // degrees a second; the other circles run at their own multiple of it (--pace in Ring.astro)
  const names = $$('a.ring-item', el).map((a, i, all) => ({ a, tag: $$('.ring-names span', el)[i], at: ((i + 0.5) * 360) / all.length, shown: 0 }));
  // with names to show, start with one about to reach the arrow, so the first appears within a few seconds
  let angle = names.length ? 180 / names.length - 9 : 0, aimed: HTMLElement | null = null, speed = idle, last = 0, frame = 0, y = scrollY, held: number | null = null, from = 0, moved = 0, rest = false;
  let north = 0, goal = 0, swing = 0; // the arrow, where north is, and how fast the arrow is swinging
  let tip = 0, roll = 0, tipGoal = 0, rollGoal = 0, base: [number, number] | null = null, shaken = 0, way = 1;
  if (names.length) el.classList.add('names');
  const bearing = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
  const put = (k: string, v: number) => el.style.setProperty(k, v.toFixed(3));
  const step = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (held === null) { speed += ((rest ? 0 : idle) - speed) * Math.min(1, dt * 1.4); angle += speed * dt; } else speed *= Math.exp(-dt * 6);
    angle += (scrollY - y) * 0.03; y = scrollY;
    // a real needle swings a little past north before it settles
    swing += (near(goal - north) * 55 - swing * 8) * dt; north += swing * dt;
    const ease = Math.min(1, dt * 7); tip += (tipGoal - tip) * ease; roll += (rollGoal - roll) * ease;
    put('--turn', angle); put('--north', north); put('--tip', tip); put('--roll', roll);
    // a name fades in as its icon reaches the arrow and out as it leaves; one passing in a fast spin barely lights
    for (const n of names) {
      const off = Math.abs(near(n.at + angle - north)), goal = aimed ? Number(n.a === aimed) : clamp((7 - off) / 4.5);
      const where = ((n.at + angle) * Math.PI) / 180;
      // above the logo or below it, whichever side the icon is on, chosen before the name shows so that it never jumps
      if (n.shown < 0.02) n.tag.style.setProperty('--ny', Math.cos(where) > -0.1 ? '-22' : '22');
      n.shown += (goal - n.shown) * Math.min(1, dt * 6);
      n.tag.style.setProperty('--nx', clamp(Math.sin(where) * 22, -4, 4).toFixed(2)); n.tag.style.setProperty('--name', n.shown.toFixed(3));
    }
    frame = requestAnimationFrame(step);
  };

  /* the phone in the hand */
  const spin = (by: number) => { if (held === null) speed = clamp(speed + by, -240, 240); };
  const lean = (e: Event) => {
    const o = e as Compass, h = heading(o);
    if (h !== null) { goal = -h; el.classList.add('has-north'); find?.setAttribute('hidden', ''); }
    if (o.beta === null || o.gamma === null) return;
    // what counts as level is however this person is holding the phone, and it follows them slowly
    const side = near(o.gamma) * Math.cos((o.beta * Math.PI) / 180);
    base ??= [o.beta, side]; base[0] += near(o.beta - base[0]) * 0.006; base[1] += (side - base[1]) * 0.006;
    tipGoal = clamp(near(o.beta - base[0]) * -0.9, -22, 22); rollGoal = clamp((side - base[1]) * 0.9, -22, 22);
  };
  const stir = (e: DeviceMotionEvent) => {
    const twist = e.rotationRate?.alpha ?? 0, a = e.acceleration;
    if (Math.abs(twist) > 12) spin(clamp(twist, -400, 400) * -0.014); // the circles are left behind for a moment, like water in a turned cup
    if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 13 && performance.now() - shaken > 600) { shaken = performance.now(); way = -way; spin(way * 190); swing += way * 420; }
  };
  const find = $('[data-find-north]', el);
  const Orient = window.DeviceOrientationEvent as unknown as Asks | undefined, Motion = window.DeviceMotionEvent as unknown as Asks | undefined;
  const listen = (on: boolean) => {
    const f = on ? addEventListener : removeEventListener;
    f('deviceorientationabsolute', lean); f('deviceorientation', lean); f('devicemotion', stir as EventListener);
  };
  // some phones, iPhones above all, let a page feel movement only after a tap and a yes: offer that if nothing has been felt
  if (find && Orient?.requestPermission && matchMedia('(pointer: coarse)').matches) {
    setTimeout(() => { if (!base) find.removeAttribute('hidden'); }, 1500);
    find.addEventListener('click', async () => {
      const said = await Promise.all([Orient.requestPermission!(), Motion?.requestPermission?.()]).catch(() => ['denied']);
      find.setAttribute('hidden', ''); if (said[0] === 'granted') { listen(false); listen(true); }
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
$$<SVGSVGElement>('[data-ridge]').forEach((svg) => {
  const line = $<SVGPathElement>('.ln', svg)!;
  const dot = $('.dot-path', svg)!;
  const pts = line.getAttribute('d')!.slice(1).split('L').map((p) => p.split(' ').map(Number));
  followers.push(() => {
    const r = svg.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight + 60) return;
    const t = calm ? 0.9 : 0.08 + 0.84 * clamp(1 - r.top / innerHeight);
    const f = t * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(f)); const k = f - i;
    dot.setAttribute('d', `M${(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k).toFixed(1)} ${(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k).toFixed(1)}h0`);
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
    return [`Namaste Up North,`, ``, `Group: ${v('kind')}${v('org') ? `, ${v('org')}` : ''}`, `People: ${v('people')}`, `When: ${v('when') || 'Not decided'}`, `Journey: ${pick.selectedOptions[0].text}`, ...(v('note') ? ['', v('note')] : []), '', v('name')].join('\n');
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const by = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (by === 'email') location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Planning a group trip')}&body=${encodeURIComponent(message())}`;
    else open(`https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
  });
}

/* ---- 3D route: loaded only when it is close ---- */
$$('[data-route3d]').forEach((el) => {
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    try { if (calm) throw new Error('calm'); const { startRoute } = await import('./route3d'); followers.push(await startRoute(el, ask)); ask(); }
    catch { el.classList.add('flat'); }
  }, { rootMargin: '600px' });
  near.observe(el);
});

tick();

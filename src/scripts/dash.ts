/** Keeps the instruments over a road in step with the 3D route. Markup: src/components/RoadDash.astro. */
interface Climb { id: string; from: number; to: number; km: number }
export interface Ride { km: number; step: number; h: number[]; g: number[]; b: number[]; c: number[]; at: number[]; climbs: Climb[]; surface: [number, string | null][]; roads: [number, string | null][] }
export interface Moment { km: number; ridden: number; total: number; stage: number; far: number; back: boolean; moving: boolean }

export function startDash(box: HTMLElement) {
  const dash = box.querySelector<HTMLElement>('[data-dash]');
  if (!dash) return null;
  const ride: Ride = JSON.parse(dash.querySelector('[data-ride]')!.textContent!), bike = dash.dataset.dash === 'bike';
  const part = (name: string) => dash.querySelector<HTMLElement>(`[data-d="${name}"]`), put = (name: string, text: string) => { const e = part(name); if (e && e.textContent !== text) e.textContent = text; };
  const read = (list: number[], km: number) => { const x = Math.min(list.length - 1.001, Math.max(0, km / ride.step)), i = Math.floor(x); return list[i] + (list[i + 1] - list[i]) * (x - i); };
  const run = (list: [number, string | null][], km: number) => { let v: string | null = null; for (const [k, name] of list) { if (k > km) break; v = name; } return v; };
  const n = (v: number) => v.toLocaleString('en-IN'), cards = [...dash.querySelectorAll<HTMLElement>('[data-climb]')], boxes = [...dash.querySelectorAll<HTMLElement>('.dash-book li')], book = dash.querySelector<HTMLElement>('.dash-book');
  let turned = ride.b[0], shown = '';
  return {
    ride,
    set({ km, ridden, total, stage, far, back, moving }: Moment) {
      const slope = read(ride.g, km) * (back ? -1 : 1), g = moving ? slope : 0;
      put('grade', `${g < -0.05 ? '−' : ''}${Math.abs(g).toFixed(1)}`);
      dash.style.setProperty('--k', (km / ride.km).toFixed(4)); dash.style.setProperty('--far', (far / ride.km).toFixed(4));
      if (bike) {
        const most = read(ride.c, far); put('ridden', n(Math.round(ridden))); put('togo', n(Math.round(total - ridden))); put('climbed', n(Math.round(most / 10) * 10));
        const c = back || km < far - 0.5 ? null : ride.climbs.find((x) => km <= x.to + 0.05 && km >= x.from - 0.5) ?? null; // the pass being climbed
        for (const e of cards) { const mine = e.dataset.climb === c?.id; e.classList.toggle('on', mine); if (mine && c) { const done = Math.min(1, Math.max(0, (km - c.from) / c.km)), up = Math.max(0, read(ride.h, c.to) - read(ride.h, km)); e.style.setProperty('--k', done.toFixed(4)); const text = done > 0.995 ? 'At the top' : `${(c.to - km).toFixed(1)} km and about ${n(Math.round(up / 10) * 10)} m to the top`; const l = e.querySelector('[data-d="left"]')!; if (l.textContent !== text) l.textContent = text; } }
        return;
      }
      const meter = (v: number) => v.toFixed(1).padStart(5, '0');
      put('trip', meter(ridden)); put('stage', meter(stage));
      // the shorter way round, so that the tape never spins through a full turn
      const x = Math.min(ride.b.length - 1, Math.max(0, Math.round(km / ride.step))); let sin = 0, cos = 0; for (let i = x - 3; i <= x + 3; i++) { const a = (ride.b[Math.min(ride.b.length - 1, Math.max(0, i))] * Math.PI) / 180; sin += Math.sin(a); cos += Math.cos(a); }
      turned = ((Math.atan2(sin, cos) * 180) / Math.PI + 360) % 360;
      put('heading', String(Math.round(turned) % 360).padStart(3, '0')); part('roll')!.style.transform = `translateX(${(-(turned < 180 ? turned + 360 : turned) * 2.4).toFixed(1)}px)`;
      part('lean')!.style.transform = `rotate(${(-Math.max(-24, Math.min(24, g * 2.5))).toFixed(1)}deg)`;
      const s = run(ride.surface, km); put('surface', s ? s[0].toUpperCase() + s.slice(1) : 'Not recorded'); put('road', run(ride.roads, km) ?? 'No number');
      let at = 0; boxes.forEach((b, i) => { if (Number(b.dataset.km) <= km + 0.2) at = i; });
      const next = Math.min(boxes.length - 1, at + 1), from = Number(boxes[at].dataset.km), to = Number(boxes[next].dataset.km), share = to > from ? Math.min(1, Math.max(0, (km - from) / (to - from))) : 0;
      if (shown !== String(at)) { shown = String(at); boxes.forEach((b, i) => { b.classList.toggle('on', i === at); b.classList.toggle('past', i < at); }); }
      if (book) { const step = boxes[1].offsetLeft - boxes[0].offsetLeft, room = book.parentElement!.clientWidth, full = boxes.length * step; book.style.transform = `translateX(${(-Math.max(0, Math.min(full - room, (at + share) * step - room * 0.3))).toFixed(1)}px)`; }
    },
  };
}

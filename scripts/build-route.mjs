// Builds a long road or a climb for the 3D route: reads scripts/tracks/<name>.json, fetches real ground heights,
// writes public/terrain/<name>.json and the flat drawing public/drawings/<name>-route.svg.
// Usage: npm run route -- <name>        For a walk recorded as .gpx, use `npm run terrain` instead.
import fs from 'node:fs'; import sharp from 'sharp';
const name = process.argv[2], file = `scripts/tracks/${name}.json`;
const stop = (t) => { console.error(t); process.exit(1); };
if (!/^[a-z0-9-]+$/.test(name ?? '') || !fs.existsSync(file)) stop('Usage: npm run route -- <name of a file in scripts/tracks>');
const { title, line, source, view, stops, track } = JSON.parse(fs.readFileSync(file, 'utf8'));
// Terrain Tiles on AWS (Mapzen terrarium format), open data. Credit: github.com/tilezen/joerd/blob/master/docs/attribution.md
const tiles = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium', road = line === 'mapped';

// kilometres on a flat map, turned so that the journey runs up the page
const rad = Math.PI / 180, mid = track.reduce((a, p) => [a[0] + p[0] / track.length, a[1] + p[1] / track.length], [0, 0]);
const kx = 111.32 * Math.cos(mid[1] * rad), ky = 110.92, cos = Math.cos(view.bearing * rad), sin = Math.sin(view.bearing * rad);
const km = ([lon, lat]) => { const x = (lon - mid[0]) * kx, y = (lat - mid[1]) * ky; return [x * cos - y * sin, x * sin + y * cos]; };
const lonlat = ([a, b]) => [(a * cos + b * sin) / kx + mid[0], (-a * sin + b * cos) / ky + mid[1]];
const path = track.map(km), xs = path.map((p) => p[0]), ys = path.map((p) => p[1]), [side, before, beyond] = view.margin;
const W = Math.max(...xs) - Math.min(...xs) + 2 * side, x0 = Math.min(...xs) - side, y0 = Math.min(...ys) - before, D = Math.max(...ys) + beyond - y0;
const size = [W / view.unit, D / view.unit], COLS = Math.round(size[0] / (road ? 0.115 : 0.1)) + 1, ROWS = Math.round(size[1] / (road ? 0.15 : 0.14)) + 1;

const cache = new Map();
const tile = (z, x, y) => { const k = `${z}/${x}/${y}`; if (!cache.has(k)) cache.set(k, (async () => { const r = await fetch(`${tiles}/${k}.png`, { signal: AbortSignal.timeout(30000) }).catch((e) => stop(`Could not reach the height data: ${e.cause?.code ?? e.message}`)); if (!r.ok) stop(`Height data answered ${r.status} for ${k}`); return sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer(); })()); return cache.get(k); };
const pixel = async (z, px, py) => { const d = await tile(z, Math.floor(px / 256), Math.floor(py / 256)), i = ((py % 256) * 256 + (px % 256)) * 3; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
const height = async ([lon, lat], z) => { const n = 2 ** z * 256, X = ((lon + 180) / 360) * n - 0.5, Y = ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * n - 0.5, x = Math.floor(X), y = Math.floor(Y), a = X - x, b = Y - y;
  const [p, q, r, s] = await Promise.all([pixel(z, x, y), pixel(z, x + 1, y), pixel(z, x, y + 1), pixel(z, x + 1, y + 1)]); return (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b; };

// read at three times the detail that is kept, then averaged softly, so that ridges stay ridges and nothing flickers
const heights = [], coarse = road ? 10 : 5, F = 3, soft = [1, 3, 6, 7, 6, 3, 1], R = 3, fine = [];
for (let r = -R; r <= (ROWS - 1) * F + R; r++) fine.push(await Promise.all(Array.from({ length: (COLS - 1) * F + 1 + 2 * R }, (_, c) => height(lonlat([x0 + ((c - R) / ((COLS - 1) * F)) * W, y0 + (r / ((ROWS - 1) * F)) * D]), road ? 9 : 13))));
for (let r = 0; r < ROWS; r++) heights.push(Array.from({ length: COLS }, (_, c) => { let sum = 0; for (let a = 0; a < 7; a++) for (let q = 0; q < 7; q++) sum += soft[a] * soft[q] * fine[r * F + a][c * F + q]; return Math.round(sum / 729 / coarse) * coarse; }));

// the line, at even steps, with every stop kept exactly
const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
const total = run.at(-1), step = total / (road ? 640 : 160), marks = [];
stops.forEach((s, i) => { const from = run[s.at], to = i < stops.length - 1 ? run[stops[i + 1].at] : from, n = Math.max(1, Math.round((to - from) / step)); for (let k = 0; k < (to > from ? n : 1); k++) marks.push({ d: from + ((to - from) * k) / n, stop: k ? null : s }); });
let j = 0; const points = [];
for (const m of marks) { while (j < run.length - 2 && run[j + 1] < m.d) j++; const k = run[j + 1] > run[j] ? (m.d - run[j]) / (run[j + 1] - run[j]) : 0, p = [path[j][0] + (path[j + 1][0] - path[j][0]) * k, path[j][1] + (path[j + 1][1] - path[j][1]) * k]; points.push({ ...m, p, ground: await height(lonlat(p), 12) }); }
// the height that counts up: real ground, eased so that every stop reads what the journey's own page says
const known = points.map((q, i) => ({ i, off: q.stop?.alt != null ? q.stop.alt - q.ground : q.stop && !road ? 0 : null })).filter((q) => q.off !== null);
const alt = points.map((q, i) => { let a = known[0], b = known.at(-1); for (const k of known) { if (k.i <= i) a = k; if (k.i >= i) { b = k; break; } } const t = b.i > a.i ? (i - a.i) / (b.i - a.i) : 0; return q.ground + a.off + (b.off - a.off) * t; });
const uv = ([x, y]) => [+((x - x0) / W - 0.5).toFixed(5), +((y - y0) / D).toFixed(5)];
const route = points.map((q, i) => [...uv(q.p), Math.round(q.ground), Math.round(alt[i])]);
const places = points.map((q, i) => q.stop && { id: q.stop.id, name: q.stop.name, alt: q.stop.alt, at: i, ...(q.stop.pass && { pass: true }) }).filter(Boolean);
const tall = view.times / (view.unit * 1000), all = heights.flat(), base = Math.min(...route.map((p) => p[2]));
fs.writeFileSync(`public/terrain/${name}.json`, JSON.stringify({ name: title, status: line, note: `${source} Heights: Terrain Tiles on AWS.`, times: view.times, size: size.map((n) => +n.toFixed(3)), base, tall, cols: COLS, rows: ROWS, u: [-0.5, 0.5], v: [0, 1], minAlt: Math.min(...all), maxAlt: Math.max(...all), heights, route, places }));

// flat drawing, for less motion and for devices without WebGL
const BW = 740, scale = (BW - 20) / size[0], lean = 0.62, up = tall * scale * 1.5;
const X = (u) => +(BW / 2 + u * size[0] * scale).toFixed(1), Y = (v, h) => -v * size[1] * scale * lean - (h - base) * up;
const top = Y(1, Math.max(...heights.at(-1))) - 40, BH = Math.round(Y(0, Math.min(...heights[0])) - top + 10), y = (v, h) => +(Y(v, h) - top).toFixed(1);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}"><rect width="${BW}" height="${BH}" fill="#151716"/><g fill="#151716" stroke="#e6e2d8" stroke-opacity=".5" stroke-width=".7">`;
for (let r = ROWS - 1; r >= 0; r -= 2) { let d = ''; for (let c = 0; c < COLS; c++) d += `${c ? 'L' : 'M'}${X(c / (COLS - 1) - 0.5)} ${y(r / (ROWS - 1), heights[r][c])}`; svg += `<path d="${d}"/>`; }
svg += `</g><path fill="none" stroke="#e8932f" stroke-width="2.6" stroke-linejoin="round"${road ? '' : ' stroke-dasharray="1 6" stroke-linecap="round"'} d="${route.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])} ${y(p[1], p[2])}`).join('')}"/><g font-family="Helvetica, Arial, sans-serif" font-size="15" fill="#fff" stroke="#151716" stroke-width="4" paint-order="stroke">`;
const taken = []; for (const p of [...places].sort((a, b) => (b.pass ? 1 : 0) - (a.pass ? 1 : 0))) { const q = route[p.at], px = X(q[0]), py = y(q[1], q[2]), wide = p.name.length * 8 + (p.alt ? 56 : 0), left = px + wide + 14 > BW, b = [left ? px - wide - 12 : px + 10, py - 12, wide, 20];
  if (taken.some((t) => b[0] < t[0] + t[2] && t[0] < b[0] + b[2] && b[1] < t[1] + t[3] && t[1] < b[1] + b[3])) continue; taken.push(b);
  svg += `<circle cx="${px}" cy="${py}" r="4.5" fill="#e8932f" stroke-width="2"/><text x="${left ? px - 10 : px + 10}" y="${+(py + 5).toFixed(1)}"${left ? ' text-anchor="end"' : ''}>${p.name}${p.alt ? `<tspan fill="#b9b6ad" font-size="13" dx="6">${p.alt.toLocaleString('en-IN')} m</tspan>` : ''}</text>`; }
fs.writeFileSync(`public/drawings/${name}-route.svg`, svg + '</g></svg>\n');
// a portrait of the summit for the list of climbs: the land from the side of the approach, nearest rows largest
if (!road) {
  const PW = 640, PH = 400, N = 58, M = 120, near = 5.2, far = 2.6, [sx, sy] = path.at(-1), rows = [];
  for (let r = 0; r <= N; r++) rows.push(await Promise.all(Array.from({ length: M + 1 }, (_, c) => { const v = -near + (r / N) * (near + far), wide = 4.4 + ((v + near) / (near + far)) * 2.2; return height(lonlat([sx + (c / M - 0.5) * 2 * wide, sy + v]), 12); })));
  // seen from a point 13 km back and well above the camps, true to scale
  const top0 = await height(lonlat([sx, sy]), 12), eye = { v: -13, h: top0 / 1000 + 1.6 }, f = 1150;
  const see = (x, v, h) => { const d = v - eye.v; return [PW / 2 + ((x - sx) / d) * f, ((eye.h - h / 1000) / d) * f]; };
  const crown = see(sx, 0, top0)[1], fit = ([x, y]) => [Math.round(x), Math.round((y - crown) * 1.15 + 74)];
  let art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}"><rect width="${PW}" height="${PH}" fill="#151716"/><g fill="#151716" stroke="#e6e2d8" stroke-width="1">`;
  for (let r = N; r >= 0; r--) { const v = -near + (r / N) * (near + far), wide = 4.4 + ((v + near) / (near + far)) * 2.2; let d = '', last = null; rows[r].forEach((h, c) => { const [x, y] = fit(see(sx + (c / M - 0.5) * 2 * wide, v, h)); d += last ? `l${x - last[0]} ${y - last[1]}` : `M${x} ${y}`; last = [x, y]; }); art += `<path stroke-opacity="${(0.34 + 0.4 * (1 - Math.abs(v) / near)).toFixed(2)}" d="${d}V${PH + 9}H-9Z"/>`; }
  fs.writeFileSync(`public/drawings/${name}-peak.svg`, art + '</g></svg>\n');
  const crest = rows.map((row, r) => { const v = -near + (r / N) * (near + far), wide = 4.4 + ((v + near) / (near + far)) * 2.2; return { v, at: row.map((h, c) => fit(see(sx + (c / M - 0.5) * 2 * wide, v, h))) }; });
  const hidden = ([x, y], v) => crest.some((row) => row.v < v - 0.25 && row.at.some((p, c) => c && Math.min(p[0], row.at[c - 1][0]) <= x && x <= Math.max(p[0], row.at[c - 1][0]) && Math.min(p[1], row.at[c - 1][1]) < y - 5)); // behind a nearer ridge
  const seen = []; for (let i = route.length - 1; i >= 0; i--) { const [x, y] = path.length ? points[i].p : [0, 0]; if (y - sy < -near) break; const q = fit(see(x, y - sy, points[i].ground + 25)); if (q[1] > PH + 10 || q[0] < -10 || q[0] > PW + 10) break; seen.unshift([...q, hidden(q, y - sy)]); }
  const all = JSON.parse(fs.readFileSync('src/data/peaks.json', 'utf8')), from = places[0], known = from.alt != null, low = known ? from.alt : route[0][2], high = places.at(-1).alt;
  all[name] = { line: seen.map((q, i) => (q[2] ? '' : `${i && !seen[i - 1][2] ? 'L' : 'M'}${q[0]} ${q[1]}`)).join(''), top: fit(see(sx, 0, top0)), from: from.name, gain: known ? high - low : Math.round((high - low) / 100) * 100, exact: known, km: +total.toFixed(1) };
  fs.writeFileSync('src/data/peaks.json', JSON.stringify(all, null, 1) + '\n');
}
console.log(`Saved ${name}: ${Math.round(total)} km, ${COLS} x ${ROWS}, ground ${Math.min(...all)} to ${Math.max(...all)} m, drawn ${view.times} times true height\n${places.map((p) => `  ${p.name}: ground ${route[p.at][2]} m${p.alt ? `, page ${p.alt} m` : ''}`).join('\n')}`);

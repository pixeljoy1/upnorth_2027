// Turns a GPS track into a real 3D route: reads a .gpx file, fetches ground heights, writes public/terrain/<name>.json.
// Usage: npm run terrain -- <track.gpx> <name> "<Journey name>"
// The .gpx needs a named waypoint for each place in the story: the start, each camp, and the highest point last.
import fs from 'node:fs'; import sharp from 'sharp';
const [gpx, name, title = name] = process.argv.slice(2);
const flag = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
// Terrain Tiles on AWS (Mapzen terrarium format), open data. Credit the sources: github.com/tilezen/joerd/blob/master/docs/attribution.md
const tiles = flag('--tiles', 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'), Z = 12, COLS = 121, ROWS = 81;
const stop = (t) => { console.error(t); process.exit(1); };
if (!gpx || !/^[a-z0-9-]+$/.test(name ?? '')) stop('Usage: npm run terrain -- <track.gpx> <name> "<Journey name>"');
const xml = fs.readFileSync(gpx, 'utf8');
const num = (s, k) => Number(s.match(new RegExp(`\\b${k}="([-\\d.]+)"`))?.[1]);
const track = [...xml.matchAll(/<trkpt\b[^>]*>/g)].map(([t]) => [num(t, 'lon'), num(t, 'lat')]);
const marks = [...xml.matchAll(/<wpt\b([^>]*)>([\s\S]*?)<\/wpt>/g)].map(([, a, body]) => ({ at: [num(a, 'lon'), num(a, 'lat')], name: body.match(/<name>\s*(?:<!\[CDATA\[)?([^<\]]+)/)?.[1].trim() }));
if (track.length < 20) stop(`Only ${track.length} track points found. Export the full track, not just waypoints.`);
if (marks.length < 2 || marks.some((m) => !m.name)) stop('Add named waypoints to the .gpx: the start, each camp, and the highest point.');

const rad = Math.PI / 180, lat0 = track[0][1], kx = 111320 * Math.cos(lat0 * rad), ky = 110574;
const flat = ([lon, lat]) => [(lon - track[0][0]) * kx, (lat - lat0) * ky], back = ([x, y]) => [x / kx + track[0][0], y / ky + lat0];
const near = (p, pts) => pts.reduce((b, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < b[0] ? [d, i] : b; }, [Infinity, 0]);
let path = track.map(flat);
const spots = marks.map((m) => { const [d, i] = near(flat(m.at), path); if (d > 1500) stop(`"${m.name}" is ${(d / 1000).toFixed(1)} km from the track.`); return { ...m, i }; }).sort((a, b) => a.i - b.i);
const first = spots[0].i, last = spots.at(-1).i; if (last - first < 10) stop('The first and last waypoints are almost the same point of the track.');
path = path.slice(first, last + 1); // the story climbs to the last place; the way down retraces it
const A = path[0], B = path.at(-1), long = Math.hypot(B[0] - A[0], B[1] - A[1]); if (long < 500) stop('The track ends where it starts. Make the highest point the last waypoint.');
const f = [(B[0] - A[0]) / long, (B[1] - A[1]) / long], s = [f[1], -f[0]];
const unit = long / 9.6, DEEP = 12 * unit, WIDE = 7.5 * unit; // same proportions as src/scripts/route3d.ts
const uv = ([x, y]) => [((x - A[0]) * s[0] + (y - A[1]) * s[1]) / WIDE, ((x - A[0]) * f[0] + (y - A[1]) * f[1]) / DEEP + 0.06];
const xy = (u, v) => [A[0] + s[0] * u * WIDE + f[0] * (v - 0.06) * DEEP, A[1] + s[1] * u * WIDE + f[1] * (v - 0.06) * DEEP];

const cache = new Map(), n = 2 ** Z;
const tile = (x, y) => { const k = `${x}/${y}`; if (!cache.has(k)) cache.set(k, (async () => { const r = await fetch(`${tiles}/${Z}/${k}.png`, { signal: AbortSignal.timeout(30000) }).catch((e) => stop(`Could not reach the height data: ${e.cause?.code ?? e.message}`)); if (!r.ok) stop(`Height data answered ${r.status} for ${k}`); return sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer(); })()); return cache.get(k); };
const pixel = async (px, py) => { const d = await tile(Math.floor(px / 256), Math.floor(py / 256)), i = ((((py % 256) + 256) % 256) * 256 + (((px % 256) + 256) % 256)) * 3; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
const height = async (p) => { const [lon, lat] = back(p), X = ((lon + 180) / 360) * n * 256 - 0.5, Y = ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * n * 256 - 0.5, x = Math.floor(X), y = Math.floor(Y), a = X - x, b = Y - y;
  const [h00, h10, h01, h11] = await Promise.all([pixel(x, y), pixel(x + 1, y), pixel(x, y + 1), pixel(x + 1, y + 1)]); return (h00 * (1 - a) + h10 * a) * (1 - b) + (h01 * (1 - a) + h11 * a) * b; };

const U = 1.25, heights = [];
for (let r = 0; r < ROWS; r++) heights.push((await Promise.all(Array.from({ length: COLS }, (_, c) => height(xy(-U + (c * 2 * U) / (COLS - 1), r / (ROWS - 1)))))).map(Math.round));
const every = Math.max(1, Math.floor(path.length / 200)), thin = path.filter((_, i) => i % every === 0 || i === path.length - 1);
const route = await Promise.all(thin.map(async (p) => { const [u, v] = uv(p); return [+u.toFixed(4), +v.toFixed(4), Math.round(await height(p))]; }));
const places = await Promise.all(spots.map(async (m) => { const p = path[m.i - first]; return { name: m.name, alt: Math.round((await height(p)) / 10) * 10, v: +uv(p)[1].toFixed(4) }; }));
places.forEach((p, i) => { if (i && p.v <= places[i - 1].v) stop(`"${p.name}" lies behind "${places[i - 1].name}" as seen from the start. Remove one, or draw this route by hand.`); });
const climb = Math.max(...route.map((p) => p[2])) - Math.min(...route.map((p) => p[2])), tall = Math.min(2.5 / unit, Math.max(1 / unit, 3 / Math.max(climb, 1)));
const all = heights.flat();
fs.writeFileSync(`public/terrain/${name}.json`, JSON.stringify({ name: title, status: 'surveyed', note: 'Heights: Terrain Tiles on AWS. Track: GPS.', cols: COLS, rows: ROWS, tall: +tall.toFixed(6), u: [-U, U], v: [0, 1], minAlt: Math.min(...all), maxAlt: Math.max(...all), heights, route, places }));
console.log(`Saved public/terrain/${name}.json\n${places.map((p) => `  ${p.name}: ${p.alt} m`).join('\n')}\nHeights are drawn ${(tall * unit).toFixed(1)} times true scale. Compare the numbers above with the brochure before publishing.`);

// Builds the ground around base camp for its 3D piece: reads scripts/tracks/base-camp.json, fetches real ground heights,
// writes public/terrain/base-camp.json, the flat drawing public/drawings/base-camp-ground.svg and the skyline src/data/skyline.json.
// Usage: npm run place
import fs from 'node:fs'; import sharp from 'sharp';
const { title, camp, times, reach, source, places, river } = JSON.parse(fs.readFileSync('scripts/tracks/base-camp.json', 'utf8'));
// Terrain Tiles on AWS (Mapzen terrarium format), open data. Credit: github.com/tilezen/joerd/blob/master/docs/attribution.md
const tiles = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium', rad = Math.PI / 180;

// kilometres east and north of the camp
const kx = 111.32 * Math.cos(camp.lat * rad), ky = 110.92;
const km = ([lon, lat]) => [(lon - camp.lon) * kx, (lat - camp.lat) * ky], lonlat = ([x, y]) => [camp.lon + x / kx, camp.lat + y / ky];
const pixels = ([lon, lat], z) => { const n = 2 ** z * 256; return [((lon + 180) / 360) * n - 0.5, ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * n - 0.5]; };
const cache = new Map();
const load = async (z, [w, s], [e, n]) => {
  const a = pixels(lonlat([w, n]), z).map((v) => Math.floor(v / 256)), b = pixels(lonlat([e, s]), z).map((v) => Math.floor((v + 1) / 256)), want = [];
  for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) want.push([x, y]);
  while (want.length) await Promise.all(want.splice(0, 12).map(async ([x, y]) => { const r = await fetch(`${tiles}/${z}/${x}/${y}.png`, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`Height data answered ${r.status}`); cache.set(`${z}/${x}/${y}`, await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer()); }));
};
const pixel = (z, x, y) => { const d = cache.get(`${z}/${x >> 8}/${y >> 8}`), i = ((y & 255) * 256 + (x & 255)) * 3; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
const height = (p, z = 12) => { const [X, Y] = pixels(lonlat(p), z), x = Math.floor(X), y = Math.floor(Y), a = X - x, b = Y - y; return (pixel(z, x, y) * (1 - a) + pixel(z, x + 1, y) * a) * (1 - b) + (pixel(z, x, y + 1) * (1 - a) + pixel(z, x + 1, y + 1) * a) * b; };
await load(12, [-reach.west - 1, -reach.south - 1], [reach.east + 1, reach.north + 1]);
await load(11, [-46, -46], [46, 46]);

// grid lines close together at the camp, wider apart further out
const lines = (low, high) => { const side = (end) => { const o = []; let p = 0; while (p < end) { p += Math.min(0.32, 0.09 + 0.012 * p); o.push(p); } return o.map((v) => (v * end) / o.at(-1)); }; return [...side(low).reverse().map((v) => -v), 0, ...side(high)].map((v) => +v.toFixed(3)); };
const xs = lines(reach.west, reach.east), ys = lines(reach.south, reach.north);
const wide = (a, i) => (a[Math.min(a.length - 1, i + 1)] - a[Math.max(0, i - 1)]) / 2;
const heights = ys.map((y, r) => xs.map((x, c) => { let sum = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const w = (3 - Math.abs(a)) * (3 - Math.abs(b)); sum += w * height([x + (a / 2.4) * wide(xs, c), y + (b / 2.4) * wide(ys, r)]); n += w; } return Math.round(sum / n / 5) * 5; }));

// from the camp to each place: how far in a straight line, which way, how much higher
const own = height([0, 0]);
const out = places.map((p) => { const [x, y] = km([p.lon, p.lat]), ground = height([x, y]), up = p.alt ? p.alt - camp.alt : ground - own;
  return { id: p.id, name: p.name, kind: p.kind, x: +x.toFixed(2), y: +y.toFixed(2), alt: p.alt ?? null, km: +Math.hypot(x, y).toFixed(1), to: Math.round((Math.atan2(x, y) / rad + 360) % 360), up: Math.round(up / 10) * 10 }; });
fs.writeFileSync('public/terrain/base-camp.json', JSON.stringify({ name: title, note: `${source} Heights: Terrain Tiles on AWS.`, times, camp: camp.alt, xs, ys, heights, river: river.map((p) => km(p).map((v) => +v.toFixed(3))).filter(([x, y]) => x > -reach.west && x < reach.east && y > -reach.south && y < reach.north), places: out }));

// the skyline as the eye meets it from the camp: for every degree the highest angle reached by the ground, in four bands of distance.
// The earth's curve and the bending of light are taken off (0.0683 m for each square kilometre).
const eye = own + 2, bands = [[0.25, 3], [3, 8], [8, 16], [16, 45]], angle = (h, d) => Math.atan2(h - d * d * 0.0683 - eye, d * 1000) / rad;
const sky = bands.map(([from, to]) => Array.from({ length: 360 }, (_, b) => { let best = -5; for (let d = from; d < to; d *= 1.008) best = Math.max(best, angle(height([Math.sin(b * rad) * d, Math.cos(b * rad) * d], d < 11 ? 12 : 11), d)); return +best.toFixed(1); }));
fs.writeFileSync('src/data/skyline.json', JSON.stringify({ bands: sky, marks: out.filter((p) => p.alt).map((p) => { const a = +angle(p.alt, p.km).toFixed(1), edge = Math.max(...sky.map((s) => s[p.to])); return { id: p.id, name: p.name, to: p.to, a, edge }; }) }) + '\n');

// flat drawing, for less motion and for devices without WebGL
const low = Math.min(...heights.flat()), W = 740, s = (W - 20) / (reach.west + reach.east), lean = 0.55, up = (s * times * 1.3) / 1000;
const X = (x) => +(10 + (x + reach.west) * s).toFixed(1), top = Math.max(...heights.flatMap((r, i) => r.map((h) => (ys[i] * s * lean) + (h - low) * up))) + 50, Y = (y, h) => +(top - y * s * lean - (h - low) * up).toFixed(1), H = Math.round(Y(-reach.south, low) + 14);
const ground = ([x, y]) => height([x, y]);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#151716"/><g fill="#151716" stroke="#e6e2d8" stroke-opacity=".5" stroke-width=".7">`;
for (let y = reach.north; y >= -reach.south; y -= 0.75) { let d = ''; for (let x = -reach.west; x <= reach.east; x += 0.4) d += `${d ? 'L' : 'M'}${X(x)} ${Y(y, ground([x, y]))}`; svg += `<path stroke="none" d="${d}v70H${X(-reach.west)}Z"/><path fill="none" d="${d}"/>`; }
svg += '</g><g font-family="Helvetica, Arial, sans-serif" font-size="15" fill="#fff" stroke="#151716" stroke-width="4" paint-order="stroke">';
for (const p of [{ name: 'UpNorth base camp', x: 0, y: 0, alt: camp.alt }, ...out.filter((p) => p.kind !== 'day')]) { const x = X(p.x), y = Y(p.y, ground([p.x, p.y])), left = p.x > 14; svg += `<path d="M${X(0)} ${Y(0, own)}L${x} ${y}" stroke="#e8932f" stroke-width="1" stroke-opacity=".7"/><circle cx="${x}" cy="${y}" r="4.5" fill="#e8932f" stroke-width="2"/><text x="${left ? x - 10 : x + 10}" y="${y + 5}"${left ? ' text-anchor="end"' : ''}>${p.name}${p.alt ? `<tspan fill="#b9b6ad" font-size="13" dx="6">${p.alt.toLocaleString('en-IN')} m</tspan>` : ''}</text>`; }
fs.writeFileSync('public/drawings/base-camp-ground.svg', svg + '</g></svg>\n');
console.log(`Saved base camp: ${xs.length} x ${ys.length}, ground at the camp ${Math.round(own)} m, page ${camp.alt} m\n${out.map((p) => `  ${p.name}: ${p.km} km, ${p.to} degrees, ${p.up} m above`).join('\n')}`);

// Lists everything UpNorth still has to confirm or supply, and fails if the design rules are broken.
// Usage: npm run check:content
import fs from 'node:fs'; import sharp from 'sharp';
const js = fs.globSync('src/content/journeys/*.json').sort().map((f) => ({ id: f.split(/[\\/]/).pop().replace('.json', ''), ...JSON.parse(fs.readFileSync(f, 'utf8')) }));
const say = (t, l) => { console.log(`\n${t} (${l.length})`); l.forEach((x) => console.log(`  ${x}`)); };
const season = (t) => (t === 'January to December' ? 'All year' : t.split(' to ').map((m) => m.slice(0, 3)).join('-'));
const by = (s) => js.filter((j) => j.itinerary.status === s).map((j) => j.name);
say('Day plans still missing', by('missing')); say('Day plans suggested by us, to be confirmed', by('suggested')); say('Day plans taken from the current website, to be confirmed', by('website'));
say('Brochure and current website differ', js.flatMap((j) => { const w = j.currentWebsite; if (!w) return []; const d = []; if (w.days !== j.facts.days) d.push(`days ${j.facts.days} / ${w.days}`); if (w.altitude !== j.facts.altitude) d.push(`height ${j.facts.altitude} m / ${w.altitude} m`); if (season(w.season) !== j.facts.season.label) d.push(`season ${j.facts.season.label} / ${w.season}`); if (w.grade && w.grade !== j.facts.grade) d.push(`grade ${j.facts.grade} / ${w.grade}`); return d.length ? [`${j.name}: ${d.join('; ')}`] : []; }));
const site = fs.readFileSync('src/data/site.ts', 'utf8');
say('Safety facts to come', [...site.matchAll(/title: '([^']+)', text: null/g)].map((m) => m[1]));
say('3D routes that are drawings, not surveyed ground', fs.globSync('public/terrain/*.json').filter((f) => JSON.parse(fs.readFileSync(f, 'utf8')).status === 'schematic').map((f) => f.split(/[\\/]/).pop()));
const small = []; for (const f of fs.globSync('src/assets/photos/*').sort()) { const m = await sharp(f).metadata(); if (Math.max(m.width, m.height) < 1200) small.push(`${f.split(/[\\/]/).pop()} ${m.width} x ${m.height}`); } say('Photos that need a larger original', small);
say('Stock film clips to replace with UpNorth\'s own', [...fs.readFileSync('src/data/film.ts', 'utf8').matchAll(/what: '([^']+)', by: '([^']+)'/g)].map((m) => `${m[1]} (${m[2]}, Pexels)`));

// design rules
const bad = [];
const hsl = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n; if (!d) return [0, 0]; const a = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [a * 60, d]; };
for (const f of fs.globSync('{src,public}/**/*.{astro,css,ts,svg,json}')) {
  const t = fs.readFileSync(f, 'utf8');
  for (const [h] of t.matchAll(/#[0-9a-f]{6}\b/gi)) { const [a, d] = hsl(h); if (d > 0.06 && a > 215 && a < 345) bad.push(`${f}: ${h} is blue-violet, violet or pink`); }
  if (/\b(purple|violet|magenta|indigo)\b/i.test(t.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))) bad.push(`${f}: names a violet colour`);
  if (!f.endsWith('.svg')) for (const [r] of t.matchAll(/border-radius:\s*[^;}]+/g)) if (!/:\s*(0|50%)/.test(r)) bad.push(`${f}: rounded corners (${r})`);
  if (/Up\s+North/.test(t)) bad.push(`${f}: the name is written UpNorth`);
  if (/Himalaya\b/.test(t)) bad.push(`${f}: write the Himalayas`);
  if (!f.endsWith('.svg') && /—/.test(t)) bad.push(`${f}: long dash in the text`);
}
console.log(bad.length ? `\nDesign rules broken (${bad.length})\n  ${[...new Set(bad)].join('\n  ')}` : '\nDesign rules: nothing broken.'); process.exit(bad.length ? 1 : 0);

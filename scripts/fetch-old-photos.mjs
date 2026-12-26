// Copies the photographs from the current Up North website into photos-from-old-site/, sorted by page.
// Run on your own computer:  npm run photos:fetch
// Then choose the good ones and bring them in with:  npm run photo -- <file> <name>
import fs from 'node:fs'; import path from 'node:path';
const { from, photos } = JSON.parse(fs.readFileSync('reference/content/old-site-photos.json', 'utf8'));
const base = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : from;
const jobs = Object.entries(photos).flatMap(([page, files]) => files.map((f) => ({ page: page.replaceAll('/', '_').replace(/[^\w-]+/g, '-'), f })));
let ok = 0, had = 0; const lost = [];
const one = async ({ page, f }) => {
  const out = path.join('photos-from-old-site', page, path.basename(f));
  if (fs.existsSync(out)) { had++; return; }
  try {
    const r = await fetch(base + f.split('/').map(encodeURIComponent).join('/'), { signal: AbortSignal.timeout(30000) });
    const kind = r.headers.get('content-type') ?? ''; if (!r.ok || !kind.startsWith('image/')) throw new Error(r.ok ? `not an image (${kind})` : `answer ${r.status}`);
    const data = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, data); ok++;
  } catch (e) { lost.push(`${f}: ${e.cause?.code ?? e.message}`); }
};
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await one(jobs.shift()); }));
console.log(`${ok} photos copied, ${had} already here, ${lost.length} could not be copied.`);
if (lost.length) { console.log(lost.slice(0, 20).join('\n')); process.exitCode = 1; }

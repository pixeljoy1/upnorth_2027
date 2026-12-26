// Opens every page on a desktop and a phone, and reports anything broken.
// Usage: npm run build && npm test          (add --shots <folder> to save screenshots)
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
import { file, serve } from './serve.mjs';
const root = path.resolve('dist'), base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const server = await serve(0), at = `http://localhost:${server.address().port}`;
const all = fs.globSync('**/*.html', { cwd: root }).map((f) => f.replaceAll('\\', '/'));
const isMove = (f) => /http-equiv="refresh"/i.test(fs.readFileSync(path.join(root, f), 'utf8'));
const pages = all.filter((f) => !isMove(f)), moves = all.filter(isMove);
const problems = []; const bad = (p, t) => problems.push(`${p}: ${t}`);
for (const m of moves) { const to = fs.readFileSync(path.join(root, m), 'utf8').match(/url=([^"']+)/i)?.[1]; if (!to || !file(new URL(to, at).pathname)) bad(m, `old address leads nowhere (${to})`); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const run = async (size, name) => {
  const ctx = await browser.newContext({ viewport: size, isMobile: name === 'phone', hasTouch: name === 'phone' });
  await ctx.route((u) => !u.href.startsWith(at), (r) => r.abort());
  await ctx.route('https://videos.pexels.com/**', (r) => r.fulfill({ contentType: 'video/webm', path: 'tests/clip.webm' })); // the stock film on Home, the only outside address allowed
  const queue = [...pages];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await ctx.newPage(); let where = '';
    page.on('pageerror', (e) => bad(where, `script error: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && bad(where, `console: ${m.text()}`));
    page.on('response', (r) => r.status() >= 400 && bad(where, `missing file ${r.url()}`));
    while (queue.length) {
      const f = queue.shift(); where = `${name} /${f.replace(/index\.html$/, '')}`;
      await page.goto(at + base + f.replace(/index\.html$/, '')); await page.waitForLoadState('networkidle');
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += size.height * 0.8) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
      // A busy computer can skip a frame, so give each part a fair second look before calling it stuck.
      for (const el of await page.$$('[data-in]:not(.in),[data-wipe]:not(.in)')) { await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForFunction((e) => e.classList.contains('in'), el, { timeout: 1500 }).catch(() => {}); }
      const r = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length,
        links: [...document.querySelectorAll('a[href]')].map((a) => a.href), alt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && getComputedStyle(i).display !== 'none').map((i) => i.src),
        hidden: [...document.querySelectorAll('[data-in],[data-wipe]')].filter((e) => { const b = e.getBoundingClientRect(); return b.height && !e.classList.contains('in'); }).length,
        nameless: [...document.querySelectorAll('a,button')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))).length,
        ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x, i, l) => l.indexOf(x) !== i),
      }));
      if (r.wide > 0) bad(where, `slides sideways by ${r.wide}px`);
      if (r.h1 !== 1) bad(where, `${r.h1} main headings`);
      if (r.alt) bad(where, `${r.alt} images without alt`);
      if (r.nameless) bad(where, `${r.nameless} links or buttons without a name`);
      if (r.ids.length) bad(where, `repeated ids ${[...new Set(r.ids)]}`);
      if (r.hidden) bad(where, `${r.hidden} parts never appeared`);
      r.broken.forEach((s) => bad(where, `broken image ${s}`));
      for (const l of new Set(r.links)) if (l.startsWith(at) && !file(new URL(l).pathname)) bad(where, `dead link ${l.replace(at, '')}`);
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(900); await page.screenshot({ path: path.join(shots, `${name}-${f.replace(/\/?index\.html$/, '').replaceAll('/', '_') || 'home'}.jpg`), type: 'jpeg', quality: 60, fullPage: true }); }
    }
  }));
  await ctx.close();
};
await run({ width: 1360, height: 850 }, 'desktop'); await run({ width: 390, height: 844 }, 'phone');
await browser.close(); server.close();
console.log(`${pages.length} pages on two screens, ${moves.length} old addresses.`);
if (problems.length) { console.log([...new Set(problems)].join('\n')); process.exit(1); } console.log('No problems found.');

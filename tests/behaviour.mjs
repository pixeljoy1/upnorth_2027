// Uses the site the way a visitor would: menus, filter, form, keyboard, 3D route, reduced motion, no scripts.
// Usage: npm run build && npm run test:behaviour
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/'), port = 4399, at = `http://localhost:${port}${base}`;
const server = spawn('node', ['tests/serve.mjs', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const desk = { viewport: { width: 1360, height: 850 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const open = async (opts, path) => { const c = await browser.newContext(opts); const p = await c.newPage(); await p.goto(at + path); await p.waitForLoadState('networkidle'); return p; };
const tests = {
  'mega menu opens on hover and closes with Escape': async () => {
    const p = await open(desk, ''); await p.hover('[data-mega="journeys"], [data-mega]'); await p.waitForSelector('[data-mega-panel].show a:visible');
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('[data-mega-panel].show'));
  },
  'mega menu works from the keyboard': async () => {
    const p = await open(desk, 'safety/'); await p.focus('[data-mega]'); await p.keyboard.press('Enter'); await p.waitForSelector('[data-mega-panel].show');
    await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); await p.waitForFunction(() => document.activeElement.matches('[data-mega]'));
  },
  'phone menu opens, leads on and closes': async () => {
    const p = await open(phone, ''); await p.tap('[data-menu-open]'); await p.waitForSelector('[data-sheet][open]');
    await p.tap('[data-menu-close]'); assert.equal(await p.locator('[data-sheet][open]').count(), 0);
    await p.tap('[data-menu-open]'); await p.tap('[data-sheet] a[href$="/base-camp/"]'); await p.waitForURL('**/base-camp/');
  },
  'trek filter and sort': async () => {
    const p = await open(desk, 'treks/'); await p.evaluate(() => document.querySelector('#list').scrollIntoView()); await p.click('.tools summary');
    await p.click('[data-set="grade=1"]'); assert.match(await p.textContent('[data-count]'), /^[1-7] of 8$/);
    await p.click('[data-set="grade="]'); await p.click('[data-set="sort=high"]'); const h = await p.$$eval('[data-card]', (c) => c.map((x) => +x.dataset.altitude)); assert.deepEqual(h, [...h].sort((a, b) => b - a));
    await p.selectOption('.tools select', '1'); assert.match(await p.textContent('[data-count]'), /^[0-7] of 8$/);
  },
  'enquiry carries the journey and writes the message': async () => {
    const p = await open(desk, 'treks/chanderkhani-pass/'); await p.click('.enq a.btn'); await p.waitForURL('**/plan/?journey=chanderkhani-pass');
    assert.equal(await p.inputValue('[name=journey]'), 'chanderkhani-pass');
    await p.evaluate(() => { window.open = (u) => { window.sent = u; }; });
    await p.click('button[value=whatsapp]'); assert.equal(await p.evaluate(() => window.sent), undefined, 'an empty form must not send');
    await p.fill('[name=people]', '40'); await p.fill('[name=name]', 'Test'); await p.click('button[value=whatsapp]');
    assert.match(decodeURIComponent(await p.evaluate(() => window.sent)), /People: 40[\s\S]*Chanderkhani Pass/);
  },
  'sideways run moves as the page scrolls': async () => {
    const p = await open(desk, ''); const x = () => p.$eval('.run-track', (t) => t.getBoundingClientRect().left);
    const y = await p.$eval('[data-run]', (r) => r.getBoundingClientRect().top + scrollY); await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(500); const a = await x();
    await p.evaluate((v) => scrollTo(0, v + 700), y); await p.waitForTimeout(700); assert.ok((await x()) < a - 200);
  },
  'chapter buttons move to their chapter': async () => {
    const p = await open(desk, ''); await p.evaluate(() => document.querySelector('[data-chapters]').scrollIntoView()); await p.waitForTimeout(300);
    await p.click('.chapter-tabs button:nth-child(3)'); await p.waitForFunction(() => document.querySelectorAll('.chapter')[2].classList.contains('on'));
  },
  '3D route runs and climbs': async () => {
    const p = await open(desk, 'treks/chanderkhani-pass/'); const go = (d) => p.evaluate((v) => scrollTo(0, document.querySelector('[data-route3d]').getBoundingClientRect().top + scrollY + v), d);
    await go(0); await p.waitForSelector('.route3d canvas'); await go(2600); await p.waitForFunction(() => parseInt(document.querySelector('[data-hud-alt]').textContent.replace(/\D/g, '')) > 3200, null, { timeout: 15000 });
    assert.equal(await p.locator('.route3d.flat').count(), 0);
  },
  'reduced motion shows everything, and the flat map': async () => {
    const p = await open({ ...desk, reducedMotion: 'reduce' }, 'treks/chanderkhani-pass/'); await p.evaluate(() => document.querySelector('[data-route3d]').scrollIntoView()); await p.waitForSelector('.route3d.flat');
    assert.equal(await p.$$eval('[data-in]', (l) => l.filter((e) => getComputedStyle(e).opacity !== '1').length), 0);
  },
  'pages read without scripts': async () => {
    const p = await open({ ...desk, javaScriptEnabled: false }, ''); assert.ok(await p.locator('h1').isVisible());
    assert.ok((await p.locator('.chapter-text').allInnerTexts()).every((t) => t.length > 20)); assert.equal(await p.locator('[data-in]').first().evaluate?.((e) => getComputedStyle(e).opacity), '1');
  },
  'brochure downloads from the header, even far down the page': async () => {
    for (const [opts, link] of [[desk, '.brochure'], [phone, '.brochure']]) {
      const p = await open({ ...opts, acceptDownloads: true }, 'safety/'); await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(500);
      const [d] = await Promise.all([p.waitForEvent('download'), p.click(link)]); assert.equal(d.suggestedFilename(), 'Up North brochure 2027.pdf');
      assert.equal(fs.readFileSync(await d.path()).subarray(0, 5).toString(), '%PDF-');
    }
  },
  'compass ring turns slowly about its centre, and by hand': async () => {
    const p = await open(desk, ''); const turn = () => p.$eval('.ring', (r) => parseFloat(r.style.getPropertyValue('--turn')));
    await p.waitForFunction(() => document.querySelector('.ring').style.getPropertyValue('--turn')); const a = await turn(); await p.waitForTimeout(1500); const b = await turn(); assert.ok(b > a && b - a < 3, `turned ${b - a} degrees`);
    await p.evaluate(() => scrollTo(0, 200)); await p.waitForTimeout(300);
    const off = await p.$$eval('.ring-layer, .ring-mid img', (l) => { const c = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; const m = c(document.querySelector('.ring')); return Math.max(...l.map((e) => Math.hypot(c(e)[0] - m[0], c(e)[1] - m[1]))); });
    assert.ok(off < 1.5, `a circle is ${off}px off centre`);
    await p.evaluate(() => scrollTo(0, 0)); const r = await p.locator('.ring').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2, c = await turn();
    await p.mouse.move(x + r.width * 0.3, y); await p.mouse.down(); await p.mouse.move(x + r.width * 0.2, y + r.width * 0.22, { steps: 8 }); await p.mouse.up(); assert.ok((await turn()) > c + 20); assert.equal(p.url(), at);
    // A name on a turning ring is never quite still, so aim and press as a visitor would, once the spin has settled.
    await p.waitForFunction(async () => { const v = () => parseFloat(document.querySelector('.ring').style.getPropertyValue('--turn')), t = performance.now(), a = v(); await new Promise((r) => setTimeout(r, 400)); return Math.abs(v() - a) / ((performance.now() - t) / 1000) < 1.2; }, null, { timeout: 20000 });
    const name = await p.locator('.ring-item[aria-label="Treks"]').boundingBox(); await p.mouse.click(name.x + name.width / 2, name.y + name.height / 2); await p.waitForURL('**/treks/');
  },
  'compass arrow finds north, and the ring answers to tilt and shake': async () => {
    const p = await open(phone, ''); const v = (k) => p.$eval('.ring', (r, k) => parseFloat(r.style.getPropertyValue(k)), k);
    const hold = (alpha, beta, gamma) => p.evaluate(([alpha, beta, gamma]) => { clearInterval(window.held); const f = () => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha, beta, gamma, absolute: true })); f(); window.held = setInterval(f, 16); }, [alpha, beta, gamma]);
    const points = (deg) => p.waitForFunction((d) => { const n = parseFloat(document.querySelector('.ring').style.getPropertyValue('--north')); return Math.abs(((((n - d + 180) % 360) + 360) % 360) - 180) < 2; }, deg, { timeout: 15000 });
    assert.ok(await p.locator('[data-find-north]').isHidden()); await hold(90, 30, 0); await points(90);   // top edge faces west, so north is to the right
    await hold(270, 88, 0); await points(270); // held upright, facing east: north is to the left
    await hold(350, 30, 0); await points(350); await hold(10, 30, 0); await points(10); // across north without going the long way
    await hold(10, 30, 25); await p.waitForFunction(() => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--roll'))) > 5, null, { timeout: 15000 });
    const before = await v('--turn'); await p.evaluate(() => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 20, y: 0, z: 0 }, rotationRate: { alpha: 0, beta: 0, gamma: 0 }, interval: 16 })));
    await p.waitForFunction((b) => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--turn')) - b) > 25, before, { timeout: 15000 });
    const pace = await p.$$eval('.ring-layer', (l) => l.map((e) => +e.style.getPropertyValue('--pace'))); assert.ok(pace[0] * pace[1] < 0, 'outer and inner markers must turn against each other');
  },
  'a name shows only while its icon passes the arrow': async () => {
    const p = await open(phone, '');
    const names = () => p.$$eval('a.ring-item', (l) => { const r = document.querySelector('.ring').style, t = parseFloat(r.getPropertyValue('--turn')) - parseFloat(r.getPropertyValue('--north')); return l.map((a, i) => ({ off: Math.abs(((((i + 0.5) * 360 / l.length + t + 180) % 360) + 360) % 360 - 180), seen: +getComputedStyle(document.querySelectorAll('.ring-names span')[i]).opacity })); });
    const lit = () => p.waitForFunction(() => [...document.querySelectorAll('.ring-names span')].some((s) => getComputedStyle(s).opacity > 0.9), null, { timeout: 25000 });
    await lit(); let all = await names(); assert.equal(all.filter((n) => n.seen > 0.1).length, 1); assert.ok(all.find((n) => n.seen > 0.9).off < 5);
    // north moves away: that name goes, and the one now at the arrow shows
    const to = (await p.$eval('.ring', (r) => parseFloat(r.style.getPropertyValue('--turn')))) + 90;
    await p.evaluate((n) => setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: n, beta: 0, gamma: 0, absolute: true })), 16), to);
    await p.waitForFunction((n) => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--north')) - n) < 2, to, { timeout: 15000 });
    await lit(); all = await names(); for (const n of all) if (n.off > 12) assert.ok(n.seen < 0.1, `a name shows ${n.off} degrees from the arrow`);
  },
  'header stays black down the page': async () => {
    for (const o of [desk, phone]) { const p = await open(o, 'treks/'); await p.evaluate(() => scrollTo(0, 1600)); await p.waitForFunction(() => getComputedStyle(document.querySelector('[data-head]')).backgroundColor === 'rgb(19, 19, 19)', null, { timeout: 15000 }); }
  },
  'printed codes land on the right section': async () => {
    for (const [from, to] of [['package-category/trekking/', 'treks/'], ['package-category/cycling/', 'cycling/'], ['package-category/climbing-expeditions/', 'climbing/'], ['package-category/jeep-tours/', 'jeep/']]) { const p = await open(phone, from); await p.waitForURL(at + to); }
  },
};
let failed = 0;
await Promise.all(Object.entries(tests).map(async ([name, t]) => { try { await t(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 3).join(' ')}`); } }));
await browser.close(); server.kill(); process.exit(failed ? 1 : 0);

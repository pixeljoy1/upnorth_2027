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
  'every card shows its arrow, and only the photo and name open the page': async () => {
    for (const size of [desk, phone]) {
      const p = await open(size, 'treks/'); const cards = await p.locator('[data-card]').count();
      assert.equal(await p.locator('[data-card] .card-top .go:visible').count(), cards);
      const card = p.locator('[data-card]').first();
      await card.locator('.specs').click(); await card.locator('.card-body > p:not(.label)').click(); await p.waitForTimeout(300);
      assert.match(p.url(), /\/treks\/$/);
      await card.locator('.go').click(); await p.waitForURL(/\/treks\/[a-z-]+\/$/); await p.context().close();
    }
    const h = await open(phone, ''); assert.equal(await h.locator('.run-panel .btn').count(), 5);
    const first = h.locator('.run-panel').first(); await first.scrollIntoViewIfNeeded();
    await first.click({ position: { x: 150, y: 60 } }); await h.waitForTimeout(300); assert.equal(h.url(), at);
    await first.locator('.btn').click(); await h.waitForURL('**/treks/'); await h.context().close();
  },
  'breadcrumb stands on every inner page and leads back up': async () => {
    const p = await open(phone, 'treks/chanderkhani-pass/');
    assert.deepEqual(await p.$$eval('.trail li', (l) => l.map((x) => x.textContent)), ['Home', 'Treks', 'Kullu valley']);
    assert.ok((await p.locator('.trail a').first().boundingBox()).height >= 44);
    await p.tap('.trail a >> text=Treks'); await p.waitForURL('**/treks/');
    for (const path of ['treks/', 'cycling/', 'climbing/', 'jeep/', 'camps/', 'base-camp/', 'safety/', 'about/', 'reach/', 'plan/', 'terms/']) {
      await p.goto(at + path); assert.equal(await p.locator('main .trail [aria-current="page"]:visible').count(), 1, path);
    }
    await p.goto(at); assert.equal(await p.locator('.trail').count(), 0); await p.context().close();
  },
  'every icon on the safety ring leads to its own words': async () => {
    for (const o of [desk, phone]) {
      const p = await open(o, 'safety/'); const links = await p.$$eval('a.ring-item', (l) => l.map((a) => a.getAttribute('href'))); assert.equal(links.length, 6); assert.equal(new Set(links).size, 6);
      for (const h of links) {
        assert.equal(await p.locator(h).count(), 1, h); await p.evaluate(() => new Promise((done) => { let y = -1, still = 0; const look = () => { still = scrollY === y ? still + 1 : 0; y = scrollY; if (still > 12) done(); else requestAnimationFrame(look); }; look(); })); // let the last glide finish first
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await p.locator(`a.ring-item[href="${h}"]`).click({ force: true });
        await p.waitForFunction((q) => { const r = document.querySelector(q).getBoundingClientRect(); return location.hash === q && r.top > -4 && r.top < innerHeight * 0.8; }, h, { timeout: 15000 });
      }
      await p.context().close();
    }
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
    await p.evaluate((v) => scrollTo(0, v + 700), y); await p.waitForFunction((a) => document.querySelector('.run-track').getBoundingClientRect().left < a - 200, a, { timeout: 15000 });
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
  'every climb has its height scale and portrait, with the same summit height': async () => {
    const p = await open(desk, 'climbing/');
    const rows = await p.locator('.peak').evaluateAll((l) => l.map((e) => ({ href: e.href, alt: e.querySelector('.alt').textContent.trim(), line: !!e.querySelector('.line') })));
    const drawn = rows.filter((r) => r.line); assert.equal(rows.length, 7); assert.equal(drawn.length, 6);
    for (const r of drawn) { await p.goto(r.href); assert.equal((await p.locator('.height li.top small').last().textContent()).trim(), r.alt, r.href); }
  },
  'ride computer and roadbook keep step with the road': async () => {
    const at = (p, n) => p.evaluate((v) => scrollTo({ top: document.querySelector('[data-route3d]').getBoundingClientRect().top + scrollY + (v - 0.45) * innerHeight, behavior: 'instant' }), n), num = (p, k) => p.$eval(`[data-d="${k}"]`, (e) => parseFloat(e.textContent.replace(/,/g, '')));
    let p = await open(desk, 'cycling/manali-to-leh/'); await at(p, 0.4); await p.waitForSelector('.route3d.live', { timeout: 20000 }); await at(p, 2.5); await p.waitForSelector('.dash-climb.on[data-climb=rohtang]');
    assert.ok((await num(p, 'ridden')) > 5); await at(p, 13.3); await p.waitForFunction(() => document.querySelector('[data-d=togo]').textContent === '0'); assert.ok((await num(p, 'climbed')) > 8000); assert.equal(await p.locator('.dash-climb.on').count(), 0); await p.close();
    p = await open(phone, 'jeep/trans-himalayan/'); await at(p, 0.4); await p.waitForSelector('.route3d.live', { timeout: 20000 }); await at(p, 8.5); await p.waitForFunction(() => parseFloat(document.querySelector('[data-d=trip]').textContent) > 660);
    assert.equal(await p.locator('.dash-book li.on').count(), 1); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  },
  'the ground around base camp turns with its skyline': async () => {
    const go = (p, n) => p.evaluate((v) => { const r = document.querySelectorAll('.place .route3d-step')[Math.floor(v)].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (v % 1) * r.height - 0.45 * innerHeight, behavior: 'instant' }); }, n);
    for (const size of [desk, phone]) {
      const p = await open(size, 'base-camp/'); await go(p, 0.4); await p.waitForSelector('.place.live', { timeout: 20000 }); await go(p, 4.5);
      await p.waitForFunction(() => document.querySelector('[data-place-way]').textContent === 'SE' && document.querySelector('[data-mark=pass].on')); // the pass lies south-east
      await go(p, 5.5); await p.waitForFunction(() => document.querySelectorAll('.skyline-mark.on').length === 9); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (size === desk) { await p.click('[data-see=deo-tibba]'); await p.waitForFunction(() => document.querySelector('[data-place-deg]').textContent === '65°'); assert.equal(await p.getAttribute('[data-see=deo-tibba]', 'aria-pressed'), 'true'); }
      await p.close();
    }
    const p = await open({ ...desk, reducedMotion: 'reduce' }, 'base-camp/'); await p.evaluate(() => document.querySelector('.place').scrollIntoView()); await p.waitForSelector('.place.flat'); assert.ok(await p.locator('.place .route3d-flat').isVisible()); await p.close();
  },
  'long 3D routes stop at their passes and top': async () => {
    for (const [path, card, name, height] of [['cycling/manali-to-leh/', 11.4, 'Khardung La', '5,359 m'], ['climbing/manirang/', 7.9, 'Manirang', '6,593 m'], ['jeep/trans-himalayan/', 0.4, 'Start', '2,250 m']]) {
      const p = await open(desk, path); const go = (n) => p.evaluate((v) => scrollTo({ top: document.querySelector('[data-route3d]').getBoundingClientRect().top + scrollY + (v - 0.45) * innerHeight, behavior: 'instant' }), n);
      await go(0.4); await p.waitForSelector('.route3d.live', { timeout: 20000 }); await go(card);
      await p.waitForFunction(([n, h]) => document.querySelector('[data-hud-day]').textContent === n && document.querySelector('[data-hud-alt]').textContent === h, [name, height], { timeout: 15000 });
      assert.equal(await p.locator('.route3d.flat').count(), 0); await p.close();
    }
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
      const [d] = await Promise.all([p.waitForEvent('download'), p.click(link)]); assert.equal(d.suggestedFilename(), 'UpNorth brochure 2027.pdf');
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
  'ring answers to tilt and shake while the north arrow stays upright': async () => {
    const p = await open(phone, ''); const v = (k) => p.$eval('.ring', (r, k) => parseFloat(r.style.getPropertyValue(k)), k);
    const arrow = () => p.$eval('.ring-north path', (e) => { const r = e.getBoundingClientRect(), d = document.querySelector('.ring').getBoundingClientRect(); return [r.x + r.width / 2 - d.x - d.width / 2, r.y - d.y, r.width, r.height].map((n) => +n.toFixed(2)); });
    const first = await arrow(); assert.ok(Math.abs(first[0]) < 0.6 && first[1] < 0 && first[3] > first[2], 'the arrow stands upright at the top');
    await p.evaluate(() => { let n = 0; setInterval(() => { n += 3; for (const t of ['deviceorientation', 'deviceorientationabsolute']) dispatchEvent(new DeviceOrientationEvent(t, { alpha: n % 360, beta: 30, gamma: Math.min(25, n / 3), absolute: t.endsWith('absolute') })); }, 16); });
    await p.waitForFunction(() => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--roll'))) > 5, null, { timeout: 15000 }); assert.deepEqual(await arrow(), first);
    await p.waitForTimeout(1600); assert.ok(await p.locator('[data-motion]').isHidden(), 'no need to ask once movement is felt');
    const before = await v('--turn'); await p.evaluate(() => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 20, y: 0, z: 0 }, rotationRate: { alpha: 0, beta: 0, gamma: 0 }, interval: 16 })));
    await p.waitForFunction((b) => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--turn')) - b) > 25, before, { timeout: 15000 }); assert.deepEqual(await arrow(), first);
    const pace = await p.$$eval('.ring-layer', (l) => l.map((e) => +e.style.getPropertyValue('--pace'))); assert.ok(pace[0] * pace[1] < 0, 'outer and inner markers must turn against each other');
  },
  'a name shows only while its icon passes the arrow': async () => {
    const p = await open(phone, '');
    await p.waitForFunction(() => [...document.querySelectorAll('.ring-names span')].some((s) => getComputedStyle(s).opacity > 0.9), null, { timeout: 25000 });
    const all = await p.$$eval('.ring-names span', (l) => { const t = parseFloat(document.querySelector('.ring').style.getPropertyValue('--turn')); return l.map((s, i) => ({ off: Math.abs((((((i + 0.5) * 360) / l.length + t + 180) % 360) + 360) % 360 - 180), seen: +getComputedStyle(s).opacity })); });
    assert.equal(all.filter((n) => n.seen > 0.1).length, 1); assert.ok(all.find((n) => n.seen > 0.9).off < 5);
    await p.waitForFunction(() => [...document.querySelectorAll('.ring-names span')].every((s) => getComputedStyle(s).opacity < 0.05), null, { timeout: 25000 }); // and it goes again
  },
  'map to base camp fits the screen and follows the steps': async () => {
    for (const o of [desk, phone]) {
      const p = await open(o, 'reach/'); await p.waitForSelector('.way.live'); const w = o.viewport.width;
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w); const m = await p.locator('.way-map').boundingBox(); assert.ok(m.x >= 0 && m.x + m.width <= w + 0.5, 'the map is wider than the screen');
      const leg = () => p.$$eval('.way-leg', (l) => l.map((e) => +e.style.getPropertyValue('--l'))); assert.equal((await leg())[2], 0);
      await p.locator('.way-step').last().evaluate((e) => { const r = e.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight * (innerWidth < 900 ? 0.74 : 0.45)); });
      await p.waitForFunction(() => [...document.querySelectorAll('.way-leg')].every((e) => e.style.getPropertyValue('--l') === '1.0000'), null, { timeout: 15000 });
      for (const name of ['.way-camp rect', '.way-camp text']) { const b = await p.locator(name).first().boundingBox(); assert.ok(b.x > 0 && b.x + b.width < w && b.y > 55, 'base camp is not in view at the end'); }
      assert.equal(await p.$eval('.way-step.on h2', (e) => e.textContent), 'Base camp, Ghurdaur');
    }
    const p = await open({ ...phone, reducedMotion: 'reduce' }, 'reach/'); assert.equal(await p.locator('.way.live').count(), 0); assert.equal(await p.locator('.way-dot.on').count(), 0);
  },
  'opening fits the first screen with the logo, and its lines follow one another': async () => {
    for (const o of [desk, phone]) {
      const p = await open(o, ''); const shown = () => p.$$eval('.opening-lines > .on', (l) => l.map((e) => e.textContent).join('|')); assert.equal(await shown(), 'The Himalayas, with people who call it home.');
      assert.equal(await p.$eval('.head-logo', (e) => getComputedStyle(e).opacity), '1');
      const top = () => p.$eval('.ring', (e) => e.getBoundingClientRect().top); await p.evaluate(() => scrollTo(0, 60)); await p.waitForTimeout(200); const a = await top();
      const lines = ['The Himalayas, with people who call it home.', 'Bring your people up north.', 'Fresh trails, wide open skies.', 'Arrive as a group. Leave as a team.', 'Mountains kept as wild as we found them.'];
      for (const [i, line] of lines.entries()) {
        await p.evaluate((f) => { const e = document.querySelector('.opening'); scrollTo(0, scrollY + e.getBoundingClientRect().top + (e.offsetHeight - e.firstElementChild.offsetHeight) * f); }, (i + 0.5) / lines.length);
        await p.waitForFunction((l) => { const on = document.querySelectorAll('.opening-lines > .on'); return on.length === 1 && on[0].textContent === l && getComputedStyle(on[0]).opacity === '1'; }, line, { timeout: 15000 });
      }
      assert.ok(Math.abs((await top()) - a) < 40, 'the ring should stay while the lines change');
    }
    for (const [width, height] of [[1366, 625], [1470, 700], [1920, 950], [2560, 1300]]) {
      const p = await open({ viewport: { width, height } }, ''); const end = await p.$eval('.opening-lines .on', (e) => e.getBoundingClientRect().bottom);
      assert.ok(end < height - 40, `the line ends at ${end} on a ${width} by ${height} screen`); await p.context().close();
    }
    const p = await open({ ...phone, reducedMotion: 'reduce' }, ''); assert.equal(await p.locator('.opening.live').count(), 0); assert.ok(await p.getByText('Mountains kept as wild as we found them.').isVisible());
  },
  'film before the footer changes, pauses, and falls back to the photograph': async () => {
    const clip = fs.readFileSync('tests/clip.webm');
    for (const o of [desk, phone]) {
      const c = await browser.newContext(o), p = await c.newPage(); await p.route('https://videos.pexels.com/**', (r) => r.fulfill({ contentType: 'video/webm', body: clip }));
      await p.goto(at); assert.equal(await p.$eval('.film video', (v) => v.src), '', 'nothing loads before it is near');
      await p.$eval('.film', (e) => scrollTo(0, scrollY + e.getBoundingClientRect().top)); await p.waitForSelector('.film video.on', { state: 'attached', timeout: 20000 });
      const first = await p.$eval('.film video.on', (v) => v.dataset.clip); await p.waitForFunction((f) => { const v = document.querySelector('.film video.on'); return v && v.dataset.clip !== f; }, first, { timeout: 30000 });
      const mark = await p.locator('.film-mark img').boundingBox(); assert.ok(Math.abs(mark.x + mark.width / 2 - o.viewport.width / 2) < 2, 'the logo is centred');
      await p.click('[data-film-pause]'); assert.equal(await p.$eval('.film video.on', (v) => v.paused), true); assert.equal(await p.textContent('[data-film-pause]'), 'Play film');
      await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(400); assert.ok(Math.abs(await p.$eval('.film-back', (e) => e.getBoundingClientRect().bottom - innerHeight)) < 2, 'the picture stays behind the footer');
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), o.viewport.width); await c.close();
    }
    for (const reducedMotion of ['reduce', 'no-preference']) {
      const c = await browser.newContext({ ...desk, reducedMotion }), p = await c.newPage(); await p.route('https://videos.pexels.com/**', (r) => r.abort()); await p.goto(at);
      await p.$eval('.film', (e) => scrollTo(0, scrollY + e.getBoundingClientRect().top)); await p.waitForTimeout(1500);
      assert.equal(await p.locator('.film video.on').count(), 0); assert.ok(await p.locator('.film-back img').isVisible()); assert.ok(await p.locator('[data-film-pause]').isHidden()); await c.close();
    }
  },
  'Instagram can be reached from every page': async () => {
    const link = 'https://www.instagram.com/upnorthhimalaya/';
    for (const path of ['', 'treks/', 'plan/', 'terms/']) { const p = await open(phone, path); assert.ok(await p.locator(`.foot a[href="${link}"]`).isVisible(), path); await p.tap('[data-menu-open]'); assert.ok(await p.locator(`[data-sheet] a[href="${link}"]`).isVisible(), path); await p.context().close(); }
    const p = await open(desk, ''); assert.equal(await p.locator(`.gram a[href="${link}"]`).count(), 7);
  },
  'links that leave the site open a new tab and keep this one': async () => {
    for (const path of ['', 'base-camp/', 'reach/', 'plan/']) { const p = await open(desk, path); const bad = await p.$$eval('a[href^="http"]', (l) => l.filter((a) => a.origin !== location.origin && (a.target !== '_blank' || !a.relList.contains('noopener'))).map((a) => a.href)); assert.deepEqual(bad, [], path); await p.context().close(); }
    const p = await open(desk, ''); await p.context().route('https://www.instagram.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'ok' }));
    const [tab] = await Promise.all([p.context().waitForEvent('page'), p.locator('.foot a[href*="instagram"]').click()]); await tab.waitForURL('https://www.instagram.com/upnorthhimalaya/'); assert.equal(p.url(), at);
  },
  'the lead profile fills half the screen to every edge': async () => {
    const p = await open(desk, 'about/#team'); await p.waitForTimeout(600); const ph = await p.locator('.story .ph').boundingBox(), head = await p.locator('[data-head]').boundingBox();
    assert.ok(Math.abs(ph.x - 680) < 1 && Math.abs(ph.width - 680) < 1, 'half the width, no margin'); assert.ok(Math.abs(ph.y - head.y - head.height) < 3, `the photo starts ${ph.y}, the header ends ${head.y + head.height}`); assert.ok(ph.height > 700);
    const q = await open(phone, 'about/'); const m = await q.locator('.story .ph').boundingBox(); assert.ok(m.x === 0 && m.width === 390); assert.equal(await q.evaluate(() => document.documentElement.scrollWidth), 390);
  },
  'names stand right above their words': async () => {
    for (const [path, name, words] of [['', '.list-rows .item', '.list-rows p'], ['camps/', '.told-rows .sub', '.told-rows p'], ['reach/', '.far .item', '.far .title'], ['treks/chanderkhani-pass/', '.days .item', '.days p'], ['terms/', '.blocks dt', '.blocks dd']]) {
      const p = await open(desk, path); const a = await p.locator(name).first().boundingBox(), b = await p.locator(words).first().boundingBox();
      assert.ok(Math.abs(a.x - b.x) < 2 && b.y - a.y - a.height < 24 && b.y > a.y, `${path} ${name}`); await p.context().close();
    }
  },
  'old rules and disclaimer addresses open the full terms': async () => {
    const p = await open(phone, 'rules/'); await p.waitForURL(at + 'terms/#house-rules'); const t = await p.textContent('main');
    for (const part of ['50% advance payment', '80% of the advance', '50% of the advance', 'Kullu jurisdiction', '2 to 4 weeks', 'Pets are not allowed', '7 to 11 AM', 'right of privacy']) assert.ok(t.includes(part), part);
    const q = await open(phone, 'disclaimer-policy/'); await q.waitForURL(at + 'terms/');
  },
  'header stays black down the page': async () => {
    for (const o of [desk, phone]) { const p = await open(o, 'treks/'); await p.evaluate(() => scrollTo(0, 1600)); await p.waitForFunction(() => getComputedStyle(document.querySelector('[data-head]')).backgroundColor === 'rgb(19, 19, 19)', null, { timeout: 15000 }); }
  },
  'printed codes land on the right section': async () => {
    for (const [from, to] of [['package-category/trekking/', 'treks/'], ['package-category/cycling/', 'cycling/'], ['package-category/climbing-expeditions/', 'climbing/'], ['package-category/jeep-tours/', 'jeep/']]) { const p = await open(phone, from); await p.waitForURL(at + to); }
  },
};
let failed = 0;
// Four at a time, so that a small machine keeps up.
const queue = Object.entries(tests);
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = queue.shift());) { const [name, t] = job; try { await t(); console.log(`ok    ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 3).join(' ')}`); } } }));
await browser.close(); server.kill(); process.exit(failed ? 1 : 0);

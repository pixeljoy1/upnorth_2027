// Asks a published site whether every page, old address and important file answers as it should.
// Usage: npm run check:live                         (https://upnorth.co.in)
//        npm run check:live -- https://newsite.upnorth.co.in   (the test copy)
//        npm run check:live -- http://localhost:8080           (a copy on this computer, asked as upnorth.co.in)
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';

const home = 'https://upnorth.co.in';
const at = (process.argv[2] ?? home).replace(/\/$/, '');
const local = /^https?:\/\/localhost(:|$)/.test(at), test = !local && at !== home;
const ask = (path, headers = {}, from = at) => new Promise((ok, no) => {
  const u = new URL(from + path);
  (u.protocol === 'https:' ? https : http).get(u, { headers: { 'user-agent': 'upnorth-check', ...(local && { host: 'upnorth.co.in' }), ...headers }, timeout: 20000 }, (r) => {
    let body = ''; r.setEncoding('utf8'); r.on('data', (d) => { body += d; }); r.on('end', () => ok({ status: r.statusCode, to: r.headers.location, type: r.headers['content-type'] ?? '', hidden: r.headers['x-robots-tag'] ?? '', body }));
  }).on('timeout', function () { this.destroy(new Error('no answer in 20 seconds')); }).on('error', no);
});
const problems = []; let asked = 0;
const expect = async (path, what, right, headers, from) => {
  asked++;
  try { const r = await ask(path, headers, from); if (!right(r)) problems.push(`${path}: expected ${what}, got ${r.status}${r.to ? ` to ${r.to}` : ''}`); return r; }
  catch (e) { problems.push(`${path}: ${e.message}`); }
};
const page = (r) => r.status === 200 && r.body.includes('UpNorth') && !/name="robots"/.test(r.body) && (!test || /noindex/.test(r.hidden));

const map = await expect('/sitemap.xml', 'the list of pages', (r) => r.status === 200 && r.body.includes('<urlset'));
const paths = [...(map?.body ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
if (paths.length < 30) problems.push(`/sitemap.xml: only ${paths.length} pages listed`);
for (const p of paths) await expect(p, test ? 'a page, kept out of search engines' : 'a live page, open to search engines', page);
for (const [from, to] of Object.entries(JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8')))) await expect(from, `a move to ${to}`, (r) => (test ? r.status === 200 && r.body.includes(`url=${to}"`) : r.status === 301 && r.to === home + to));
await expect('/up-north-brochure-2027.pdf', 'the brochure', (r) => r.status === 200 && r.type.includes('pdf'));
await expect('/robots.txt', 'the search engine file', (r) => r.status === 200 && r.body.includes('sitemap.xml'));
await expect('/no-such-page/', 'the "page not found" page', (r) => r.status === 404 && r.body.includes('UpNorth'));
if (!test) await expect('/?p=123', 'gone', (r) => r.status === 410);
await expect('/wp-login.php', 'nothing left of the old site', (r) => r.status === 404);
if (at === home) {
  await expect('/', 'a move to https', (r) => r.status === 301 && r.to === `${home}/`, {}, 'http://upnorth.co.in');
  await expect('/', 'a move to the address without www', (r) => r.status === 301 && r.to === `${home}/`, {}, 'https://www.upnorth.co.in');
}
console.log(`${asked} addresses asked at ${at}.`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); } console.log('Everything answers as it should.');

// Serves dist/ the way GitHub Pages does. Usage: node tests/serve.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve('dist'), base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', pdf: 'application/pdf' };
export const file = (u) => { const p = decodeURIComponent(u.split(/[?#]/)[0]); if (!p.startsWith(base)) return null; let f = path.join(root, p.slice(base.length)); if (!f.startsWith(root)) return null; if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); return fs.existsSync(f) ? f : null; };
export const serve = (port) => new Promise((ok) => { const s = http.createServer((q, r) => { const f = file(q.url); const g = f ?? path.join(root, '404.html'); r.writeHead(f ? 200 : 404, { 'content-type': types[g.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(g).pipe(r); }).listen(port, () => ok(s)); });
if (process.argv[1]?.endsWith('serve.mjs')) { await serve(Number(process.argv[2]) || 4321); console.log(`Open http://localhost:${process.argv[2] || 4321}${base}`); }

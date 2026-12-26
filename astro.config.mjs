import { defineConfig } from 'astro/config';
import fs from 'node:fs';

// SITE_URL and BASE_PATH are set by the GitHub workflow. Defaults suit local work.
const site = process.env.SITE_URL ?? 'http://localhost:4321';
const base = process.env.BASE_PATH ?? '/';
const at = (p) => `${base.replace(/\/$/, '')}${p}`;

// Old addresses, including the ones printed as QR codes in the brochure, keep working.
const redirects = {};
for (const [from, dest] of Object.entries(JSON.parse(fs.readFileSync('./src/data/redirects.json', 'utf8')))) redirects[from] = at(dest);

export default defineConfig({ site, base, trailingSlash: 'always', redirects, devToolbar: { enabled: false } });

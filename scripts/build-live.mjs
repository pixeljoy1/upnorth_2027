// Builds the launch version for https://upnorth.co.in into dist/, with the rules file its hosting (Apache or LiteSpeed, cPanel) reads.
// Usage: npm run build:live
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const host = 'upnorth.co.in';
const env = { ...process.env, SITE_URL: `https://${host}`, BASE_PATH: '/', SITE_STAGE: 'live' };
const built = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { stdio: 'inherit', env });
if (built.status !== 0) process.exit(built.status ?? 1);

const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const moves = Object.entries(JSON.parse(fs.readFileSync('src/data/redirects.json', 'utf8')))
  .map(([from, to]) => `RewriteRule ^${literal(from.replace(/^\/|\/$/g, ''))}/?$ https://${host}${to} [R=301,NE,L]`);

// Another website can live in a folder inside this one on the same hosting account, and would inherit these rules.
// The first rule keeps them to upnorth.co.in alone.
fs.writeFileSync('dist/.htaccess', `# Made by scripts/build-live.mjs. Change that script or src/data/redirects.json, not this file.
DirectoryIndex index.html
ErrorDocument 404 /404.html

# A test copy on a subdomain, such as test.upnorth.co.in, stays out of search engines
<IfModule mod_setenvif.c>
<IfModule mod_headers.c>
SetEnvIfNoCase Host "^(?!www\\.).+\\.${literal(host)}(:\\d+)?$" UPNORTH_TEST
Header always set X-Robots-Tag "noindex, nofollow" env=UPNORTH_TEST
</IfModule>
</IfModule>

<IfModule mod_rewrite.c>
RewriteEngine On
RewriteBase /

# Any other website on this hosting account: leave it alone
RewriteCond %{HTTP_HOST} !^(www\\.)?${literal(host)}(:\\d+)?$ [NC]
RewriteRule ^ - [L]

# Certificate renewal must stay reachable without https, and so must the page for a missing file
RewriteRule ^(\\.well-known/|404\\.html$) - [L]

# Addresses of the old WordPress site that have no page any more, such as /?p=123
RewriteCond %{QUERY_STRING} (^|&)(p|page_id|cat|tag|m|author|feed|s|attachment_id)= [NC]
RewriteRule ^$ - [G,L]

# Old addresses, six of them printed as QR codes
${moves.join('\n')}

# One address for every page: https, without www
RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} ^www\\. [NC]
RewriteRule ^(.*)$ https://${host}/$1 [R=301,NE,L]
</IfModule>
`);
// Files here carry a new name whenever they change, so browsers may keep them for a year.
fs.writeFileSync('dist/_astro/.htaccess', `<IfModule mod_headers.c>
Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`);
console.log(`Ready for ${host}: upload everything inside dist/, including the hidden .htaccess file. ${moves.length} old addresses forward.`);

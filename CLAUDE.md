# UpNorth website

UpNorth takes groups into the Himalayas from its own base camp near Naggar, Kullu valley. This repository is their new website: a working starter, the design rules behind it, and all content known so far. The site should feel like shackleton.com in behaviour and restraint, and look like UpNorth's 2027 brochure.

## Read before you change anything
1. `docs/02-design-system.md` before any visual work.
2. `docs/03-interaction-and-motion.md` before touching menus, scrolling, hover or 3D.
3. `docs/05-page-specs.md` for the page you are working on.
4. `docs/07-content-status.md` before writing or changing any fact.
Look at the matching brochure page in `reference/brochure/pages/` too. When this code and a doc disagree, ask.

## Rules that are never broken
- No purple, violet, magenta or bright blue. The owner has raised this twice. Dark navy skies count: use neutral ink and grey. Blue appears only inside the logo.
- Orange `#E8932F` is for routes, markers, gauges and small signals. Never for large areas or buttons.
- Square corners. The only circles are the compass ring, its small seals, the base camp hub and dots on a route.
- Thin line icons from `src/icons` only. Never filled, coloured, badged or emoji.
- Photographs over illustration. No cartoon scenes, no stock look, no generated people or places.
- Never invent a quote, a client, a number, a certificate or a safety fact. If it is unknown it stays a "to come" panel.
- Do not name other tour operators. Do not redraw, recolour or crop the logo.
- Groups only. Never suggest that individuals can join an open batch.
- Treetops Cottage gets one small mention, on the base camp page: a separate enterprise under the same owner. The one other place is the director's profile in Meet the team.
- Nothing is copied from Shackleton: no code, images, text, logo or fonts. Only patterns of behaviour.
- Old addresses in `src/data/redirects.json` must keep working. Six of them are printed as QR codes.
- Take nothing from the current site's database or server.

## Voice
The name is always written UpNorth: one word, capital U and N. The words "up north" appear only as a direction, in "Bring your people up north." The mountains are always the Himalayas, plural; "Himalayan" as an adjective is fine.
Plain, warm, short. Sentence case. A fact beats an adjective. No long dashes, no exclamation marks, no slogans. See `docs/01-brand-and-voice.md`.

## Commands
```
npm install
npm run dev               http://localhost:4321
npm run build
npm run check             types
npm run check:content     what UpNorth still has to confirm, and the design rules
npm test                  every page, desktop and phone (first time: npx playwright install chromium)
npm run test:behaviour    menus, filter, form, keyboard, 3D route, printed codes
npm run photos:fetch      copies the photos from the current site
npm run photo -- <file> <name> --alt "..."        tones a photo and adds it
npm run terrain -- <track.gpx> <name> "<Title>"   makes a real 3D route
npm run route -- <name>   rebuilds a long road or climb from scripts/tracks
npm run place             rebuilds the ground and skyline around base camp
```
Run build, both tests and `check:content` before you say something is finished, and look at the page yourself at 1360 px and 390 px wide.

## Where things are
- `src/content/journeys/*.json`: one file per journey, 20 in all. The page is built from it.
- `src/data/site.ts`: contact details, safety, stays, camps, quotes, what is included.
- `src/styles/global.css`: design tokens at the top, then one block per component.
- `src/components`, `src/pages`, `src/scripts/main.ts` (all behaviour), `src/scripts/route3d.ts`.
- `reference/`: brochure, guideline, photos, codes, old site text. Never published, and not in this repository because it is public. It is in the original website package; copy it in locally, git ignores it.
- Astro, plain CSS, small TypeScript, three.js for the route only. Do not add a CSS framework, a component library, a scroll library or a CMS without asking.
- `SITE_STAGE` is empty for previews (labels show, search engines stay out) and `live` for launch.

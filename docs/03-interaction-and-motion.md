# Interaction and motion

What Shackleton's site does, measured in a browser on 26 December 2026, and how UpNorth carries it. We take the behaviour. The code, pictures, words and fonts are our own.

## The character of it
Long, soft landings. Things arrive once, from below, and stay. Neighbours step back rather than the chosen thing jumping forward. Nothing bounces, spins, glows or loops, except the compass ring, which turns very slowly at the owner's request. The page never waits for an animation.

- Curve: `cubic-bezier(0.19, 1, 0.22, 1)` for nearly everything.
- Times: 0.3 s small, 0.6 s buttons and photos, 0.9 s arrivals, 1.1 s photo wipes.
- Hover effects only where there is a real pointer. Touch gets the end state.
- `prefers-reduced-motion`: no movement, everything visible, flat map in place of 3D.
- Without scripts every page still reads from top to bottom.

## Pattern by pattern
| Shackleton | UpNorth | Where |
|---|---|---|
| Black announcement bar, then a header that lies clear over the hero with white text and hairlines | Same. Bar says "Planning for a group?" | Header |
| Header becomes shorter and solid once the hero has passed; the large logo gives way to a small mark | Always on black, never white, as the owner asked: clear over the photograph at the very top, ink with the white logo from the first scroll. On phones the menu is in the top left corner with the logo beside it, and brochure, phone and directions are together on the right. On Home the header logo is absent until the ring has scrolled away | `[data-head]` in main.ts |
| Large menu: ink panel with links on the left, two photo cards on the right, page dimmed, other links fade | Same, for Journeys and Treks. Opens on hover or Enter, stays 180 ms after you leave, Escape closes it | Header |
| Button text rolls up letter by letter; the arrow leaves by the top right as another arrives; hairline before the arrow | Same: 0.6 s, 10 ms a letter | Button, Roll |
| Photos rest slightly enlarged and settle when pointed at | 1.03 to 1 | `.zoom` |
| In a set, the others dim | Others drop to 0.45 | menus, ring, peaks |
| Text block on a photo rises and a button is revealed from its lower edge | Same | Run, JourneyCard |
| Breadcrumb | The small tag above each title is the breadcrumb, drawn as a short route: links joined by a hairline, an orange dot where you are. Links always carry a thin underline; the last stop is not a link and has none. On a journey the dot marks the place (Home, Treks, Kullu valley) and the title follows. Every inner page, not the home page or the not-found page | Trail |
| Cards that open a page | A square 48 px arrow (`.go`) is always visible at the corner of the photo, on phones too, and turns ink on hover. Only the photo and the name are links; text, facts and gaps are not. On the full-height panels on the home page only the words and the button are the link, never the open photo | JourneyCard, Run, ListPage |
| Collection page: hero, cards in threes with place in mono, title, line, rows of facts on a quiet ground; filter bar pinned at the foot of the screen | Same. Filter by grade and month, sort by our order, shortest, highest. Count updates as you choose | ListPage |
| Product page: facts and the buy button pinned to the foot | Days, height, grade, season and "Ask about this" | `.enq` |
| Three short promises under the hero | One group; one team; how we keep you safe | `.usps` |
| Segmented gauges for difficulty and time of year | Grade in four steps, season in twelve months, filling in turn | Gauge |
| Accordions for the small print | Included, not included, what to bring | `details.acc` |
| Tall section that scrolls sideways, with whole and stacked panels | Five ways to go. Pinned from 900 px; a swipe strip on phones | Run |
| Full-screen film before the footer: the scene changes, the logo stays in the middle, facts and the footer rise over the same picture | Home only. Six clips take turns, about six seconds each, with a soft change. The logo and the Muir line hold for most of a screen, then four facts, then the footer over the darkened film. Loads only when near, stops out of sight, has a pause button. Our glacier camp photograph shows first, and instead of the film for reduced motion, data saving or a failed clip | Film, `src/data/film.ts` |
| Chapters: titles left, text at the foot, photograph wiping up | Base camp, Safety, Schools on Home; huts and tents on Base camp. Titles are buttons too. Stacked on phones | Chapters |
| Photos drift slower than the page | Up to 6% | `data-drift` |

## Our own, in the same spirit
- **Ridge dot**: walks along the ridge line as the opener scrolls by.
- **The way to base camp** (`Way`, Reaching us): the map is pinned and glides along the road as the steps are read, a little behind the finger. Lettering keeps its size at every zoom, and a name the edge would cut is left out. The page never scrolls sideways. With reduced motion the whole route stands still, fully drawn.
- **Compass ring**: draws itself in 1.6 s, then its four circles turn about one centre at different paces, the icons at 0.9 degrees a second and the outer markers against the inner ones. A finger or mouse can spin it and it settles back. The orange north arrow stands upright at the top and never moves, as the owner asked: it does not follow the phone's compass. On a phone, tilting leans the circles like a gimbal, twisting drags them, a shake spins them. Phones that must ask first get a small "Turn on motion" button. As a section icon passes the arrow its name fades in between it and the logo, and out again as it moves on; the first comes within a few seconds of opening the page. A mouse makes the ring lean towards it. The logo never moves. Sensor readings are used on the page only and are never stored or sent. It rests when out of view, when a name is pointed at, and with reduced motion.
- **Height profile**: the orange line draws at reading pace.
- **3D route**: see `06-3d-route.md`.

## Arrivals
`data-in` fades and lifts an element 28 px, once, when it is 12% inside the screen. `--d-in: 1, 2, 3` staggers neighbours by 80 ms. `data-wipe` uncovers a photograph from below. Use them on heads, lead text and rows, not on every paragraph.

## Forms
No server. The form writes a WhatsApp message or an email that the visitor reads and sends. Arriving from a journey page fills in the journey. If UpNorth later wants an inbox or a CRM, add it behind the same form, with a privacy note.

## Standards
Keyboard reaches everything, focus ring is orange, touch targets are at least 44 px, text contrast is 4.5 to 1, one `h1` a page. No sound, no autoplay video except the silent film that closes Home (it has a pause button), no pop-ups, no chat bubble, no cookie banner (there are no cookies).

Links that leave the site (Instagram, WhatsApp, Airbnb, Google Maps) always open a new tab, with `target="_blank" rel="noopener"`, so the visitor keeps our page. Links within the site never do.

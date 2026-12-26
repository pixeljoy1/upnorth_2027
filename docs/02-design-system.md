# Design system

The brochure is the parent. `reference/guideline/design-guideline.pdf` is the print version of these rules. Tokens live at the top of `src/styles/global.css`; change them there, never in a component.

## Colour
| Token | Value | Use |
|---|---|---|
| ink | #131313 | text, dark panels, ink buttons |
| night | #151716 | full dark sections, 3D route |
| paper | #F6F5F1 | page ground |
| stone | #EAE8E1 | quiet panels, fact rows, "to come" |
| rule | #BDBBB4 | hairlines |
| orange | #E8932F | route lines, dots, gauges, focus ring, kicker on dark |
| orange-ink | #A85F0C | small orange text on paper, for contrast |

About nine parts paper, stone and photograph to one part ink, and a thread of orange. White is for text on dark and for buttons on photographs. No other colour. `npm run check:content` fails on violet.

## Type
Host Grotesk Regular for almost everything, Medium for item names. DM Mono in capitals for facts and labels. Never bold headlines, never italics.

| Class | Size, phone to desktop | Line | Use |
|---|---|---|---|
| .opener | 48 to 112 px | 0.98 | one per page, on a full photograph |
| .title | 32 to 56 px | 1.06 | section heads |
| .sub | 22 to 28 px | 1.2 | lead paragraph, card and panel heads |
| .item | 20 px, Medium | 1.2 | names in lists |
| body | 17 to 18 px | 1.5 | text, 56 characters wide at most |
| .label | 13 px mono, capitals | 1.4 | facts, places. Use `.m` to keep the metre sign small |

Left aligned. Only the home opener is centred. The font files here are cut down to Latin and do not hold the rupee sign or arrows: write INR, and use the Arrow component. Full fonts are in `reference/fonts`.

## Space and grid
- 12 columns from 900 px, one column below. `.cols` with `.c5`, `.c7`, `.from7` and so on.
- Page margin 16 px on phones, 32 px on desktop. Gutter the same.
- Sections 88 px apart on phones, 136 px on desktop. Tight sections 60% of that.
- Compact. If a panel needs scrolling inside itself, it says too much.
- One breakpoint does most of the work: 900 px.

## Photographs
- Large, quiet, one subject, sky left clear for the title. People small in the land, seen from behind or at work.
- Tone: colour down by a third, slightly cool, no violet. `npm run photo` does this.
- Every segment opens on a full-height nature photograph.
- No rounded crops, frames, shadows, collages or text baked in.
- Journey cards are 4:3 for now because the photos are small. When originals arrive, set `--card-ratio: 1 / 1.43`, the tall Shackleton card.

## Marks
- **Compass ring** (`Ring`): the cover. The circles turn very slowly; the orange arrow marked N stands upright at the top and never moves. Home and Safety only.
- **Ridge** (`Ridge`): torn mountain line at the foot of each opener, with one orange dot that walks along it as you scroll. In the brochure it runs from page to page.
- **Seal** (`Seal`): a small ticked circle round an icon, for the five beliefs, safety facts and nearby places.
- **Contour rows**: pale lines on night. Only for maps and the 3D route.
- **Peak portrait** (`PeakPortrait`): the real mountain in contour rows, seen from the approach, with the line of the climb and one height scale for all climbs. Made by `npm run route`.
- **To come panel** (`Pending`): stone, thin icon, "To come". Preview only.
- **Icons**: Phosphor Thin (MIT, licence beside the files) and a few drawn to match. 28 to 84 px, one stroke weight.

## Components
| Component | What it does |
|---|---|
| Header | bar, header, two large menus, phone sheet |
| Button, Roll, Arrow | the one button, three looks: plain, ink, white |
| Photo | right-sized images, alt text, focus point, drift |
| Run | five ways to go, moving sideways |
| Chapters | pinned text with changing photographs |
| ListPage, JourneyCard | list page with filter bar |
| Gauge | grade in steps, season in months |
| Profile | height line that draws as you scroll |
| Route3D | the 3D route |
| Hub | base camp and the five ways out of it |
| Beliefs, Quotes, Recognised, Footer, Drawing, Ring, Ridge, Seal, Pending | as named |

## Logo
White on photographs, ink, the header and the footer. Blue and black on paper only. Clear space on every side: the height of the U. Nothing touches it. The files are PNG; ask for a vector before using it larger than 420 px wide.

**Names and their words stay together.** A name and the sentence that explains it never sit at the two ends of a wide row. Use a heading at the left with stacked rows at the right (`.told`), or a grid of blocks (`.blocks`): days, distances, house rules.

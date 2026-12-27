# Site map and addresses

```
/                                   Home
/treks/          8 journeys         /treks/<name>/
/cycling/        3 journeys         /cycling/<name>/
/climbing/       7 journeys         /climbing/<name>/
/jeep/           2 journeys         /jeep/<name>/
/camps/                             Adventure camps for schools and colleges
/base-camp/                         Facilities, where you sleep, nearby, Treetops
/safety/
/about/                             Who we are
/plan/                              How it works, enquiry form (?journey=<name> fills it in)
/reach/                             Map, road, rail, air
/terms/
/404.html
```
33 pages. Main menu: Journeys, Treks, Base camp, Safety, Who we are, Plan with us. Reaching us and phone are the two icons on the right.

## Printed codes
These are on paper and can never break.

| Brochure page | Code points to | Lands on |
|---|---|---|
| 16 | /package/chanderkhani-pass-trek-3600-mts/ | /treks/chanderkhani-pass/ |
| 17 | /package-category/trekking/ | /treks/ |
| 18 | /package-category/cycling/ | /cycling/ |
| 19 | /package/manali-leh-khardungla-cycle-tour/ | /cycling/manali-to-leh/ |
| 21, 22 | /package-category/climbing-expeditions/ | /climbing/ |
| 23 | /package-category/jeep-tours/ | /jeep/ |
| 28 | WhatsApp, +91 98160 53370 | no page |

They work only if the new site is at `https://upnorth.co.in`, at the top of the domain.

## All old addresses
50 are listed in `src/data/redirects.json`. The build makes a small forwarding page for each, and `npm run build:live` also writes real 301 redirects for the hosting. `npm test` checks that every one leads to a page.

Old packages with no page yet, sent to the nearest list: Hamta Pastures (4 days, 3,700 m, facts in `reference/content/old-site-packages.md`), Manali to Spiti and Shimla to Manali cycle tours, three motorbike tours, angling. None is in the 2027 brochure. Ask before adding them.

The spam addresses on the old site must not be redirected. They should end in 404.

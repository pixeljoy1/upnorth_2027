# Content status

What is firm, what is not, and what is missing. Run `npm run check:content` for the current list.

## How facts were chosen
The brochure is the parent. Where it and the current website differ, the page shows the brochure's figure and the website's is kept in `currentWebsite` in the journey file. Neither has been checked on the ground. Mr. Sharma should settle each one, then both brochure and site change together.

Two heights deserve a look first:
- **Khardung La**: shown as 5,359 m, the surveyed figure. The old brochure and website said 5,602 m.
- **Hanuman Tibba**: 5,982 m in the brochure, 5,892 m on the website. One has two digits swapped.

## Day plans
- *Website*: rewritten from the current site. Stages and heights kept.
- *Suggested*: Friendship Peak, from published itineraries.
- *Missing*: shows a "to come" panel in preview. On the live site it says "We set the days with your group".
When one is approved, set `"status": "confirmed"` and the label goes. On the live site an unconfirmed plan is introduced as a typical plan, not a promise. It is better to confirm than to rely on that.

## Other differences between brochure and website
| Fact | Brochure, shown | Website |
|---|---|---|
| Base camp height | 1,650 m | 1,750 m |
| Delhi by road | 480 km | 540 km |
| Rail head to base camp | 6-7 hours | 8-9 hours |
| Bhuntar airport | 30 km | 30 km, and 40 km on another page |

## Missing
- Guide qualifications, guide-to-guest ratio, evacuation plan, groups served (`safetyToCome` in `src/data/site.ts`).
- Press quotes and a quote from a school principal.
- Permission for the two guest quotes, taken from the current home page (`quotes`, `permission: false`).
- Terms: shortened from the current site, needs approval.
- Prices: the site shows none. The current site's tariff is from 2021-22.
- Vector logo.

## Photographs
All come from the 2023 brochure PDF. `cover-*` and `range-*` are one photograph, in colour and in grey, so it returns on several pages. A second large mountain photograph is the first thing to find. The eight trek photos are 250 to 450 px wide and look soft on any screen.

Sources, best first:
1. Up North's own originals, from phones, cameras and drives.
2. The current site: `npm run photos:fetch` copies 218 pictures, mostly 1,024 to 2,000 px wide. The addresses were read from the pages; the download could not be tried from where this package was made.
3. `reference/photos-uncropped`, the originals inside the 2023 PDF.
Ask people who are recognisable, and the parents or school for children, before using a picture.

## Open items on 26 December 2026
```
Day plans still missing (2)
  Jagatsukh Peak
  Parkoon Meadows

Day plans suggested by us, to be confirmed (1)
  Friendship Peak

Day plans taken from the current website, to be confirmed (17)
  Base of Deo Tibba
  Beas Kund
  Chanderkhani Pass
  Deo Tibba
  Dhana Kunnu Pass
  Futasor to Bijli Mahadev
  Hampta Pass to Chandertaal
  Hanuman Tibba
  Kanamo Peak
  Kullu Valley day rides
  Leh and Ladakh
  Manali to Chandertaal
  Manali to Leh and Khardung La
  Manirang
  Rani Sui Lake
  Trans Himalayan
  Yunam Peak

Brochure and current website differ (17)
  Base of Deo Tibba: days 6 days / 5 days
  Beas Kund: days 4 days / 3 days
  Chanderkhani Pass: days 4-5 days / 4 days; height 3660 m / 3600 m; season Apr-Nov / April to October
  Deo Tibba: days 11-13 days / 14 days; season Jun-Sep / June to October
  Dhana Kunnu Pass: days 5 days / 4 days
  Futasor to Bijli Mahadev: days 4 days / 3 days
  Hampta Pass to Chandertaal: days 6-7 days / 5 days; season Jun-Sep / June to October
  Hanuman Tibba: days 12-15 days / 13 days; height 5982 m / 5892 m; season Jun-Oct / May to October
  Kanamo Peak: days 8-10 days / 10 days; height 5960 m / 5964 m; grade Strenuous / Moderate (non technical)
  Kullu Valley day rides: days 2-4 days / 1-3 days; season Apr-Nov / January to December; grade Moderate / Easy to moderate
  Leh and Ladakh: days 9-14 days / 8, 10 or 10 days; height 5359 m / 5578 m
  Manali to Chandertaal: days 6-7 days / Not stated
  Manali to Leh and Khardung La: days 10-12 days / 13 days; height 5359 m / 5602 m; grade Difficult / Moderate to difficult
  Manirang: days 16-18 days / 17 days; grade Strenuous / Strenuous to difficult
  Rani Sui Lake: days 4-5 days / 4 days; height 3780 m / 3900 m; season Apr-Nov / May to October
  Trans Himalayan: days 10-12 days / 9 days; height 4551 m / 4590 m; season Jul-Sep / June to September
  Yunam Peak: days 8-9 days / 8 days; height 6111 m / 6110 m; grade Moderate / Moderate (non technical)

Quotes waiting for permission (2)
  Parveen Thakur, guest
  Pankaj Kumar, guest

Safety facts to come (4)
  Guide qualifications
  Guide-to-guest ratio
  Evacuation plan
  Groups served

3D routes that are drawings, not surveyed ground (1)
  chanderkhani.json

Photos that need a larger original (17)
  camp-path.jpg 330 x 440
  climbers-snow.jpg 1039 x 632
  cottage-tents.jpg 1057 x 476
  forest-walk.jpg 1010 x 673
  group-circle.jpg 541 x 722
  group-morning.jpg 1110 x 832
  meadow.jpg 954 x 429
  quad-hut.jpg 515 x 327
  rope-net.jpg 429 x 547
  team-high-camp.jpg 1022 x 472
  trek-beas-kund.jpg 251 x 334
  trek-chanderkhani.jpg 334 x 251
  trek-chandertaal.jpg 381 x 253
  trek-deo-tibba.jpg 334 x 251
  trek-futasor.jpg 337 x 253
  trek-parkoon.jpg 446 x 251
  trek-rani-sui.jpg 444 x 253
```

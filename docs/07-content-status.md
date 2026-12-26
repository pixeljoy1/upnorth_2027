# Content status

What is firm, what is not, and what is missing. Run `npm run check:content` for the current list.

## How facts were chosen
The current website is the source for days, heights, seasons, grades, day plans and travel. Joydeep decided this on 26 December 2026. The 2027 brochure PDF, which visitors download from the header, still shows the older figures, so bring it into line at its next edition.

Four places do not follow the website, because its own figures are inconsistent or known to be wrong:
- **Khardung La**: shown as 5,359 m, the surveyed figure. The website gives 5,550, 5,578 and 5,602 m on different lines.
- **Hanuman Tibba**: shown as 5,982 m. The website's 5,892 m has two digits swapped; its Beas Kund page says 5,990 m.
- **Base camp**: shown as 1,650 m, as in the brochure and on the website's trek pages. Its expedition pages say 1,750 m. The ground at the map position we use is about 1,575 m, so please confirm the exact position of the gate too.
- **Manali to Chandertaal**: the website states no length, so the brochure's 6-7 days stay.

## Day plans
- *Confirmed*: 17 plans, shortened from the current site. Stages and heights kept.
- *Suggested*: Friendship Peak, from published itineraries.
- *Missing*: shows a "to come" panel in preview. On the live site it says "We set the days with your group".
When one is approved, set `"status": "confirmed"` and the label goes. On the live site an unconfirmed plan is introduced as a typical plan, not a promise. It is better to confirm than to rely on that.

## Missing
- Meet the team: about six more people. Chandan's portrait (replaced on 26 December 2026) comes from a file only 272 px wide, so it is printed as a grainy black and white photograph, from the real pixels only: a larger original (1,700 px or more) is wanted and will be visibly sharper. Chandan's profile is edited from text supplied on 26 December 2026. It says over 28 years, since 1998; the rest of the site and the brochure say 27 years. UpNorth to choose one figure.
- Reaching us: the four steps of the last stretch are worded from the brochure map (page 27). UpNorth to check them.
- Guide qualifications, guide-to-guest ratio, evacuation plan, groups served (`safetyToCome` in `src/data/site.ts`).
- Press quotes.
- Our own film for the end of Home. The six clips there now are stock from Pexels (free for business use, no credit asked), some of them filmed in Nepal, and they play from Pexels' own address. Before launch replace them with UpNorth footage, stored with the site: level, 1920 px wide or more, six to ten seconds each, no sound needed. The list with sources is in `src/data/film.ts`. Joydeep (26 December 2026): no label on the film, UpNorth's own copyrighted footage is on its way.
- Terms: the full House Rules and Disclaimer & Policies were brought over at Joydeep's request on 26 December 2026. To decide: the refund text speaks of credit cards and "the hotel's cancellation policy", while booking is by bank transfer or cash and the house rules say "we do not run a hotel"; the privacy text says visits are recorded automatically and names a Marketing Department and "all companies of UpNorth", while the new site records nothing; nothing states an advance or cancellation terms for treks, rides, climbs and jeep journeys, only for a stay.
- Prices: the site shows none. The current site's tariff is from 2021-22.
- Vector logo.

## Photographs
All come from the 2023 brochure PDF. `cover-*` and `range-*` are one photograph, in colour and in grey, so it returns on several pages. A second large mountain photograph is the first thing to find. The eight trek photos are 250 to 450 px wide and look soft on any screen.

Sources, best first:
1. UpNorth's own originals, from phones, cameras and drives.
2. The current site: `npm run photos:fetch` copies 218 pictures, mostly 1,024 to 2,000 px wide. The addresses were read from the pages; the download could not be tried from where this package was made.
3. `reference/photos-uncropped`, the originals inside the 2023 PDF.
Ask people who are recognisable, and the parents or school for children, before using a picture.

## Open items on 26 December 2026
Raised while placing the climbs on real ground:
- Jagatsukh Peak: coordinates or a GPS track are needed, and its height (the page says 5,050 m; other sources say 4,892 and 5,350 m).
- Hanuman Tibba: the page says 5,982 m; most published figures are 5,928 to 5,932 m.
- Manali to Leh: the page puts Rohtang at 62 km, its own day distances add up to 48 km and the mapped road is 46 km. The mapped road to Leh is 458 km against 478 km. Rumtse is given as 3,940 m, the ground there is about 4,240 m.
- Spellings in real use that UpNorth may prefer: Chandertaal (state government: Chandertal; also Chandratal), Futasor (Phutasor), Hundar (Hunder), Bakerthatch (Bakarthach), Dhana Kunnu (Dhanna Kunnu), Shelaa Ghoru (Shea Goru), Bhalu ka Ghera (Balu ka Ghera), Parkoon (Parkuni), Tenta (Tainta), Taglang La (Tanglang La).
- Hanuman Tibba, Deo Tibba and Manirang: a GPS track from an UpNorth climb would replace the worked-out parts of the lines.

```
Day plans still missing (2)
  Jagatsukh Peak
  Parkoon Meadows

Day plans suggested by us, to be confirmed (1)
  Friendship Peak

Day plans taken from the current website, to be confirmed (0)

Brochure and current website differ (6)
  Hanuman Tibba: height 5982 m / 5892 m
  Kanamo Peak: grade Moderate / Moderate (non technical)
  Leh and Ladakh: days 8-10 days / 8, 10 or 10 days; height 5359 m / 5578 m
  Manali to Chandertaal: days 6-7 days / Not stated
  Manali to Leh and Khardung La: height 5359 m / 5602 m
  Yunam Peak: grade Moderate / Moderate (non technical)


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

## Treetops Cottage wording
Joydeep, 26 December 2026: present it as exclusive, fully serviced luxury apartments in Naggar with a family feel, listed on Airbnb. The homes (studio to three-bedroom penthouse) are from its own website; daily housekeeping, meals to order and valley views are from its Airbnb page for the Bangloo. Do not call it "highest grade", star rated or award winning unless UpNorth supplies the certificate. It stays one small panel on the base camp page and one line in the director's profile.

## Photos that need a better original
`two-guests-ridge` is out of use since 26 December 2026: only a 1,280 px cut-out exists and it breaks up on a wide screen. `road`, `cycling` and `climbers-snow` had the same cut-out edge; their skylines were redrawn at twice the size, so they are clean but still soft. Wanted at 2,400 px or wider: climbers, road, cycling, team at high camp, forest walk, base camp at dusk, camp lawn.

`base-camp-dusk` is an upright picture, 1,240 px wide in the brochure, the largest copy we have. On wide screens it fills half of the Base camp opener (`.hero-page.half`) instead of the full width, where it broke up. It was enlarged to 2,000 px from its own pixels; nothing was added. A landscape original of 2,400 px or more could go back to full width. The current website holds two large hut photographs, `2021/05/777.jpg` (4,000 px) and `huts1.jpg` (2,072 px).

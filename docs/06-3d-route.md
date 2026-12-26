# The 3D route

On the Chanderkhani page the visitor walks the route by scrolling. Pale contour rows on night, one orange line that grows, a white dot for the walker, camp names standing in the land, height counting up at the top right, one card for each day. First the whole valley, then close behind the walker, then back out for the way down. Dragging looks around; scrolling brings the view home.

It is in `src/scripts/route3d.ts`, loads only when near, and falls back to the flat drawing if the device has no WebGL or the visitor prefers less motion.

## What is real today
The four stages and their heights (from the current website; the pass height too). The shape of the land is **drawn**: it was made by formula for the brochure. The page says "Schematic drawing. Not for navigation." Keep that line for as long as `status` is `schematic`.

## Making it real
1. Get a GPS track as `.gpx`. Best source: an UpNorth guide records the walk. Tracks on public sites belong to whoever made them; use one only with permission.
2. Add a named waypoint for the start, each camp, and the highest point last. gpx.studio does this in a browser.
3. Run `npm run terrain -- chanderkhani.gpx chanderkhani "Chanderkhani Pass"`.
   It fetches ground heights from Terrain Tiles on AWS, which is open data and needs no key, and writes `public/terrain/chanderkhani.json`.
4. Compare the heights it prints with the brochure. Expect 10 to 40 m of difference. If a camp is far out, the waypoint is wrong.
5. In `Route3D.astro`, change the note to "Heights: Terrain Tiles on AWS" with a link to the sources listed at github.com/tilezen/joerd/blob/master/docs/attribution.md. Credit is required.
6. Redraw the flat fallback, `public/drawings/chanderkhani-route.svg`, or it will show the old land.

The script has been tested on made-up ground, not on a real track yet.

## Long roads and climbs
The lead journey of each type has a 3D route (Joydeep, 26 December 2026): Chanderkhani, Manali to Leh and Khardung La, Trans Himalayan, Manirang. Later the same day Joydeep asked for it on every climb, with height as the lead idea: contours every 500 m, one bright contour that rises with the climber, and a height scale with each camp at its height. The camera stays low and turns so that the summit is ahead, sinks below the climber near the top, and never dips into a hillside. Ground already climbed is a little lighter, and the land fades out at its edges.

| Journey | The line | How close |
|---|---|---|
| Manali to Leh and Khardung La | the mapped road, over Rohtang and not through the tunnel | 470 km to Leh on the map, 478 km on the page. Zing-Zing Bar and Whisky Nalla are camp spots, placed by distance and by the stream |
| Trans Himalayan | the mapped road by Sangla, Chitkul, Nako, Tabo, Mud, Key, Kibber, Komic, Kunzum La and Rohtang | day distances agree with the page to within about 15 percent, except the first (154 km against 175 km) |
| Manirang | **indicative**, drawn as dots | worked out from the shape of the ground between Mane, the lake, Manirang Pass and the summit, following published accounts. Camps are approximate. Manirang Pass is marked at its published 5,550 m (5,552 m on the ground data). Replace it when UpNorth has a track from its own climb |
| Friendship Peak | **indicative**, dots | trail mapped on OpenStreetMap all the way from Dhundi to the top. Camps at the page's heights |
| Yunam Peak | **indicative**, dots | trail mapped on OpenStreetMap from Bharatpur to the top. Camp 1 and summit camp are approximate |
| Kanamo Peak | **indicative**, dots | trail mapped on OpenStreetMap from Kibber to the western top, which matches the page's 5,964 m. The eastern top is a little higher on the ground data |
| Deo Tibba | **indicative**, dots | the valley walk and the upper trail to about 5,660 m are largely mapped; the rest, and the last part to the summit, is worked out from the ground |
| Hanuman Tibba | **indicative**, dots | mapped to Beas Kund; above it worked out from the ground by way of Tentu Pass and the south-east ridge, following a published account. The least certain of the six |
| Jagatsukh Peak | none | no reliable location: published heights differ and none comes with coordinates. Needs a track or coordinates from UpNorth |

`npm run route` also makes the picture for the climbing list (`public/drawings/<name>-peak.svg`, `src/data/peaks.json`): the real summit seen from the side of the approach, with the same line, broken where a nearer ridge hides it.

## Instruments on a real road

Joydeep, 26 December 2026: the ride should speak to serious cyclists, the jeep journey should look automotive. `RoadDash.astro` draws them, `dash.ts` keeps them in step, and every figure comes from `ride` in the route file:

- **Ride (Manali to Leh):** distance ridden and to go, metres climbed, gradient, the profile and the road itself coloured by gradient, and each pass as a categorised climb.
- **Jeep (Trans Himalayan):** trip and stage meters, a heading tape, slope, road number and surface, and a rally roadbook whose small drawings are the real shape of the road 3 km either side of each stop.
- **Distances** are measured along the mapped road, so they differ from the page's day distances. **Gradients** are averages over a kilometre, read from heights smoothed along the road, because the height data is coarser than a road. They are approximate.
- **Climb categories** follow length in metres times average gradient: 80,000 and up is HC, 64,000 is 1, 32,000 is 2, 16,000 is 3.
- **Surface and road number** are what OpenStreetMap records. Where it records nothing, the panel says so. Never add speed, power or heart rate: nobody measured them.

Ground heights are real on all of them. Roads come from OpenStreetMap by way of Overture Maps (open data, credit required: it is on the last card). The height that counts up follows the real ground, eased so that every named stop reads exactly what the journey's page says. Manirang's camps have no height on the page, so none is printed beside them, and the counter is rounded to 100 m.

To change one: edit `scripts/tracks/<name>.json` (the line, the stops, how it is seen) and run `npm run route -- <name>`. That writes the terrain file and the flat drawing.
The cards are the `story` in the journey's JSON: which days, and `path`, the stops the line passes on that card. Titles and texts come from the itinerary unless several days share a card. The build fails if a path names a stop that does not exist. A stop marked `pass` in the track file gets a rest, a closer view and its name above the height.

## The ground around base camp
Base camp has its own piece, `src/components/Place3D.astro` with `src/scripts/place3d.ts`. It answers "what stands around the camp?" and never "how do I get there?", which belongs to Reaching us. The camp stays in the middle and the view turns: valley, first easy day, Manali and Solang, the pass, the climbs. Orange sight lines run to each place, rings mark 5, 10 and 20 km, and pressing a name looks at it.
- `npm run place` reads `scripts/tracks/base-camp.json` (camp, places, river) and writes `public/terrain/base-camp.json`, `public/drawings/base-camp-ground.svg` and `src/data/skyline.json`.
- Distances are straight lines from camp. "Height above" uses the height on our own pages where there is one, otherwise the ground under the place less the ground at camp, to the nearest 10 m.
- The skyline is worked out from ground heights for every degree of the compass, true to scale, without trees or buildings. By this data the three summits and the pass stand behind nearer ridges, so never write that they can be seen from camp unless UpNorth says so.
- The shading turns as a drawing device. It is not the sun at any hour.

## Another trek
With a GPS track, use `npm run terrain` as above, add `"terrain": "<name>"` to the journey's JSON and add `public/drawings/<name>-route.svg`. That story assumes one place for each day going up and one day down, which suits Rani Sui, Beas Kund and Deo Tibba base. For treks that cross and finish elsewhere (Hampta, Dhana Kunnu, Bijli Mahadev) write a track file and a `story` instead.

## The data file
```
name, status            "schematic", "surveyed", "mapped" (real road) or "indicative"
cols, rows              grid size, 121 x 81
u [-1.25, 1.25], v [0, 1]   across, and along from start to beyond the pass
heights[row][col]       metres
route [[u, v, metres]]  start to highest point
places [{name, alt, v}] in order, one for each day's end
tall                    optional: drawn height for one metre
size, base, times       long routes only: scene size, lowest height, how many times taller than true
                        their route points carry a 4th number, the height shown; places use `at`, a point number
```

## Limits
Under 60 KB of data a route as sent (zipped). Aim for 50 frames a second on an ordinary Android phone, and test on one. No satellite photographs draped on the land, no game look, no fly-through that takes control away.

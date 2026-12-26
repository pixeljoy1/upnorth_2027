# The 3D route

On the Chanderkhani page the visitor walks the route by scrolling. Pale contour rows on night, one orange line that grows, a white dot for the walker, camp names standing in the land, height counting up at the top right, one card for each day. First the whole valley, then close behind the walker, then back out for the way down. Dragging looks around; scrolling brings the view home.

It is in `src/scripts/route3d.ts`, loads only when near, and falls back to the flat drawing if the device has no WebGL or the visitor prefers less motion.

## What is real today
The four stages and their heights (from the current website; the pass height is the brochure's). The shape of the land is **drawn**: it was made by formula for the brochure. The page says "Schematic drawing. Not for navigation." Keep that line for as long as `status` is `schematic`.

## Making it real
1. Get a GPS track as `.gpx`. Best source: an Up North guide records the walk. Tracks on public sites belong to whoever made them; use one only with permission.
2. Add a named waypoint for the start, each camp, and the highest point last. gpx.studio does this in a browser.
3. Run `npm run terrain -- chanderkhani.gpx chanderkhani "Chanderkhani Pass"`.
   It fetches ground heights from Terrain Tiles on AWS, which is open data and needs no key, and writes `public/terrain/chanderkhani.json`.
4. Compare the heights it prints with the brochure. Expect 10 to 40 m of difference. If a camp is far out, the waypoint is wrong.
5. In `Route3D.astro`, change the note to "Heights: Terrain Tiles on AWS" with a link to the sources listed at github.com/tilezen/joerd/blob/master/docs/attribution.md. Credit is required.
6. Redraw the flat fallback, `public/drawings/chanderkhani-route.svg`, or it will show the old land.

The script has been tested on made-up ground, not on a real track yet.

## Another trek
Add `"terrain": "<name>"` to the journey's JSON, make the terrain file, and add `public/drawings/<name>-route.svg` as the flat fallback. The day cards come from the itinerary.

The story now assumes one place for each day going up and one day down. That suits Chanderkhani, Rani Sui, Beas Kund and Deo Tibba base. Treks that cross and finish elsewhere (Hampta, Dhana Kunnu, Bijli Mahadev) need the `legs` in `route3d.ts` to read stages from the data file. Do that before the second route.

Order suggested: Chanderkhani, Hampta Pass, Beas Kund, Manali to Leh (as a road, with a wider map).

## The data file
```
name, status            "schematic" or "surveyed"
cols, rows              grid size, 121 x 81
u [-1.25, 1.25], v [0, 1]   across, and along from start to beyond the pass
heights[row][col]       metres
route [[u, v, metres]]  start to highest point
places [{name, alt, v}] in order, one for each day's end
tall                    optional: drawn height for one metre
```

## Limits
Under 60 KB of data a route. Aim for 50 frames a second on an ordinary Android phone, and test on one. No satellite photographs draped on the land, no game look, no fly-through that takes control away.

# Chicago office

Serve the repository over HTTP. The homepage imports Three.js r170 from
`js/three` and needs no build step. The 3D view requires WebGL 2. The title
and navigation remain available if the renderer cannot start.

- `js/office3d.js` constructs the room and city, including the train and water taxi. Geometry uses Y up. The camera looks down the negative Z axis. The resize handler adjusts framing and projects the interactive objects onto HTML buttons. Keep the buttons outside the animated scene container.
- `js/river.js` builds the bascule bridge, riverbanks and walkways.
- `js/skyline.js` builds four buildings in older Chicago styles among the plain blocks. Make walls with `wall()`, which keeps every window the same size and joins the shared atlas.
- `js/street.js` runs the traffic and the people. Cars follow their own pace and slow behind each other. `dress()` picks clothes for the season and rain, and each car or person who leaves the view is replaced by a different one.
- `js/liveries.js` paints the advertising wraps for the train. `dressTrain()` puts one on a random car each pass and shows them all before repeating. The hot dog (`js/chicagoDog.js`) runs the length of the train instead.
- `js/desktop.js` runs the desktop on the monitor: its wallpaper, icons and the moving previews. A new project needs a row in `index.html`, an entry in `icons` and one in `demos`.
- `js/notebook.js` paints the open notebook. The photo strip and sticky note are separate sheets that bend with the page (`layScraps()`). On the page beneath, each link in `#about` with the class `note` gets a sticky note laid over it (`layNotes()`). The two polaroids opposite take different photos from `img/polaroids` each time. Add one by numbering it next in line and raising `photoCount`.
- `js/wind.js` times the gusts. Trees, weather and people all read the same front as it crosses the city.
- `js/lights.js` gives every office window the hours it is lit. A shader compares them with the clock, so the window atlas is never uploaded again. `js/nightlife.js` runs the airplanes and the window washers.
- `js/pigeon.js` is the bird on the ledge and what startles it: a pointer coming close, or a tap nearby on a touch screen.
- `js/weather.js` paints the sky and particles behind the transparent WebGL canvas. The visitor's local clock drives the seasonal daylight calculation and the room lights. Winter brings snow, spring rain on four days in ten, summer clear skies with occasional rain, and autumn falling leaves.
- `js/holidays.js` holds what only turns up on certain days. `js/almanac.js` names the day by the visitor's own date, one at a time (a fixed date beats a rule, which beats a season) and works out Lunar New Year from the moon, and `decorate()` in `js/office3d.js` puts them out: a jack-o'-lantern (October 31) or a small tree (December 24 and 25) in place of the lamp, and a party hat with fireworks after dark (December 31 and January 1). On March 17 and the parade Saturday before it, `reflectSky()` dyes the river and `dress()` puts people in green. `treats` sets out one more thing on the desk, and food or drink stands in for the coffee mug: a champagne flute (New Year's), flags (July 4, with red, white and blue fireworks), chocolates (February 14, with a heart on the Hancock), pie (Thanksgiving) or a cake whose candles blow out (August 7). On the second Sunday of October marathon runners take the bridge from 7 until dusk. On April 1 the train crosses upside down, the cars drive in reverse and the pigeon wears a hat. So that nobody takes that for a bug, the desk has googly eyes (add a row to `spots`), the monitor has a note and a giant rubber duck comes down the river. On Friday the 13th `js/cat.js` puts a black cat on the sill instead of the pigeon. May 4 swaps the lamp for a sword of light and sends a ship past the moon, which jumps in and out of light speed (`buildShip()`). Lunar New Year hangs lanterns on the bridge for fifteen days, with red and gold fireworks on the first and last. Pride (the last Sunday of June) paints bands on the towers and wraps a train car. Hanukkah swaps the lamp for a menorah that gains a candle each evening at four (`almanac.hanukkahNight()`). Leap Day has a frog on the sill (`js/frog.js`). Pi Day has a pie, and Programmer's Day (the 256th of the year) a small duck, with digits or falling code behind the name on the monitor. The code falls in the towers' windows too (`js/backdrops.js`). A new stand-in for the lamp returns its own light, name and size.
- `js/panel.js` is the control panel. Type the Konami code at the desk (up, up, down, down, left, right, left, right, B, A) or swipe the eight directions on a touch screen. It loads on first use with `css/panel.css`, sets the time, season, sky and moon through `weather.ask()`, and brings on events through `cues`. Give a new event a cue and a button there.
- `js/clouds.js` draws each cloud on a small canvas of its own and slides it, so drifting repaints nothing. `js/weather.js` gives them their colors.
- `js/ice.js` puts ice on the river in January and February. The slabs sit above the train's reflection and part for the water taxi, whose course is `laneAt()`.
- `js/loop.js` handles sound and coffee notes. `js/office.js` handles motion preferences, dialogs, their addresses (`#projects`, `#about`, `#stats`) and CTA history.

## Seasons

Each season sets the tree and planter colors in `js/river.js`. Trees are placed by hand in `planting`. The same trees stand all year. Only their colors and the snow change. `park()` lays the lawn, paths, beds and benches, and the walkers there follow `wander()`. Spring adds petals to the ground and autumn adds leaves. In winter `dust()` whitens upward faces inside the existing outdoor shaders, so ground and tree snow adds no draws. The same shader adds the worn patches, flecks and paving joints that keep the ground from looking flat, and a fraction added to a material slot (`userData.tone`) shifts the color of single leaf clumps. Snow that has to stand proud of an edge (the train roof, bridge railing and window ledge) uses meshes that are hidden the rest of the year.

## Window

The `pane` shader draws the glare, the lamp reflected at night, rain on the glass and winter frost in one pass. The walls, drapes and pictures beside the window hide the ends of the city on wide screens, and `coveredSides` skips drawing the city behind them.

## Lamps and coffee

`streetLamps()` in `js/river.js` lights the lamps along the walks one at a time over about five minutes at dusk. Each has a number, kept in the `sway` attribute of its parts, and the shader reads how bright it is. The same shader draws the figure that passes the bridge house windows at night. `cool()` in `js/office3d.js` thins the steam over four minutes and lowers the coffee over ten, until the mug is tapped.

## At the window

Scrolling up, a click on bare glass or a pinch leans in (`leanTo()`). `aim()` enlarges the room, the city and the painted layers about the same point, which keeps them lined up, and lowers `table`, the group with the desk and all that stands on it. Anything new on the desk goes in `table`, and on the window side in `room`.

## Moving between views

Opening one object from another (`switchview`) puts the first away with the camera held still, then flies directly to the second. Only leaving for the desk passes through the home pose.

## Drawing

`merge()` in `js/office3d.js` bakes everything under a group into one mesh per material once the scene is built. Anything that moves, hides or changes color on its own needs its own group or material, or a place in the `keep` list. Wrap a material in `fixed()` only if its color never changes. The skyline shares one window atlas. The two landmark towers keep their own textures because their windows animate.

The bridge palette, desk texture arrays and tower shaders use a per-vertex material slot added by `merge()`. Preserve the order of overlapping opaque materials and the separate transparent contact shadows. The tower shader selects each floor section’s original maps to keep mip filtering unchanged. Check the shader chunks when upgrading Three.js.

At the home camera pose the city pass clips below the sill and writes depth inside the monitor bezel. If the window or monitor geometry changes, update those bounds in `resize()`. The mask is disabled during camera moves.

Each riverbank packs opaque triangles from the river outward. On resize, river.cull() shortens the index ranges using the horizontal field of view. This relies on the city camera staying centered horizontally and looking down negative Z.

Canvases render at up to twice the CSS resolution. `pace()` lowers that when frames run slow, and restores it if the lower resolution does not help. It skips 12 warmup intervals, then checks 30 at a time against an 18 ms threshold.

The render loop sleeps in hidden tabs, when paused, and after a reading view settles. Call requestDraw() when changing visible scene state, or dispatch deskchange from a classic script. The notebook and card skip the exterior when all four camera corners point at the desktop.

## Left open

The page may run for months. Special days, seasons and light follow the clock without a reload. Never hand a shader `elapsed` itself, which gets too large to hold fractions. Wrap it as `js/wind.js` does.

## Checks

`cues` in `js/office3d.js` brings on the rare events by name: `pigeon`, `gust`, `dog`, `washer`, `plane`, `darkCar`, `train`, `sparkle`, `fireworks`, `ship`, `lamps`, `operator`, `coffee` and `closing`. The control panel has a button for each.

Open each object and return with the Desk button, Escape and the browser's Back button, then load each address directly. The monitor, notebook and card sparkle now and then on every visit, except while hovered. The moon follows the real lunar phase, so check a few dates at night.

Check portrait and landscape after changing the camera. Click the monitor, book and pass, and try the keyboard navigation. Toggle the lamp and tap the mug. Click the Willis Tower and Hancock Center to illuminate their windows, and the river to call the taxi. The Willis Tower spells out a message from the bottom up, then pulses its beacons, for 14 seconds. The Hancock plays a different game of falling blocks each time (`js/tetris.js`), for about a minute. The taxi comes out from under the bridge, slows beneath it and speeds up once clear. Its path is worked out ahead in `trip`, and the foam stays where the boat left it. Repeated clicks during an effect are ignored. Pausing shows the effect in a static pose until motion resumes.

To check the four sky states in each season, emulate local time on the first of January (8, 12, 17 and 23 hours), April (6, 12, 19 and 23), July (5, 12, 20 and 23) and October (7, 12, 18 and 23). The control panel can do this too. Reload or call `weather.update()` after changing the time yourself. Check the accessible label on `#scene`.

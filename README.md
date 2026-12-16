# Ridgeline

A first-person ski bike game in the browser, with lobbies so you can ride and race with friends.

## Put it online (GitHub Pages, free)

1. Make a free account at github.com if you don't have one.
2. Click **New repository**. Name it `ridgeline` and set it to **Public**.
3. On the new repo page, click **uploading an existing file**. Drag in everything from this folder, including the `lib` folder, then click **Commit changes**.
4. Go to **Settings → Pages**. Under "Branch" pick `main` and `/ (root)`, then **Save**.
5. After a minute your game is live at `https://YOUR-USERNAME.github.io/ridgeline/`.

Send that link to your friends. Everyone needs to use the same link.

To update the game later, upload the changed files to the same repo. They replace the old ones.

## Play together

1. Everyone opens the game link and waits for the mountain to load.
2. One person clicks **Multiplayer → Host a game** and gets a 5-letter code.
3. Friends click **Multiplayer**, type the code and click **Join**. Up to 8 riders.
4. The host picks **Free ride** or **Race**, and the weather, then clicks **Start game**.
5. In a race everyone starts together, and the lobby standings show on the right.
6. Press **Esc → Multiplayer lobby** to chat, warp to a friend ("Go to"), or, if you're the host, start the next race.

### How it works and what to know

- The host's browser runs the lobby. If the host closes the game, the lobby ends.
- Browsers connect to each other directly. PeerJS's free service (0.peerjs.com) introduces them, so you don't need your own server.
- Some school or work networks block direct connections or that service. If friends can't join, try a home network or a phone hotspot.

## Run it on your own computer

Opening `index.html` by double-clicking may not load everything. Instead, from this folder run:

```
python3 -m http.server 8000
```

and open http://localhost:8000.

## Files

- `index.html`: the page and all the menus
- `core.js`, `weather.js`, `models.js`, `bike.js`, `world_fixed.js`, `world.js`, `map3d.js`, `garage.js`, `races.js`, `game.js`: the game
- `mp.js`: multiplayer lobbies
- `lib/three.min.js`, `lib/peerjs.min.js`: libraries, included so the game doesn't depend on other websites

## Bear Valley

Bear Valley is built from real data:

- **Runs and lifts** come from OpenStreetMap (© OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright), placed at true scale. Lifts are oriented uphill and runs downhill, since several OSM ways are drawn the other way round. The abandoned Cub chair is left out.
- **Terrain** is real elevation from AWS Terrain Tiles (USGS 3DEP in the US), sampled every 10 m and baked into `resorts/bearvalley.js`, so it loads with no extra downloads. The lodge sits at about 2,360 m and Mt. Reba's summit at about 2,590 m.
- **South Return** is the one lift that isn't in OpenStreetMap: the southern runs (Lunch Run, Patty's Way, Mayan Ruins and others) end in a valley with no mapped lift, so it carries you back to the summit. A few stranded run ends are extended along the terrain to the nearest lift.
- `tools/bake-dem.html` is the helper page used to sample the elevation. It isn't part of the game.

## VR (Meta Quest 3)
Open the game in the Quest Browser and press **Play in VR** on the title screen (or in the pause menu).
- Left stick: steer (forward to tuck, back to brake)
- Right trigger: speed / push · Left trigger: brake
- Right grip: jump (hold to load up) · Left grip: drift, and hold it with X / A for the second pair of tricks
- X / A: tricks · B: manual · right stick back: rewind
- Click the right stick at a lift to ride it (A skips to the top) · click the left stick to respawn
- Y: VR menu (resume, trail map with travel, switch vehicle, respawn, recenter, handlebar steering for the ski bike and scooter, comfort vignette, exit VR)
- Ski bike and scooter: lift both hands up quickly to pull a manual
- Skis: swing your arms back like a pole push to skate along on the flats
- Skis, snowboard and snowskate: turn your shoulders and lean your body to steer (Steering in the Y menu switches it off)

## Snowmass

Snowmass (Aspen Snowmass, Colorado) is built the same way as Bear Valley:

- **Runs and lifts** come from OpenStreetMap (© OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright), placed at true scale. Lifts point uphill and runs downhill. Pieces of the same run are joined into one, gladed areas (Frog Pond, Powerline, Sneaky's) become runs from top to bottom, and unnamed links are called Connector.
- **Terrain** is real elevation from AWS Terrain Tiles (USGS 3DEP), sampled every 10 m over about 5.9 × 6.2 km and baked into `resorts/snowmass.js`. Base Village sits at about 2,580 m and the top of the Cirque at about 3,820 m. Trees stop at about 3,550 m.
- **Creek Return** is the one lift that isn't in OpenStreetMap: Slot (Lower) ends down by Snowmass Creek, below every mapped lift, so it carries you back up to Sam's Knob. A few run ends are joined onto the nearest run.
- **Snowmass Park** has three kickers, up to an XXL. Mountain restaurants (High Alpine, Elk Camp, Ullrhof and others) are placed where OSM has them.

## Mammoth Mountain and Heavenly
Both are real resorts built the same way as Bear Valley and Snowmass: runs and lifts from OpenStreetMap (© OpenStreetMap contributors, ODbL), terrain from AWS Terrain Tiles (USGS 3DEP) sampled every 10 m. Where a mapped run stops short of a lift, a short connector carries it on, so every run links back to a lift. They replace Maple Knolls and Sundown Mesa.

## Lifetime stats
Title screen (Stats) or pause menu (Lifetime stats): top speed, distance, vertical, runs, lift rides, jumps, air, tricks, crashes and time, overall, per resort and per vehicle. Stored in your browser.

## Resort designer
Open it from the title screen (✏️ Resort designer) or go to designer.html.
- **New mountain**: pick a style (alpine peak, twin peaks, long ridge, rolling hills), map size, vertical drop and erosion. Starter lifts, a village and runs can be added for you.
- **Shape it**: raise, lower, smooth and flatten brushes.
- **Build**: draw lifts (bottom, then top), place villages, the tuning shop and place names. The Run tool finds a good line between two points you click.
- **Run generator** (rungen.js): lays out runs from every lift top down to the lift bases, so the whole network links up. Choose runs per lift and the mix.
- **Stats** show vertical, lifts, runs by colour and the longest run, plus warnings for anything that doesn't link back to a lift.
- **Ride it** loads your resort in the game. Designs are saved in your browser (My designs) and can be exported and imported as files. Designer resorts can't be hosted in multiplayer yet.

## Park jibs and session points
Every terrain park now has a jib lane beside the jumps: boxes, flat rails, down rails and kinked rails, each with a small on-ramp. Ride up the ramp or jump onto one to slide it, steer to keep your balance, and press jump to pop off. Resorts without a park get one on a mellow run near the main village.
Press K to drop a session point; R (and crashing) then brings you back to it so you can lap a feature. Shift+K clears it. In VR it's in the Y menu.

## Apple Vision Pro (and hand tracking)
Open the game in Safari on Vision Pro and press Play in VR. With no controllers it uses your hands: pinch right to go, pinch left to brake, pinch both to jump (or to ride a lift when you've stopped by one). Hold your hands like handlebars to steer the ski bike and scooter; on skis, snowboard and snowskate turn your shoulders and lean. Look at ☰ Menu and pinch (or raise both hands above your head) for the menu, and look and pinch to pick menu items and map spots. PS VR2 controllers work like Quest controllers.

# Motorcade

The current sniper study is a six-second silent home movie, rendered from the Pop Tide cast. The camera follows Mochi's convertible past a sign. Pip appears behind the fence, fires once and ducks away. The driver looks back and accelerates as the camera falls behind. There is no second shooter or title card.

## Render and review

Use the [drowning study setup](../drowning/README.md) for dependencies. From the project root run

```powershell
node studies/knoll/render.cjs --reel --sheet
node studies/knoll/render.cjs --reel
```

Watch `output/knoll/reel/motorcade.mp4` at normal speed. Check that you can spot Pip and read Mochi's reaction without a cutaway. The one-frame muzzle flash is at frame 60 of 108. The 4:3 preview runs at 18 fps. The frame sheet is `output/knoll/reel/poses.jpg`.

The scene in `reel.mjs` uses one moving field of view from a fixed observation point. The grain, shutter smear and colour treatment in `film.mjs` use a repeatable seed per frame.

## Archived first pass

A six-second standalone Pop Tide sniper sketch. The preview casts Pip in the Agent outfit and Mochi in the convertible. The last shot reveals a duck working as a press photographer. The timing is intended to make the flash and the word “shooter” land together.

### Review

Watch once at normal speed. Does the recoil clearly launch Pip? Is the camera recognisable before the caption appears? The rifle and camera both flash briefly.

### Local render

Use the [drowning study setup](../drowning/README.md) for Three.js, esbuild, Chrome, playwright-core and FFmpeg on Windows. From the project root, run the following commands.

```powershell
node studies/knoll/render.cjs --sheet
node studies/knoll/render.cjs
node studies/knoll/effects.cjs
```

The outputs are `output/knoll/poses.jpg` and `output/knoll/second-shooter.mp4`. The renderer samples the 3D scene at 30 fps. It uses the local Pop font, the shared character rig, procedural scenery and original effects. The preview includes no music.

## Integration still open

This study is outside the site build. Its two character slots take seat, swatch and wardrobe data. Production needs a reduced-motion pose and the real elimination credit. A direct sniper hit and a shotgun knockout both currently use the cause `shot`. Capture the weapon and attacker at the lethal hit before routing either to a specific sketch.

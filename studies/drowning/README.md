# The Empty Hat

The six-second flex gag is live in the local game for a single water elimination. A duel or final knockout adds a four-second winner reveal. Multiple casualties share the existing group clip. The simulation controls time, skipping and recovery.

The original studies are two standalone five-second shots for a single water elimination. Both feature Mochi in the default blue beanie. They share the first three seconds. Finders Keepers shows one duck dive and return with the hat. The Empty Hat leaves both ducks on the surface.

Watch each once at normal speed before comparing frames. Can you see that the floats start on the arms? Does the pause before the splash feel intentional? Does the last image get a laugh before the next turn starts?

## Rebuild locally

From the project root on Windows x64, use Node, Chrome and the workspace's playwright-core. Keep the study dependencies under the ignored output directory.

```powershell
npm.cmd install --prefix output/drowning --no-save --ignore-scripts --no-audit --no-fund three@0.186.1 @ffmpeg-installer/win32-x64@4.1.0
node studies/drowning/render.cjs --flex --sheet
node studies/drowning/render.cjs --flex
node studies/drowning/effects.cjs --flex
```

The renderer uses an isolated Chrome page and local modules. It writes the pose sheet, frames and silent versions under `output/drowning`. The last command adds stereo sound effects and writes `the-empty-hat-flex.mp4`. Omit `--flex` throughout to rebuild the earlier `finders-keepers.mp4` and `the-empty-hat.mp4`. No music is included. The game build excludes the preview movies.

## Game assets

The game reads the checked-in classic script, stereo cue and still from `assets/`. To update the script after editing the 3D sources, install the dependencies above and run the following from the project root.

```powershell
npm.cmd install --prefix output/duck-build --no-save --ignore-scripts --no-audit --no-fund esbuild@0.25.9
node studies/drowning/bundle.cjs
```

The generated script includes the Three.js license and runs from a local file or a served build. To refresh the sound and fallback still, render the flex preview frames first, then run `node studies/drowning/effects.cjs --game`. The still uses a splash frame without any particular player's hat. The site's build script copies these assets from the references in the game's HTML.

Run `node scripts/build-site.cjs --rooms` into a fresh site directory before the local `multiplayer/looks-browser.cjs` check. This verifies that the actual room service can seek the cue on reconnect.

## Design notes

The beanie, antennae and face come from the Night Shift player art. The palms, neon water and striped sun carry over the original bowling clip's skyline. The [Animation Mentor staging and timing overview](https://www.animationmentor.com/blog/tutorial-12-principles-of-animation/) informed the silhouette test. At 400 × 225, the duck heads initially merged with the hands. Extending the arms before the first pop makes each cuff visible.

The timecode drives expressions, water, splashes and camera movement. The two endings swap the hat while hidden under the surface. The flex version shows the valve in close-up and leaves both deflated ducks in the final shot. The live version reuses the rig and dresses it from the eliminated player's snapshot. Team colour takes precedence. Bare heads leave an air bubble. A fixed pose replaces motion for reduced-motion viewers. If WebGL2 is unavailable, the still and the player's portrait remain visible for the same duration.

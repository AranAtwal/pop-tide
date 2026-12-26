# Drowning study

The owner prefers the empty hat ending. The new six-second preview tests a reason for the leak. Mochi shows off, flexes too hard and pops the stoppers. The second float holds just long enough for a relieved smile. This story beat remains a proposal. Watch it once muted to check whether the cause reads.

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

The renderer uses an isolated Chrome page and local modules. It writes the pose sheet, frames and silent versions under `output/drowning`. The last command adds stereo sound effects and writes `the-empty-hat-flex.mp4`. Omit `--flex` throughout to rebuild the earlier `finders-keepers.mp4` and `the-empty-hat.mp4`. No music is included. The game build excludes these studies.

## Design notes

The beanie, antennae and face come from the Night Shift player art. The palms, neon water and striped sun carry over the original bowling clip's skyline. The [Animation Mentor staging and timing overview](https://www.animationmentor.com/blog/tutorial-12-principles-of-animation/) informed the silhouette test. At 400 × 225, the duck heads initially merged with the hands. Extending the arms before the first pop makes each cuff visible.

The timecode drives expressions, water, splashes and camera movement. The two endings swap the hat while hidden under the surface. The flex version shows the valve in close-up and leaves both deflated ducks in the final shot. Integrating the shot would require player looks, an equivalent gag for bare heads, the elimination roster, shared playback, reduced motion and a performance check. The studio renderer is only for judging the joke.

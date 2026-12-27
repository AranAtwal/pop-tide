# Split Second

A six-second rooftop parody for a single shotgun elimination on either shell. The camera sweeps roughly 257 degrees around the target, rising over the incoming volley and dropping back to face height. The target tries to lean out of the way. Four impacts from 2.60 to 3.62 seconds knock them clean out of their shoes. Their hat, if equipped, drops back onto the shoes.

The green palette draws on [Bill Pope's discussion of filters and colour timing](https://theasc.com/article/flashback-the-matrix-cinematography/). The camera moves independently of the slowed cast and projectiles, with the rooftop, towers and skyline at different depths for parallax. See [fxguide's account of the background work for bullet time](https://www.fxguide.com/fxfeatured/why-the-campanile-movie-25-years-on-is-still-so-important/).

The simulation stamps the ordinal on the projectile at launch. The lethal hit retains that ordinal even if the player passes, misses the follow-up or hits themselves in the blast. Only a single casualty with a distinct attacker plays this scene. Self-eliminations and group scenes keep the existing generic clips. Falling and drowning still follow the actual cause of death. A final kill adds the four-second result with a single shared skip vote.

The effects and poses share the clock in `beats.cjs`. The grade in `grade.mjs` applies to cloned rooftop materials only. Grain, pressure rings, particles and recoil are functions of match time so a late join or seek can render any frame directly. Player credits keep their normal colours.

## Local rebuild

Use the [shared renderer setup](../drowning/README.md) from the project root.

```powershell
node studies/drowning/bundle.cjs
node studies/shotgun/effects.cjs
node studies/shotgun/render.cjs --sheet
node studies/shotgun/render.cjs
```

The first two commands update the checked-in browser bundle and one original stereo cue. The game samples the scene from the match clock and reuses its single WebGL context. The last two commands produce `output/shotgun/orbit/shell-1.jpg` and `output/shotgun/orbit/shell-1.mp4` from that bundle with an example cast, without the game's credits or controls.

## Verification

```powershell
node --test multiplayer/cast.test.cjs
node multiplayer/shotgun-browser.cjs
```

The Chrome check stages low-health opponents on level terrain, selects the shotgun with 5 and clicks to fire. It verifies the follow-up, the shared clip and audio for either lethal shot, pause, skip and team result. It also runs with reduced motion and with WebGL2 disabled. It samples actual pixels on both sides of a seek and checks that the grade leaves the drowning scene unchanged. In the captures under `output/shotgun`, check that the pellet contacts, recoil and eyes remain readable above the player credits.

To check both paths in a match, find a nearly defeated opponent on open ground. Aim directly at them with the first shell, or shoot the first shell straight up and hit with the second. A non-final first-shell kill still allows the second shot before playback.

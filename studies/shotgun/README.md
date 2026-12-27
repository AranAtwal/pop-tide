# Split Second

A six-second rooftop sketch with the two players from a shotgun elimination. Both versions sweep around the target as a cluster of pellets hits during a backwards lean. In the first version, the four impacts begin at 2.60 seconds and carry through the dodge. The second version gives the target a brief celebration before the shooter lowers the barrel and catches their next dodge at 3.83 seconds. Both leave the victim's shoes behind, with their hat if equipped.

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

The first two commands update the checked-in browser bundle and two original stereo cues. The game samples the scene from the match clock and reuses its single WebGL context. The last two commands produce frame sheets and `output/shotgun/green/shell-1.mp4` and `shell-2.mp4` from that bundle with an example cast, without the game's credits or controls.

## Verification

```powershell
node --test multiplayer/cast.test.cjs
node multiplayer/shotgun-browser.cjs
```

The Chrome check stages low-health opponents on level terrain, selects the shotgun with 5 and clicks to fire and verifies the follow-up, both sound cues, pause, skip and team result. It also runs with reduced motion and with WebGL2 disabled. It samples actual pixels on both sides of a seek and checks that the grade leaves the drowning scene unchanged. In the captures under `output/shotgun`, check that the pellet contacts, recoil and eyes remain readable above the player credits.

To compare the two in a match, take a nearly defeated opponent on open ground. Aim directly at them with the first shell, or shoot the first shell straight up and hit with the second. A non-final first-shell kill still allows the second shot before playback.

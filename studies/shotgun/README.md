# Split Second

A six-second rooftop sketch with the two players from a shotgun elimination. The camera sweeps around the target in slow motion. The opening-shell ending has a stray low pellet. The follow-up ending gives the target a moment to celebrate before the shooter lowers the barrel. Both leave the victim's shoes behind, with their hat if equipped.

The simulation stamps the ordinal on the projectile at launch. The lethal hit retains that ordinal even if the player passes, misses the follow-up or hits themselves in the blast. Only a single casualty with a distinct attacker plays this scene. Self-eliminations and group scenes keep the existing generic clips. Falling and drowning still follow the actual cause of death. A final kill adds the four-second result with a single shared skip vote.

## Local rebuild

Use the [shared renderer setup](../drowning/README.md) from the project root.

```powershell
node studies/drowning/bundle.cjs
node studies/shotgun/effects.cjs
node studies/shotgun/render.cjs --sheet
node studies/shotgun/render.cjs
```

The first two commands update the checked-in browser bundle and two original stereo cues. The game samples the scene from the match clock and reuses its single WebGL context. The last two commands produce frame sheets and `output/shotgun/shell-1.mp4` and `shell-2.mp4` from that bundle with an example cast, without the game's credits or controls.

## Verification

```powershell
node --test multiplayer/cast.test.cjs
node multiplayer/shotgun-browser.cjs
```

The Chrome check stages low-health opponents on level terrain, selects the shotgun with 5 and clicks to fire and verifies the follow-up, both sound cues, pause, skip and team result. It also runs with reduced motion and with WebGL2 disabled. Check the captures under `output/shotgun` for clear separation of the upper spread and the character's hat, a visible low pellet only in the first version, and unobstructed credits.

To compare the two in a match, take a nearly defeated opponent on open ground. Aim directly at them with the first shell, or shoot the first shell straight up and hit with the second. A non-final first-shell kill still allows the second shot before playback.

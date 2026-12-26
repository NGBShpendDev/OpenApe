# Koda 7623 and Mudwater

Run Blender from the repository root. The build reads the supplied `~/Downloads/7623.glb` and the original pack and box photographs under `art/koda`. It writes only the two game models, a journal portrait and temporary inspection frames. Run the audit separately to compare the two rigs.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/koda/koda_audit.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/koda/build.py
```

The imported model has six weighted meshes, 87 joints and no clips. The exporter preserves its rest pose before the shoulder and elbow inspection pose. Runtime joint rotations in `koda.js` use model space, with positive Z facing forward. The two original pack photos are `pack.jpg` and `foil.jpg`. Both booster box details are `corner.jpg` and `chest.jpg`. The journal loads the full photographs on demand. The world prop uses embedded 512 px maps.

## Checks

```sh
node --test test/stride.test.js test/parkour.test.js test/motion.test.js test/follow.test.js test/strike-motion.test.js
KODA_QA=1 node --test --test-force-exit test/koda.mjs
```

The browser check needs the local game server on port 4173, Chrome and Puppeteer Core. Override with `PORT`, `CHROME_PATH` and `PUPPETEER_CORE`. Set `QA_SHOTS` to an existing directory for stills. The script uses a temporary browser context, simulated time and seeded guardian, crown and ember flags for the later chapters.

In Lantern Mire look left of the road past Sage. Open the first pack with E at the box to invite Koda along. In the journal choose Koda to review a memory, follow the next goal, or send Koda to camp. The progress field `save.koda.read` counts opened chapters. The last choice is stored in `save.koda.home` independently of the companion's travel setting.

## Companion and movement pass

The pose audit samples the actual player motion against the hero GLB at 60 Hz. It reconstructs the joint transforms in Blender for a quickstep, a wading stride and a Windstep. The Koda frames use the same model-axis pose function as the game. Only the transparent casting portrait is copied into the game. Both character models stay in their existing bind poses.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/koda/poses.py
node --test test/koda-bond.test.js test/stride.test.js test/parkour.test.js test/motion.test.js test/follow.test.js test/strike-motion.test.js
```

On foot, hold C to walk carefully while aiming. In the air, hold C during descent to fall faster. Press Shift + F for a short directional quickstep costing 14 stamina. F keeps the full roll. Steer with movement keys during a slide and press Space early to leap. Use a movement direction when triggering Windstep to change course midair.

Once the first pack is opened, use J → Koda → Companion to choose Assist, Protect or Peaceful. Combat assistance pauses on a mount, in the upper keep and during trials. The level cap is 10. Victories and completed trades earn XP. Five memories award 45 XP each, once per save. Track a visit from the regional row of the companion page. Press 7 near Ivo, Rook, Siv, Pip or Sir Fen and stay nearby until Koda finishes searching. Press 7 while standing safely away from a discovery to greet Koda. At level 4 the same key calls Bellstorm against engaged enemies.

The browser test uses private profiles. It takes the actual discovery rewards before testing level 4 Bellstorm against a Mire Widow. Support checks call the guard directly and set the player's health low. The new save fields are `koda.xp`, `koda.mode` and `koda.places`. Combat cooldowns persist during travel and are transient between sessions.

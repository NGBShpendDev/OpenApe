# Terrain contact

Blender measures the underside of each paw on the four existing rigs, including the legacy Marsh dragon. In the bind pose, the lowest 45 mm of the paw-weighted skin defines a pad. The center offset is relative to the ankle pivot in the rig's original axes. Dark's right forefoot reaches particularly far forward. Recompute these offsets after changing a foot sculpt, rest pose or weights.

From the project root run

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/footing/soles.py -- dragon-soles.js
node --test test/footing.test.js
```

The game computes each stride in dragon-motion.js. After the animated pose is applied, dragon-footing.js fits the body to four terrain samples, follows the local slope at each heel and toe, and solves the leg chains. The render pose drives the saddle, mouth and ground shadows. Movement and collisions still use the original player coordinates. Foot reach is limited at abrupt drops. The solver samples terrain heights and does not raycast against scenery meshes.

With the game server running, set PORT, PUPPETEER_CORE and optionally QA_SHOTS, then run `node test/footing.mjs`. This uses disposable Free Flight pages and checks the actual skinned vertices against a hillside during walks, sprints, takeoff and landing. Reported gaps are divided by the current dragon scale. The metrics are the number of planted samples, 90th percentile and maximum absolute ground gap, and maximum distance from the requested pad position. Dark runs with reduced graphics.

- [Ice on a slope](../../previews/footing/ice-slope.jpg)
- [Fire stepping over the ridge](../../previews/footing/fire-step.jpg)
- [Dark from behind](../../previews/footing/dark-rear.jpg)
- [Dark landing](../../previews/footing/dark-land.jpg)

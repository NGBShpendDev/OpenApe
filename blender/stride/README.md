# Dragon stride

The starter build runs muscles.py around the existing wing binding pass. It changes skin weights only. The GLBs keep the same rest transforms, 35 joints, skin order, mesh primitives and sockets. The game applies the pelvis rotation relative to the imported root and measures shoulder and hip displacement from the bind pose on every sample. Cinder uses the same runtime motion with its original Barrel joint.

## Rebuild and inspect

Run from the game root with Blender 5.3.1. Choose an empty output directory. The export below leaves the game files and portraits alone.

```sh
work=$(mktemp -d)
node blender/flight/aerial/probe.mjs > "$work/stride.json"
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/flight/aerial/check.py -- --export --detail "$work/stride.json" "$work/models"
```

Compare the three GLBs under models with art/dragon/starters before replacing them. Omit --export for the deformation checks alone. Use --stills for additional Blender views. The check samples 198 poses per starter and reports the lowest paw vertex, wing stretch and leg-region strain. The regions are spatial masks, so they also include nearby edges of the belly and tail. Each ratio compares a deformed edge with its rest length. The first number is the 99th percentile of per-edge maxima and the second is the single largest ratio.

| Starter | Hind region before | Hind region after | Peak wing before | Peak wing after |
| --- | --- | --- | --- | --- |
| Fire | 1.830 / 3.987 | 1.484 / 2.545 | 1.199 | 1.199 |
| Ice | 2.208 / 4.698 | 1.775 / 2.583 | 1.270 | 1.270 |
| Dark | 2.119 / 4.990 | 1.606 / 2.198 | 1.388 | 1.377 |

The region checks catch local stretching but cannot guarantee ground contact over rough terrain. The [terrain contact pass](../footing/README.md) now adapts this base animation to the ground in the game. Inspect the inner knees and shoulder on sharp turns, dives and touchdown.

Run test/aerial.mjs, test/saddle.mjs and test/companion.mjs directly with Node against the local game server. Set PORT, PUPPETEER_CORE and QA_SHOTS as needed. The aerial test records both sides of a weight transfer from behind the rider and a lateral view. See [Fire](../../previews/stride/fire-rear.jpg), [Ice](../../previews/stride/ice-walk.jpg) and [Dark](../../previews/stride/dark-push.jpg).

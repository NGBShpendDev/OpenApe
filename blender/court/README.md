# The bells of Mudtopia

Build from the project root with Blender 5.3 and Node. Put the two original GLBs in ~/Downloads or set COURT_INPUT to their directory. The princess uses 432.glb and the warrior uses 553253e6e6763141495ea65c7c11e55b.glb. The build writes intermediates under /tmp/mudtopia-court or COURT_TEMP. The Node packing step needs sharp, available through Node’s module path or NODE_PATH.

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/court/build.py
node blender/court/pack.cjs
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/court/heart.py
"$BLENDER" -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/court/preview.py
node --test test/court.test.js test/kit.test.js
```

The first script adds a weighted mesh to each original armature, keys the NLA clips and fits the pelvis to the evaluated shoe soles. The packer restores the source PBR channels, resizes maps and drops redundant animation channels. The preview renders Sage’s reach and Razz’s open palms. The separate heart script produces the removable brass core in art/ferry-heart.glb. In the game, the left arm of the equipped player adjusts to meet Sage’s animated hand. The heart travels from Razz’s chest to the player and then to Sage. Emission, particle motion and the eclipse halo run in Three.js.

With the game running via `node serve.js`, use `node blender/court/portraits.mjs` to refresh the three portraits and `node test/court.mjs` to test both graphics settings. These commands use puppeteer-core. Set PUPPETEER_CORE to its JS entry point if installed elsewhere. PORT defaults to 4173. To save gameplay frames, set QA_SHOTS to an existing directory.

The browser test uses temporary profiles. It accelerates travel, combat and village progress in an intercepted copy of main.js. It checks the in-game interactions, phase changes, Sage’s recovery effect, the ferry signal, rescue, coronation, journal replay, final approach, counter, heart transfer, and both choices at the altar.

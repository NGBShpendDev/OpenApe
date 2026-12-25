# Frontier regalia

Run from the project root. These are offline art tools. The browser uses the vendored decoder and has no new package dependency.

## Author and inspect

The builder runs in a fresh Blender process. It writes the kit in metres to `art/world/regalia.glb` and a Cycles proof to `previews/regalia-blender.png`. The stand pivots are at the ground, the crests at the centre of the stone, and weapon pivots on the shaft. Linear RGB values are weights for metal, enamel and luminous glass. UVs are planar projections at constant physical scale. The runtime adds the existing relief texture and response to attacks and boss progress.

```sh
npm install --prefix blender/regalia
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" --background --factory-startup --disable-autoexec --python-exit-code 1 -P blender/regalia/build.py
node blender/regalia/pack.cjs
work=$(mktemp -d)
node blender/regalia/unpack.cjs "$work"
node blender/flight/poses.mjs starters > "$work/poses.json"
"$BLENDER" --background --factory-startup --disable-autoexec --python-exit-code 1 -P blender/regalia/audit.py -- "$work"
"$BLENDER" --background --factory-startup --disable-autoexec --python-exit-code 1 -P blender/regalia/review.py -- "$work"
```

The review reads exported rig copies, the offsets in `art/world/regalia.js` and game animation samples. It leaves the sources, live scene and save files alone. Inspect the three bank renders for horn, jaw and eye clearance. Enemy mounts use unit-height bind coordinates in `monsters.js`. The staff focus and hand sockets stay under the original motion controls.

## Delivery

Run the packer again after changing a listed source. It retains the original GLBs and writes browser copies only for savings over 4%. Building surfaces use a 1/4096 metre position grid. Skins keep their vertex order and names. Distant abbey modules reuse the near vertex buffers with a separate compressed index list. The packed Abbey and `abbey-lod.js` must be regenerated together.

```sh
node --test test/regalia.test.js test/kit.test.js test/settlements.test.js test/kingfisher.test.js test/moonwood.test.js
npm start
```

With Chrome and puppeteer-core available, run the browser checks from another shell. Set PORT for a different local server, and PUPPETEER_CORE to its absolute JS entry point if installed separately.

```sh
mkdir -p /tmp/mudtopia-regalia
QA_SHOTS=/tmp/mudtopia-regalia node test/regalia.mjs
node test/flight.mjs
node test/bosses.mjs
node test/villages.mjs
```

Travel checks use fresh browser contexts with an isolated save. The cold line records click-to-title-dismissal milliseconds, resource count and encoded KiB. Each location reports mean calls and triangles over 13 renders, median simulation and render submission milliseconds, peak calls and triangles, then the leading mesh costs in thousands on the last render. These CPU timings exclude GPU completion and do not measure display FPS. Keep the browser workload isolated for timing comparisons.

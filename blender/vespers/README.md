# The ferry bell and the Hollow Sun

The first environment pass runs from Lantern Mire through the Crown Clubhouse to Eclipse Reach. These are [in-game paving](../../previews/vespers-mire.jpg), [the causeway](../../previews/vespers-gate.jpg), [the rescued bell](../../previews/vespers-throne.jpg) and [the eclipse](../../previews/vespers-eclipse.jpg). The [studio render](../../previews/vespers-blender.png) shows the parts before placement on the abbey.

## Rebuild

Run from the project root. The background process creates a separate scene, exports the selected kit into art/world/vespers.glb and renders the still. Blender 5.3 uses Cycles, up to 256 adaptive samples, OpenImageDenoise and AgX at 2560 × 1440. Set VESPER_SCALE=40 for a quick framing check.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 -P blender/vespers/build.py
```

Obtain the four original 4K JPEGs from [Poly Haven, Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) under [CC0](https://polyhaven.com/license). Keep the standard names ending in diff_4k.jpg, arm_4k.jpg, nor_gl_4k.jpg and disp_4k.jpg. With sharp on the Node module path, run the following command.

```sh
node blender/vespers/paving.cjs /path/to/4k-maps
```

The WebP pair combines ambient occlusion with albedo, and tangent slopes with a height and roughness mask. Only the albedo uses sRGB. Normal and ultra load the 1536 tiles. Low uses 768 tiles. Surface relief runs in the terrain shader and leaves the triangulated field used for movement unchanged.

## Integration

- The mesh pivots are in metres. The bell swings around its pin and the dial turns around the same point. The gold and turquoise light states use the existing rescue bit. The belfry borrows the ferry signal from the dialogue sound effects when the player is close. Ground movement remains clear of its overhead collision volumes.
- The saffron plant follows the springing of each arch and responds to wind. Each clump uses the same geometry, with per-instance tint and regional culling. Reduced motion stops the foliage, dial and bell animation.
- The corona is a translucent surface on the existing northern clock. Spires occlude it. The shared dawn ending clears the effect. The alternate ending retains it.
- Close-up framing reuses the character light. The depth-aware background pass uses the existing compositor on supported hardware. Low mode skips this pass. Both modes preserve the original voice cues, facial geometry and clips.
- Runtime additions for the GLB and the two downloaded tiles total about 1.88 MiB in normal and ultra, or 0.99 MiB in low. Meshopt decompression and texture residency need additional memory.

## Checks

Start node serve.js. Set PORT if using another local server, PUPPETEER_CORE if needed and QA_SHOTS to an existing directory for stills. Use an isolated browser for every run.

```sh
node --test --test-concurrency=2 test/*.test.js
node test/vespers.mjs
QA_ULTRA=1 node test/vespers.mjs
node test/weather.mjs
node test/court.mjs
node test/flight.mjs
```

The route check uses temporary profiles and changes only the intercepted game module. It steps through daylight, rain, Razz behind the player, the rescued bell, the eclipse and the shared dawn. Draws and triangles count all passes, including shadows and water. The third number is median CPU submission time over nine draws. The separate animation-frame interval is a short opening sample, not a sustained GPU benchmark.

| View at 1280 × 800 | Original draws | Updated draws | Original triangles | Updated triangles |
| --- | ---: | ---: | ---: | ---: |
| Causeway | 283 | 288 | 1,649,023 | 1,749,215 |
| Causeway low | 263 | 268 | 1,455,524 | 1,496,900 |
| Eclipse | 252 | 253 | 957,412 | 957,414 |
| Eclipse low | 224 | 225 | 771,178 | 771,180 |

The first foliage layout reached 1,913,223 triangles on the causeway. Thinning the planting and folding each leaf around a single edge reduced that count by 164,008. Camera movement, animated effects and companions can vary measurements between runs.

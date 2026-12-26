# Mudtopia performance pass

The target for 60 FPS is 16.67 ms per frame. Two runs of the updated build met that budget for 97.8% of measured village frames, 98.3% of battle frames and 94.2% of flight frames. This is an uncapped rendering test. Headless Chrome with default pacing delivered about 30 callbacks per second even on an idle page. A sustained 60 FPS on a physical display remains unverified.

## Player routes at 1600 × 900

Each row covers 180 measured frames per run. The battle peaked at 12 nearby enemies. Draw calls include the shadow, water and postprocessing passes.

| Route | Baseline p95 | Updated p95, two runs | Mean draws before → after | Frames past 16.67 ms |
| --- | ---: | ---: | ---: | ---: |
| Sprint 18 m into Glowcap Hollow | 20.5 ms | 11.8 / 14.7 ms | 340 → 341 | 8 of 360 |
| Vulkran and a group attack | 19.1 ms | 14.5 / 13.9 ms | 364 → 325–329 | 6 of 360 |
| Fly 108 m toward the Crown and fire | 35.2 ms | 18.2 / 14.7 ms | 447 → 380 | 21 of 360 |

The first 20 frames after each scripted jump are tracked separately. Worst intervals in those opening frames were 316–639 ms in town, 206–210 ms in battle and 62–81 ms in flight. After that, the flight p99 still reached 49–55 ms. New materials, texture uploads and initial GPU work remain noticeable, especially when jumping directly to an area.

Play click to title dismissal took 12.18 seconds in the baseline and 7.49 / 6.89 seconds on the updated local server in fresh profiles. Reported resource bodies were 65,446 KiB before and 65,353 / 63,549 KiB after. These include the title and varying loading images. Other project work and cache state varied between passes. The browser test also instruments main.js in memory. A separate direct fetch of seven scripts verified 2,249,046 bytes reduced to 533,139 bytes with lossless compression. The hero GLB stayed byte-identical. All eight validation requests returned 304.

## What changed

- Start the terrain worker and asset requests together. Transfer the three map buffers once. A synchronous fallback preserves movement and collisions when workers are blocked. Every generated height, path and region channel matched the original.
- Keep the village lantern in the light list at zero intensity outside a town. Prepare common enemy, flight, environment and spell shaders during entry.
- Upload changed foliage instance ranges, avoid a duplicate transform traversal for reflections, and reuse the projected shadow map between nearby frames. Ultra retains its 4096² shadow map and refreshes it at least every second frame. Portraits refresh every frame.
- Combine sparks and ice eruptions into instanced bursts and reuse attack warning grids. Area warnings resample the ground at each cast.
- Filter bloom and light rays on a quarter-width, quarter-height buffer. The HDR scene, contact shading, focus, character geometry, textures and HUD retain their existing resolution settings.

## Reproduce

Run `node serve.js` from the project root. With Chrome and puppeteer-core available, use `UNLOCKED=1 node test/frame-pacing.mjs`. Set `PORT`, `CHROME_PATH` or `PUPPETEER_CORE` if needed. The browser profile is isolated. The benchmark advances the game by one 60 Hz step per callback and measures actual wall-clock intervals. The uncapped flags apply only to the test browser. Omit `UNLOCKED` to measure default pacing. Use `PACE_LOW=1` or `PACE_ULTRA=1` to test other graphics presets and `QA_SHOTS` for an existing screenshot directory.

The test machine used an Apple M5 and Chrome ANGLE Metal. Timings vary by system load, GPU driver cache and combat sequence. In the logs, frame, simulation and render arrays give p50, p95 and p99 in milliseconds. GPU arrays give p50 and p95. GPU and CPU work overlap.

[Baseline](before.txt) · [Build run 1](build1.txt) · [Build run 2](build2.txt) · [Performance mode](low.txt) · [Ultra](ultra.txt)

## Other presets and Ultra gameplay captures

| Preset | Village p95 | Battle p95 | Flight p95 |
| --- | ---: | ---: | ---: |
| Performance mode, 1398 × 786 | 9.0 ms | 13.8 ms | 11.4 ms |
| Ultra, 2560 × 1440 | 13.8 ms | 18.9 ms | 15.6 ms |

Ultra still exceeded the target during heavy combat. Its battle and flight p99 reached 132 and 109 ms respectively. The following images were captured from the live Ultra test.

![Glowcap Hollow at the bell](village.jpg)

![Vulkran and the pack in the Ashen Caldera](battle.jpg)

![Dragon flight toward the Crown](flight.jpg)

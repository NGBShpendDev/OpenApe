# The High Road cast

[In-game gallery](../../previews/highborn/index.html) · [Posed Blender render](../../previews/highborn/rigs.jpg) · [Task IDs](sources.json)

## Sources and cost

The eight reference images in `source/` were made with Higgsfield Seedream 5.5. Each reference went through one Meshy image-to-3D job with textures. The estimated spend was 8 Higgsfield credits and 120 Meshy credits. No paid animation, video, rigging or retry jobs were needed. The manifest matches each local GLB to its Meshy task and Higgsfield job. The JPGs are local previews of the references.

The six creature bodies cover eight species. The thorn owl has a narrower silhouette and branching antlers. The veil bell wears a brass carapace and swings like a pendulum. Each guardian has a separate crest, its own tempo and a three-part final attack. The sixteen NPCs share the otter and raven rigs with different heights, dyes, fur, equipment, gestures and jobs.

## Rebuild from the project root

Use Blender 5.3 in a fresh background process. The sources stay here. Only the packed assets in `art/highborn` are loaded by the game.

```sh
blender=/Applications/Blender.app/Contents/MacOS/Blender
for source in build crests mantles
do
  "$blender" -b --factory-startup --disable-autoexec --python-exit-code 1 -P "blender/highborn/$source.py" || exit 1
done
node blender/highborn/pack.cjs
node --test test/highborn.test.js
```

The offline packer uses `@gltf-transform/core` and `@gltf-transform/extensions` 4.5.1 with `meshoptimizer` 1.2.0. Set NODE_PATH to an existing installation if necessary. There are no new browser dependencies. Run the build script with `-- --study` for the front and side sheet without changing exports.

## Motion and performance

Blender normalizes each mesh to unit height. A shared armature drives both levels of detail. The front of each model faces local -Y in Blender and +Z in Three. The NPC joint names match the existing procedural character animator. Creature gestures follow the actual windup and recovery in `highborn.js`. The warning shapes and the damage checks use the same spell plan in `high-road-arts.js`. Training is derived from existing quest completion flags.

The importer shares geometry, maps and the relief tile. The game clones skeletons for independent poses. The eight rigs, collars and crowns together occupy about 5.6 MB. Each region streams its own creatures, and all villages reuse both humanoid bodies. The starting area requests none of these GLBs.

## In-game checks

With a local game server and Puppeteer Core available, run `node test/marches.mjs` with PORT and PUPPETEER_CORE set for the machine. It uses an isolated browser slot. The default is low mode. Set FULL=1 for the full renderer, QA_FRAMES=1 for sampling, QA_SHOTS to a writable directory and QA_DETAIL=1 for actor close-ups. The test visits all eight regions, checks quests, exercises guardian chains, accelerates kills, collects charms and reloads the save. Close-ups use an inspection camera. Player views use the gameplay camera with HUD elements hidden.

### Measured in isolated Chrome at 1280 × 800

| Scene | Earlier draws / triangles | Combined build draws / triangles | First submitted draw in combined build |
| --- | --- | --- | --- |
| Lunarch, full | 221 / 1,028,695 | 221 / 1,084,904 | 491 ms |
| Lunarch, low | 156 / 583,294 | 144 / 558,559 | 123 ms |
| Umbrel, full | 122 / 525,530 | 100 / 558,686 | 18 ms |
| Umbrel, low | 119 / 521,334 | 96 / 511,551 | 4 ms |

In both modes, the short warmed samples at Lunarch and Umbrel measured 17 ms between frames. These are whole-scene measurements from a shared development machine with other game work in progress. They include concurrent changes to the renderer and world. First draws after direct teleports varied considerably, and the full run showed additional hitches on some region changes. The test bypasses the time normally available to stream and warm materials on approach. These timings do not guarantee a frame rate on other devices.

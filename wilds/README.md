# The Drift Isles

## Start exploring

Walk north from Lantern Mire to Starfall. On the road into Aster Quay, look
for a green sail between the fruit stall and the tidehouse. Press **E** on
foot, out of combat. The crossing is free. Each island has a tide log by the
green sail on its southern shore that offers a return crossing.

Read the three shapes on the beach from left to right. Look for larger
matching stones inland, then listen to the final clue. The harmony survives
a save. The first seven reliquaries each hold a ward and 85 Mudmarks. The
last one holds three wards and 300 Mudmarks. You can explore in any order.

| Leave from | Destination | Look for |
| --- | --- | --- |
| Starfall | [Windchime Reach](../previews/drift/reach.jpg) | An updraft under an arch, two bridges and a garden above the trees |
| Glasswing | [The Rime Archive](../previews/drift/rime.jpg) | Blue pillars and the head of a waterfall |
| Saltspire | [Choir of Tides](../previews/drift/breakers.jpg) | A flooded chapel and coral in the shallows |
| Saffron Cay | [Suncleft](../previews/drift/sirocco.jpg) | An ochre gorge and a path through the rock |
| Mossbell | [Underbloom](../previews/drift/under.jpg) | An orchard beneath a crystal ceiling |
| Copperwake | [Crown of Cinders](../previews/drift/crown.jpg) | A furnace framed by volcanic ridges |
| Gloam Reef | Widow’s Anchorage | The ribs of lost ships in the fog |
| Fernwatch | [Hartshollow](../previews/drift/falls.jpg) | A river cutting through a green valley |

Four shrines in the older bell country also offer free crossings. Return at
the hour or in the weather in their inscription to earn a separate reward.
These journeys leave the main story objective and return point unchanged.

Watch the inward roads outside coastal and High Road towns. The company
changes every four in-game hours. Follow the smoke of a brush fire to
the scene and collect a bucket from that town’s produce stall. Paid events
stay resolved until the next company arrives.

## Asset and verification notes

The two GLB packs contain 39 original models and 11 lighter versions for
distant scenery. Their vertex colors, hard edges and metre-scale pivots
are part of the runtime interface. Run the commands below from the repository
root. Preview the unpacked export before packing. The packer uses the
project’s existing glTF Transform and meshoptimizer installation.

```sh
B=/Applications/Blender.app/Contents/MacOS/Blender
"$B" -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/drift/build.py
"$B" -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/drift/preview.py -- "$PWD/previews/drift/landmarks.jpg"
GLTF_TOOLS_ROOT="$HOME/Projects/swamp-dock" node blender/drift/pack.mjs
node --test test/drift.test.js
```

With a local game server running and puppeteer-core available, run
`node test/drift.mjs` for low settings and `FULL=1 node test/drift.mjs`
for full quality. The tests use a disposable Chrome profile and a controlled
game clock. Set PORT to match the server. QA_SHOTS selects a directory
for stills. CLEAN=1 hides the interface on the island stills.

The frame counters compare the same camera with the streamed group hidden
and visible. They count submitted geometry and CPU submission time. They
do not measure GPU execution time or represent a minimum frame rate.

# Island cast

This folder contains the editable build for the eight coastal guilds. The game reads the GLBs and WebP portraits from `art/islanders/`. Original concepts, meshes and previews stay outside the runtime asset path.

## Rebuild in Blender 5.3

Run from the repository root in a fresh background session for each step. The audit is read-only. The other steps replace the islander exports.

```sh
blender=/Applications/Blender.app/Contents/MacOS/Blender
for script in audit wardens portraits
do
  "$blender" -b --factory-startup --disable-autoexec --python-exit-code 1 -P "blender/islanders/$script.py" || break
done
```

- `audit.py` measures the five existing trainer rigs. Their original bind poses and joint names remain unchanged.
- `wardens.py` fits the four textured masters to game scale, reduces texture size to 1024 px and uses `binding.py` to weight the fins, tail, pincers, legs and neck. Each export includes two meshes on one skeleton. Run with `-- --study` for unposed views. A normal run writes a posed render to `/tmp/isl-boss.jpg`.
- `portraits.py` runs `regalia.py` to export the shared hats, tools, mantles and boss ornaments. It writes the fittings used in the game to `island-fittings.js` and renders the 24 dialogue portraits. The portrait index is three times the island index plus 0 for the keeper, 1 for the stallholder or 2 for the pathfinder.
- `island-actors.js` mounts each piece on a joint and blends job gestures into the existing gait. `island-wardens.js` drives the new rigs from the encounter clock. The source GLBs have no baked attack duration, so slowing or interrupting a strike also changes the pose.

## Asset reuse

The concept for each species came from one Higgsfield Seedream 5.5 still, followed by one Meshy textured model. The four pairs are in `source/`. The quoted generation costs were four Higgsfield credits and 60 Meshy credits in total. Rebuilding the assets locally uses no generation credits.

| Master | Meshy source suffix | Near triangles | Distant triangles | In-game variants |
| --- | --- | ---: | ---: | --- |
| Ray | 9f9e5028 | 29,692 | 9,056 | [Orro](../../previews/islanders/openWarden0.jpg), [Eid](../../previews/islanders/openWarden6.jpg) |
| Moth | 8c545518 | 31,065 | 9,474 | [Fenn](../../previews/islanders/openWarden1.jpg), [Moro](../../previews/islanders/openWarden4.jpg) |
| Crab | 82641f96 | 31,367 | 9,566 | [Krag](../../previews/islanders/openWarden2.jpg), [Nix](../../previews/islanders/openWarden5.jpg) |
| Stag | 4ae5c1f8 | 29,471 | 8,988 | [Vela](../../previews/islanders/openWarden3.jpg), [Aro](../../previews/islanders/openWarden7.jpg) |

The [posed study](../../previews/islanders/posed.jpg) shows the four bodies before island-specific fittings. The reduced mesh replaces the detailed body beyond 25 metres on full graphics and 12 metres on low. Both resolutions travel together, so this switch saves rendering work. Only the relevant species loads near an undefeated warden's gate. The clothing kit is shared, and dialogue portraits load when needed.

## Checks

Run `node --test test/islanders.test.js test/ports.test.js`. With the local server and Puppeteer set up, run `QA_FRAMES=1 node test/ports.mjs` for low and `FULL=1 QA_FRAMES=1 node test/ports.mjs` for full. Optionally set `QA_SHOTS` to an existing folder for stills. The Chrome test moves between sites and accelerates victories. It checks live joint motion, distance switching, the sealed gate, interactions, a change of shift, return visits and a save reload. The short frame samples at 1280 × 800 exclude screenshot capture and initial shader compilation.

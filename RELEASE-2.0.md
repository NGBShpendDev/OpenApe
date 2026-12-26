# Mudtopia 2.0 · The Mudwater Crown

Continue in the same browser and Swamp Dock address. Select your existing slot. The game keeps the original three slot keys and takes a previous-session snapshot on load when browser storage permits. **Save Slots** lets you inspect and restore that snapshot. Clearing site data removes local saves.

## Where to start

- **Home at Cypress Rise** opens construction and settlement management. Use **Shift + I** on your plot to decorate. Grow seasonal crops, recruit residents, charter trade routes and supply six crafting professions. Keep enough rations for the whole shift. Passing time ripens crops while shifts and merchant restocks stay paused. See the [settlement guide](README.md#growing-a-settlement).
- **K** opens the skill atlas. Equip a style art on **8** and a field art on **9**. Try the [Tidecourt training hall](previews/tidecourt/guide.md) with **backslash**. Water and ice now produce Permafrost, and lightning followed by ice triggers Fracture. Staff receives a larger close-range training bonus and Magic gains less passive damage from its first six talents. Spell costs, casting speed and earned talent choices remain intact.
- **O** opens the Dragon Roost. Check your companion’s history and equipment, fly with **Y** at full bond, and pair a style ultimate with a dragon ultimate for Concord. Try different companions without losing their individual progression.
- **Shift + J** tracks Mire challenges. Swim, dive, climb and swing along the new routes. Cross to the [Drift Isles](wilds/README.md) from Aster Quay. The atlas supports multiple stops.
- **J → Undertow** begins [The Uncounted](UNDERTOW.md). **Shift + M** opens [The Broken Choir](previews/resonance/README.md) with five keepers, rematches and world hunts.
- **I** opens the pack and bank. Compare equipment and set bonuses, customize robe and accessory appearances, and save loadouts. Visit your smithy and enchanting stations for artisan upgrades. **H** searches controls and tips.

## Release checks and recovery

Run `node --run test` with Node 24. Browser scenarios are separate. Start `node serve.js`, set `PUPPETEER_CORE` as described in [Verification](README.md#verification), then run `node test/release.mjs`. For a cross-build check, set `PREVIOUS_URL` to the separately served previous build. Set `RELEASE_URL` to the candidate or public game URL and `REVISION` to its full OpenApe commit to also check Dock integration. This test creates its own browser profile and uses a synthetic returning player.

Use `node tools/settlement-seasons.mjs` to repeat the eight-season economic checks. Use `LEVELS=3,5,10 LOW=1 node test/build-bosses.mjs` for the 60 boss comparisons. For rendering checks run `node test/frame-pacing.mjs` and repeat with `PACE_LOW=1`. The runtime caches scenes and clips without retaining their GLTF parsers. Sixteen more models use the existing mesh compression pipeline. Streamed scenery updates only changed instance ranges.

To stage a committed release, run `node tools/stage-dock.mjs /path/to/clean/swamp-dock`. Review the diff under `public/mudtopia/`, including the nested Wilds modules, version metadata and return link. Follow the current Swamp Dock release instructions for the full-site build, checks and exact production commit. Keep the preceding deployment available for rollback. Restoring a deployment leaves browser storage in place.

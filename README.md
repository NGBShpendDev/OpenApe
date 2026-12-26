# Mudtopia 2.0 · The Mudwater Crown

[Release notes, returning players and new controls](RELEASE-2.0.md)

A Three.js action RPG for computers, iPhone and iPad with a solo campaign and a [two-player online Clubhouse](MULTIPLAYER.md). Five mainland regions, eight islands and eight high road regions span a world 2,960 m across. The original abbey and home plot are in the central mire. Progress is stored in this browser at this origin. The game works offline once served locally.

![Vulkran in the Ashen Caldera](previews/borrowed-sun-west.jpg)

## Start

From this folder, run `node serve.js` and open [Mudtopia](http://127.0.0.1:4173/). Solo dependencies are included. For multiplayer on a fresh checkout, install the locked WebSocket dependency with `npm ci` before starting the server. Choose **Play with a friend** on the title screen. See [hosting and joining a room](MULTIPLAYER.md#play-with-a-friend). Use [lighter graphics](http://127.0.0.1:4173/?low=1) to reduce shadows, draw density, antialiasing and water reflection cost. The [higher resolution option](http://127.0.0.1:4173/?ultra=1) raises the render budget to 2560 × 1440 and uses a 4096 × 4096 sun shadow map. All modes use the same save at a given address.

Follow the [stone road](previews/vespers-mire.jpg) from Lantern Mire toward the [ferry bell](previews/vespers-gate.jpg). After the rescue, its windows glow turquoise and it sounds Sage’s signal. In [Eclipse Reach](previews/vespers-eclipse.jpg), sharing the dawn clears the fiery ring and restores the local sky. See the [Blender sources and checks](blender/vespers/README.md).

### iPhone and iPad

Open the game in Safari. Touch screens get a thumb stick on the left, drag to look, pinch to zoom and an action cluster on the right. Push the stick past its ring to sprint. Tap the gold prompt to interact. **More** holds mounts, the dragon, Koda and combat extras. The cluster changes for flight, swimming and the Tidecourt. Open **Field Guide → Touch** for the full list.

Handhelds start on performance graphics with smaller textures, and the resolution adjusts itself to hold a steady frame rate. Progress saves in that browser and also when you leave the page. Add `?touch=1` to preview this layout on a computer, or `?touch=0` to turn it off.

### DualSense on Windows

With the controller off and unplugged, hold **Create + PS** until the light bar flashes. Select the controller under **Windows Settings → Bluetooth & devices → Add device → Bluetooth**. Open [Mudtopia](https://www.theswampdock.com/mudtopia/) in Chrome, focus the tab and press a button. The first press wakes the controller. Windows handles pairing. USB also works with a standard browser mapping.

Open **Field Guide → Controller** for the full layout. Move with the left stick, look with the right and click L3 to sprint. Use ✕ to jump, ○ to dodge, □ to interact and △ to ride. R2 attacks, L1 guards, R1 strikes and R3 locks on. Hold L2 and use the face buttons for skills. In flight, use ✕ to climb and ○ to descend. Press Options for the menu. Stop moving to end sprint. Camera speed in Settings applies to the right stick.

While locked on, flick the right stick toward another enemy to switch to it. Press R3 again to unlock. Prompts show Xbox labels when an Xbox controller is in use. Hits, blocks, parries and damage vibrate the controller in browsers that support it. **Settings** has switches for **Controller vibration** and **Invert controller look**. An arrow at the edge of the screen marks an attack coming from outside the view.

This supports controllers exposed with the standard Gamepad API layout. Keyboard and mouse remain available for text entry, detailed map and construction editing, photo mode and room controls. Use HTTPS or localhost. The browser build does not require a native app or request direct Bluetooth access. It uses standard rumble only. Adaptive triggers and the DualSense's detailed haptics need native access.

### Title screen and menus

Choose **Autoplay** to watch an 11-chapter run from the first hatchling to the Mudwater Crown. The game cuts between locations and plays each activity in real time. Watch the ape gather herbs, fish, cook, spend skill points, build a shack, upgrade to a lodge and lookout, fly and fight the three guardians.

Use **Pause** or **Space** to pause and resume. Click **1×** to cycle through 2× and 4×. **Exit** or **Esc** discards the run. While paused or after the crown, choose **Save to empty slot** to keep the earned progress and return to the title. Choose **Continue** to play it yourself. This option is available only when a slot is free. Title-screen Autoplay always starts fresh and leaves existing characters alone.

**Autoplay in your own journey** is available from the pause menu. Press **Esc** and choose **Start Autoplay**. Your character walks and sprints around obstacles between objectives. At 100 bond your dragon flies long legs of the journey, fires elemental shots and dives into battle. You land and dismount to gather, build and interact. Start above ground, outside a vault. The run uses supplies and saves progress in the current slot. It leaves gear crafting and loadouts to you. It skips completed steps and leaves skill points for you to spend. After the crown, starting Autoplay finishes the current round of royal hunts.

Use **Space** to pause or resume the run. Click **Stop** or press **Esc** to take control at the current location. You can restart from the pause menu whenever you like. Each start checks your current progress, including anything you did manually.

![Main menu over an in-game capture of Lantern Mire](previews/outlands/title.jpg)

Story and free roam share one journey. Choose **Explore** on the quest panel to follow your own waypoints. The gold quest marker stays on the map. **Resume quest** restores guidance.

Open **J → Fieldwork** to see repeatable rewards. Every sixth regular enemy drops bonus gear from its set. Every fourth completed trade task gives 60 bonus XP to the finishing skill. Both count while following quests or exploring, and progress saves per slot.

Choose **Begin Journey** or **Continue** with the mouse or arrow keys and Enter. **Save Slots** lets you choose one of three independent journeys. Your original save is in slot 01. Starting in an empty slot preserves your other journeys. Use the same browser, hostname and port to see your saves.

Open **Settings** before playing or from the pause menu. Audio, camera speed, reduced motion and the compact HUD apply immediately. Performance graphics take effect the next time the world loads. The title uses a [HUD-free screenshot](art/lantern-mire.jpg) taken in the game with a low, offset camera. The color grade, shading and fireflies are separate CSS effects.

The [loading screen](previews/mudtopia-loading.jpg) cycles through five in-game views every six seconds. Each region has two gameplay tips. The opening view changes between launches. The game starts automatically when ready. To browse at your own pace, use **← / →** while loading, then **Enter** to play. **Reduce motion** switches off panning and fades.

On the [game HUD](previews/outlands/pass.jpg), the minimap points north. Scroll over it to switch between three ranges. Red dots show nearby enemies, the gold diamond tracks your quest and a turquoise diamond marks your waypoint. Click the map to set a pin in the atlas. Underground, the minimap follows the rooms of the current vault. Click the supply strip to open the [travel pack](previews/mudtopia-pack.jpg).

Click the tracked quest to open the [journal](previews/mudtopia-journal.jpg). The navigation bar switches between the journal, map, skills, dragon, pack and field guide while the world stays paused. Hover over a spell to see current damage, cost and cooldown. Use **Esc** to close a menu, cancel work, release a target or pause when free. The **Menu** button always opens pause. **Return to title** saves progress and ends the current session after confirmation.

The [Blender script](blender/mire_hud.py) bakes the orb bezels, menu ornaments and supply portraits into transparent PNGs in `art/hud/`. Run `blender --background --factory-startup --python blender/mire_hud.py` to rebuild them. The game draws the meters and map live.

## Challenges

Open **Pause → Challenges** for four additions to the solo journey. Each one saves in the current slot and leaves your quests alone.

- **The Endless Mire** is a survival arena on the [Drowned Ring](previews/world/drowned-ring.jpg). Pick a gift between waves. A champion joins every fifth wave. Longer runs pay more Mudmarks, and your best wave and score are kept.
- **Sky races** are five dragon courses with bronze, silver and gold times. You need a dragon at 100 bond. A pale wisp flies your best run beside you. Each medal pays once.
- **Feats & titles** tracks 24 goals. Tap an earned feat to wear its title.
- **Difficulty** switches between Story, Adventure and Nightmare at any time. Adventure is the original balance. Clubhouse rooms and Tidecourt duels always use Adventure.

A perfect dodge or parry slows nearby enemies for about a second, and your next strike in that window deals 40% more damage. The **Bestiary** in the journal shows mastery for each creature. Ranks add 3%, 6% and 10% damage against that kind.

Music and wildlife calls are synthesized in the browser ([score.js](score.js), [music.js](music.js)), with a theme for each region that builds as enemies close in. **Settings** has a music switch, volume and a switch for wildlife and weather calls.

### Move a journey to another device

Choose **Save Slots → Back up slot** on the title screen. Save the file or copy the code. On the other device choose **Save Slots → Bring in a journey**, open the file or paste the code, then pick a slot. A replaced journey stays available through **Restore** until that slot is next played. Codes are checked for damage before anything is stored. They hold the whole journey, so share them only with people you trust.

The arena and hoops come from [blender/endless/build.py](blender/endless/build.py).

## Time and weather

[Watch a day in Mudtopia](previews/mudtopia-skies.mp4) · A silent 29-second Chrome capture. Time accelerates over Lantern Mire, followed by staged visits to all four village streets.

| In-game views | Gameplay captures |
| --- | --- |
| Lantern Mire | [Late afternoon](previews/skies/golden.jpg) · [Dusk](previews/skies/dusk.jpg) · [Night](previews/skies/night.jpg) |
| Weather | [Rain](previews/skies/rain.jpg) · [Thunderstorm](previews/skies/storm.jpg) · [Local forecast](previews/skies/wait.jpg) |
| Village streets | [Cinderbridge](previews/skies/ash.jpg) · [Snowbell](previews/skies/snow.jpg) · [Glowcap Hollow](previews/skies/grove.jpg) · [Vesper Watch](previews/skies/watch.jpg) |
| Close details | [Heron armor](previews/skies/front.jpg) · [Marsh path](previews/skies/trail.jpg) |

New journeys begin at 16:30. The clock below the minimap runs through a day in 16 minutes of active play. The world clock pauses in menus and is stored with your save. Press **Esc → Pass time** to see the local forecast at dawn, noon, dusk and midnight. Choose a time or **Next forecast** to advance the sky while the action stays paused. This leaves health, recovery timers and nearby enemies unchanged.

Clouds and mist roll in over the mire. Storms bend the reeds and village flags, leave the paths wet, and bring snow to Frostveil and ash to the caldera. Lanterns and windows brighten after sundown. The vaults stay sheltered. **Reduce motion** disables lightning flashes, and **Sound effects** controls wind, rainfall and thunder.

The [Blender armor](previews/heron-armor.png) follows six sockets on the existing rig. Its [source](blender/heron.py) builds the shoulder feathers, chest plate, belt and thigh guards. The [street kit](previews/street-spires.png) comes from [street_spires.py](blender/street_spires.py). The [terrain bake](blender/terrain.py) packs three surface patterns into a shared texture for mud, pebbles and exposed rock.

## The Mudwater Armory

Open **U** for the [nine-slot armory](previews/guild-armor.jpg). Keep a weapon and outfit, then add a helmet, cuirass, gloves, boots, two different rings and an amulet. **Detail** lets you rotate an [individual piece](previews/guild-detail.jpg). The [full set preview](previews/guild-ice.jpg) shows the combined stat changes and any power you would lose. Return to a single piece to equip it. Select a worn armor piece or jewel to remove it. A helmet takes priority over the wizard hat or royal crown until removed.

Visit **Maela** west of the Lantern Mire starting point, or use **I → River Guild**. New heroes start with an empty purse. Ordinary enemies award 6 Mudmarks, elites and dungeon enemies award 14, and guardians, bosses and vault wardens award 60. A village market discounts its local set by 15%, rounded up to whole Mudmarks. The [merchant](previews/guild-shop.jpg) buys unequipped gear and supplies. Worn pieces, bound items and saved loadouts are protected. Buy back recent gear at its sale price with reinforcement intact. Buyback holds eight sales.

Open **I → Wallet** for your [Mudmark balance and transaction history](previews/mudmarks.jpg). Press **Shift U** near a defeated boss or vault chest to collect extra coins. The [travel pack](previews/guild-pack.jpg) supports sorting, filtered views, partial transfers and bulk junk sales. See [inventory and quest payouts](INVENTORY.md) for the complete rules.

Each regional set contains a weapon, four armor pieces, a ring and a pendant. The two-piece and six-piece bonuses stack. The four-piece power triggers on a hero hit with an independent eight-second cooldown. Watch the indicator above the gear shortcut. The Nightfall cuirass, pendant and Void crescent are exclusive to drops.

| Set | Hunting grounds | 2 pieces | 4 pieces | 6 pieces |
| --- | --- | --- | --- | --- |
| Hartguard | Lantern Mire | +8 HP | Second wind restores 9 HP | +3% resistance |
| Petalwing | Lumenwild | +2 mana/s | Nectar restores 16 mana and stamina | +3 stamina/s |
| Emberhorn | Ashen Caldera | +4% damage | Flare adds 24 damage | +5% damage |
| Icebound | Frostveil | +3% resistance | Ice shell reduces damage by 30% for 3 seconds | +18 HP |
| Nightfall | Eclipse Reach | +5% damage | Soul harvest drains 15 HP | +3 mana/s |

Run `blender -b --factory-startup --python-exit-code 1 -P blender/tide_armaments.py` from the game root to rebuild the joint-local meshes. With the local game running, use `node blender/tide_portraits.mjs` to render the 35 item portraits. Run `node --test test/guild.test.js` and `node test/guild.mjs` with the menu test browser setup to check trading, armor, presets and combat.

Open **I → Gear workshop** or **U → Workshop**. Filter the [collection](previews/riders-workshop.jpg) by ownership, gear slot or recipe. Select a piece to see how wearing it changes your stats. **Save worn** records every slot in one of two loadouts. **Wear** restores that entire loadout. Both loadouts belong to the current save.

| Craftable gear | Level to equip | Materials |
| --- | --- | --- |
| [Tideglass](previews/riders-tideglass.jpg), moon glaive | 2 | 3 logs, 2 herbs, 1 fish |
| [Duskflight](previews/riders-lineup.png), rider’s mantle | 4 | 2 logs, 6 herbs, 2 meals |
| [Stormbell](previews/riders-stormbell.jpg), war hammer | 5 | 6 logs, 4 herbs, 1 camp ward |

Duskflight with Tideglass grants **Moonrise** (+2 mana and +2 stamina per second). With Stormbell it grants **Thunderhead** (+5% damage and +3% resistance). Reinforce any owned weapon for +2% damage per rank or any other piece for +4 maximum health per rank, up to +3. The workshop shows the material cost before you spend it. Crafting does not equip an item automatically.

The [Blender rider study](blender/armory/Riders.blend) checks both grips, the embroidered mantle and the casting pose. Run `sh blender/armory/riders.sh` to regenerate the study from game geometry. Run `node --test test/riders.test.js` for route and equipment checks and `node test/workshop.mjs` for the isolated browser playthrough.

![The first five weapons and three outfits](previews/mudwater-armory.jpg)

Open the [armory](previews/armory.html) with **U**, the gear icons at the lower right, or **I → Armory**. Use **← / →** to browse and **↑ / ↓** to move between slots. Drag the model to rotate, scroll to zoom and double-click to reset. Hold **C** or press and hold the comparison button to see the equipped piece from the same angle. Press **Enter** on a selected piece to equip it.

During play, **[** and **]** switch weapons immediately. Hold **Shift** with either key to cycle outfits. Quick changes skip uncollected pieces and those above your hero level. Each save has its own collection. Older saves retain their equipped pieces with the level requirement waived and get credit for bosses already beaten.

New heroes start with Common **Mirekeeper** and **Wayfarer**. The first ordinary kill drops Uncommon **Siltbloom** unless already acquired. After that, ordinary enemies have a 25% gear chance and elites and dungeon enemies have a 55% chance. Four consecutive misses guarantee a drop on the next eligible kill. Guardians, regional bosses and vault wardens always drop a specific Rare, Epic or Legendary piece and a regional item. Regional rolls favor missing pieces until the whole set is collected. Select a missing item in the [armory](previews/mudtopia-loot-comparison.jpg) to find its source.

[Crystals](previews/mudtopia-loot-drop.jpg) fly to you when you approach or after a few seconds. Click the [pickup card](previews/mudtopia-loot-pickup.jpg) or press **U** to compare the piece with your current gear. Gear can change hero damage, maximum health, damage resistance, and mana and stamina recovery. Level any skill to raise hero level. Duplicates reinforce the piece up to +3, adding two percentage points of weapon damage or four maximum health per rank. Further copies grant one camp ward each.

[Equipment rules](equipment.js) define tiers, bonuses and drops. Rebuild the crystal with `blender -b --factory-startup --python-exit-code 1 -P blender/mire_loot.py`. Run `node --test test/equipment.test.js` for drop and migration checks and `node test/loot.mjs` with the menu test setup for in-game checks.

The [standalone viewer](http://127.0.0.1:4173/previews/armory.html) lets you mix pieces without touching a save. The [catalog](art/armory/catalog.js) defines names, colors and casting heights. [Forge](art/armory/forge.js) builds the weapon meshes, [trimmings](art/armory/trimmings.js) adds the plumes and cuffs, and [loom](art/armory/loom.js) contains the source for the 2048 × 2048 maps. The viewer shares the in-game rig and models.

The [Blender scale study](blender/armory/Armory.blend) contains all five weapons and static snapshots of the idle, casting and running poses. Inspect the [lineup](previews/armory-blender.png), [grip](previews/armory-grip.png), [clasps](previews/armory-clasps.png) and [gameplay view](previews/armory-game.jpg). The [editable clasps](blender/armory/WingClasps.blend) use beveled plates and vertex weights for three outfit colors. Their paired [GLB](art/armory/clasps.glb) attaches to the upper spine. Run `sh blender/armory/build.sh` to regenerate both Blender files, the GLB and grip checks. Preserve any manual changes before rebuilding. The script prints the temporary directory containing the new renders.

## Ape movement

[Watch the 14-second gameplay preview](previews/flow/mudtopia-flow.mp4). The recording shows the game canvas without the HTML overlay. Follow the south road into Glowcap Hollow to see the [Firefly Arcade](previews/flow/sprint.jpg). The hanging rings and glass bays come from [Blender](blender/arcade.py). The paving shader approximates chandelier reflections using the view angle and spacing of the arches.

On foot, hold **right-click** or **C** for [shoulder aim](previews/flow/aim.jpg). Fire with **left-click** or **1**. The ring follows the spell's assisted target. Tap the right button or press **T** to toggle lock. The view widens when a monster closes in, during a roll, or when sprinting. Reduced motion disables changes to the field of view and camera inertia. Press **Backquote** to toggle the travel HUD while keeping the aiming ring.

Run **node test/flow.mjs** against the local server with puppeteer-core installed or set PUPPETEER_CORE to its entry point. QA_LOW=1 selects performance mode. QA_SHOTS and QA_REEL accept existing output directories. The test stages the Rootbound in an isolated Chrome profile with extra health and an initial stun to make the casting sequence repeatable.

Try the [parkour sequence](previews/ape-parkour.webp). From the original Lantern Mire start, hold **Shift + S** with the starting camera, or face south and hold **Shift + W**. Follow the glowing marks over the sill, along the wall and onto the high platform. Keep moving to pull up automatically. Release direction as the ape catches to hang. **Space** kicks off a wall or climbs from a hang. **C** or moving away drops from a ledge. The in-game guide has a Parkour tab.

On foot, sprint into a low obstacle with a clear landing, sprint parallel to a tall wall, or jump toward a reachable edge. The course, marked boulders in the collision data and broken abbey walls use the same controller in `parkour.js`. The latter two use approximate profiles. `parkour-pose.js` handles hand placement and transitions. Run `node --test test/parkour.test.js test/motion.test.js` for movement and contact checks.

**Mire trails** opens with **Shift + J**. Each character earns five rewards in completion order. Finish the marked south course within eight seconds, roll out of a hard landing, climb a banded cypress, swing through a blue grip and recover three pearls west of camp.

| Movement | Controls |
| --- | --- |
| [Knuckle sprint](previews/mire-trails/sprint.jpg) | Hold Shift while moving forward. Jump at speed for a longer leap costing 8 stamina. Release Space early to shorten the jump. Keep sprinting through a high drop to roll on landing. |
| Climb | Jump into a banded trunk holding Space, move toward or away to climb or descend, and move sideways to circle. Press Space again to spring away or C to let go. |
| [Branch swing](previews/mire-trails/branch.jpg) | Face south from the starting camp and jump under a turquoise grip while holding Space. Release on the upswing to launch. The ape lets go automatically at the far end. |
| [Swim](previews/mire-trails/dive.jpg) | Wade into deep water. Hold C to dive, release to hold depth and press Space to surface. Swim near a glowing clam on the riverbed to take its pearl. Running out of breath forces a return to the surface. |
| Rest | End sits or stands on dry ground. Moving or acting gets you back up. |

The [mastery journal](previews/mire-trails/mastery.jpg) tracks the route, sprint recovery, climbing, swinging and river discoveries. The west stair on the final platform is useful for checking individual foot placements. The new traversal poses work on the original ape skeleton and share the existing staff, armour and casting sockets. Rebuild the branch, stair and river props with Blender in background mode using `blender/wilds/grove.py`. For the [pose audit](previews/mire-trails/rig.png), run `node blender/wilds/sample.mjs` and then Blender with `--background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/wilds/audit.py`. Run `node test/mire-trails.mjs` with the same local browser setup as `test/e2e.mjs`. Set `MIRE_LOW=0` for standard graphics.

To inspect poses, run `node blender/parkour-sample.mjs` and then run Blender in background mode with `--factory-startup --python blender/parkour-audit.py`. The audit uses a disposable import and saves contact renders under `/tmp`. The separate `blender/parkour.py` rebuilds only the three training stones in `art/ruins/Parkour.glb`.

Watch the [slow-motion loop](previews/ape-motion.webp) or open the [interactive movement study](http://127.0.0.1:4173/previews/motion.html) with the server running. Select a move, drag to orbit, scroll to zoom, and use **+1 frame** to step by 1/60 s. The preview uses the live hero rig on a flat stage with simulated inputs and leaves game saves untouched.

The existing 89-joint skeleton drives the body, grip and foot placement. Tune the procedural motion in `hero-motion.js` and the costume and props in `hero.js`. Run `node --test test/motion.test.js` with Node 22.15+ or 24 to check the poses against the GLB.

## Below Mudtopia

Follow the west road to Cinderbridge and speak to Tarn with **E**. Choose **Ask about the old ruins** and **Mark this trail**. Open **J** and select **Below Mudtopia** to review your discoveries. You can also find the entrances by exploring. Each village offers a separate supply errand worth three wards and 100 trade XP.

| Village | Supplies | Hidden dungeon | Permanent reward |
| --- | --- | --- | --- |
| [Cinderbridge](previews/settlements/village0.jpg) | 3 logs | [The Brass Ossuary](previews/settlements/vault0.jpg) | +8% spell power |
| [Snowbell](previews/settlements/village1.jpg) | 2 fish | [The Drowned Choir](previews/settlements/vault1.jpg) | +10% maximum health |
| [Glowcap Hollow](previews/settlements/village2.jpg) | 3 herbs | [The Root Archive](previews/settlements/vault2.jpg) | +25% herb yields |
| [Vesper Watch](previews/settlements/village3.jpg) | 2 meals | [Gloam Observatory](previews/settlements/vault3.jpg) | +12% mount speed |

The table links to Chrome gameplay captures. More views include [Tarn at the forge](previews/settlements/smith.jpg), [Miri at the nursery](previews/settlements/gardener.jpg), [the underground map](previews/settlements/underground.jpg) and [Eira's chamber](previews/settlements/warden1.jpg).

Underground, use **M** to find the two shrine wings. Defeat each sentinel and press **E** at its shrine. When both are lit, follow the central hall through the raised gate, defeat the warden and claim the relic. Shrine progress and collected relics persist across visits.

## The high road

Continue outwards past any island beacon. Eight paths connect to a circuit that runs through Moonwake, Hoarfrost Vale, Pearl Banks, Ochre Downs, Briar Basin, Cinder Steps, Hushwater and Hartwood. No quest unlock is required.

![The atlas and its eight new regions](previews/outlands/atlas.jpg)

- **Scout** while exploring points to the nearest unsurveyed landmark when you have no waypoint. Use **E** to survey an orrery, pass or lantern for 25 Mudmarks. Find all three in a region for two wards.
- **M → Travel** lists unlocked bell passages, coastal camps and orreries. Confirm a destination to set your return point. Land, dismount and leave combat first.
- **M → Landmarks / Places** lets you search by name. Drag to pan, use the wheel to zoom, or focus the map and use arrows, plus and minus. Click to mark a stop. Use **Add stop** or **Shift + click** to plan a [five-stop route](previews/outlands/route.jpg). Lines show direct bearings. Use the terrain to choose a dry path. Arrival advances the route. Select a stop to centre it or use × to remove it.
- **Esc** shows survey progress, with a shortcut to the atlas. **H** searches controls and tips. Settings can disable automatic HUD decluttering in combat.

### Tales of the High Road

Open **J → Quests → Tales of the High Road** to [pick a village](previews/marches/journal.jpg). Speak to its keeper beside the brass orrery. You can keep your existing objective while taking an errand. The second villager knows the local craft and offers a discount once you help. Visit the pass with **E** whenever you like. Defeat the guards, interpret the two inscriptions in either order, then beat the guardian and take the charm from the plinth. The travel pack shows [permanent bonuses](previews/marches/charms.jpg). You can leave through the entrance and resume from the last solved inscription.

| Region | Village | Errand | Dungeon | Charm |
| --- | --- | --- | --- | --- |
| Moonwake | [Lunarch](previews/marches/lunarch.jpg) | The thirteenth hour | Parallax Vault | Meridian Pin |
| Hoarfrost Vale | Rimefold | A blanket for the pass | Winter Spindle | Glacier Bobbin |
| Pearl Banks | Coralstairs | The boat that sings | [Palace of Foam](previews/marches/nacre.jpg) | Conch of Plenty |
| Ochre Downs | Kestrel Kilns | A window for winter | Glass Crucible | Saffron Flake |
| Briar Basin | [Sporehaven](previews/marches/sporehaven.jpg) | Borrowed night | The Mycelium | Dewcap |
| Cinder Steps | Bellows End | The last shift | Iron Lung | Rivet of Renewal |
| Hushwater | Stillreed | A quiet crossing | The Sunken Belfry | Silent Clapper |
| Hartwood | Hindstead | Tracks for two | Thicket Court | Hind’s Spur |

Rebuild the [eight regional kits](previews/marches/craft.jpg) with Blender 5.3 using `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/marches/build.py`. Each streamed GLB contains near and far architecture, a working trade display, two hats, an articulated spirit, a lamp and a charm. The actors use existing character rigs. Run `node --test test/marches.test.js` to check assets, routes and room connectivity. With the local server and Puppeteer ready, run `node test/marches.mjs` and `FULL=1 node test/marches.mjs`. The tests jump between locations and accelerate combat while exercising live interactions, gates and saves.

The three shared [waystones](previews/outlands/waystones.jpg) are built with `blender -b --factory-startup -P blender/outlands/build.py`. After changing terrain, run `node tools/bake-atlas.mjs` with the server and Puppeteer set up. Only opening the atlas loads its relief image. The minimap samples a local patch of terrain.

The basalt, ice and shale clusters around the outer regions come from `blender/formations/build.py`, run the same way. It writes near and distant meshes to `art/world/formations.glb` and a [contact sheet](previews/world/formations.jpg). Keep new columns inside the original radii, because the collision cylinders are fitted to them.

Enemy walk clips follow the ground they cover. After adding or rescaling a creature, set its natural pace in [gait.js](gait.js).

Run `node test/outlands.mjs` and `FULL=1 node test/outlands.mjs` to check both modes. The isolated test walks through the old boundary, uses travel shortcuts between sites, surveys all 24, checks route editing, tests combat restrictions and reloads a save.

## Keepers of the Coast

Open **J → Keepers of the Coast** to [choose a village](previews/island-journal.jpg). Follow an errand or mark its dungeon directly. Each island's coastal log unlocks a return trip. Villagers offer discounts after an errand. The halls remain open during free roam and seals stay lit if you leave.

Visit at different hours to see [Nell](previews/islanders/openResident0.jpg), [Bram](previews/islanders/openResident5.jpg) and the other guild members change shifts. The map and quest arrow follow the villagers. You can still trade or turn in a job during the night watch. Talk to the pathfinder again after defeating the warden to hear what changed.

The [eight wardens](blender/islanders/README.md) patrol or rest according to the local clock. Their movements telegraph attacks. At the gate you can read a hint about the opening strike before entering.

| Island | Village and contact | Dungeon | Permanent relic |
| --- | --- | --- | --- |
| Starfall | [Aster Quay](previews/island-aster-quay.jpg) · Nell | [Sidereal Well](previews/island-sidereal-well.jpg) | Northstar Eye · +8% magic power |
| Glasswing | Lacewick · Obi | Silken Crypt | Snowspindle · +15% fishing yield |
| Saltspire | Brinevault · Mina | Chamber of Soundings | Nautilus Heart · +10% maximum health |
| Saffron Cay | Marigold · Kes | Kiln of Noon | Dawnseed · +20% meal healing |
| Mossbell | Bellbrier · Yara | Undergarden | Green Chalice · +20% herb yield |
| Copperwake | [Keelworks](previews/island-keelworks.jpg) · Bram | The Drydock | Copper Fang · +18% timber yield |
| Gloam Reef | Dusklight · Rin | Halls of Echo | Veiled Compass · +12% mount speed |
| Fernwatch | Frondrest · Teo | Watchers’ Stair | Fern Diadem · +2 stamina per second |

Use **M** inside a hall for its floor plan. Read the clue at the gate, defeat both sentries, wake the seals in order and challenge the warden. Interact with the relic to claim it. Active bonuses appear in the [travel pack](previews/island-collection.jpg) under **I**.

The [landmarks](previews/island-landmarks.jpg) use Higgsfield concepts and Meshy models archived in `blender/island_sources`. Rebuild their near and distant meshes with `blender -b --factory-startup -P blender/island_landmarks.py`. Rebuild the modular buildings, chambers and relic portraits with `blender -b --factory-startup -P blender/island_ports.py -- --icons`. The game streams the village exports from `art/ports` and character assets from `art/islanders`.

With the local server and Puppeteer configured, run `node test/ports.mjs` for low graphics and `FULL=1 node test/ports.mjs` for full graphics. The test uses travel and damage shortcuts, exercises the locks with normal movement and checks save persistence after a reload.

## Princess Sage and the Iron Reveler

After your dragon hatches, press **E** beside [Princess Sage’s projection](previews/court-mire.jpg) in Lantern Mire. She can also reach you at each fallen guardian’s bell. Defeat [Razz](previews/court-fight.jpg) to free her. Meet her by the northern throne for the coronation, then follow the village bells to his core in Eclipse Reach. When Razz enters phase II in either story battle, Sage restores up to a quarter of your health and 30 mana. Echo trials exclude this aid.

In [the rescue](previews/court-rescue.jpg), answer Sage’s ferry signal and take her hand. With three embers, approach [Razz in Eclipse Reach](previews/court-parade.jpg) on foot. Avoid or parry the third strike of his Last Eclipse sequence on foot and Sage will [hold his core open](previews/court-counter.jpg) for just over three seconds. Once he falls, [catch the clockwork heart](previews/court-heart.jpg) and pass it to Sage. These scenes pause combat. Closing them early keeps your progress.

**J → The Mudwater Crown → Sage’s memories** opens the [animated scenes](previews/court-sage.jpg). Use **E** or **→** to advance, **←** to go back, the numbered buttons to revisit a scene and **Esc** to return to play. Press **R** to replay the current line and **V** to toggle game sound. [Your ape](previews/court-hero-talking.jpg), [Sage](previews/court-sage-talking.jpg) and [Razz](previews/court-razz-talking.jpg) all have voiced dialogue. Eight scenes unlock through the campaign. The last reflects your choice at the altar. Existing slots unlock memories based on the same seals, crown, embers and ending.

See the [Blender preview](previews/court-blender.png) and [rebuild instructions](blender/court/README.md).

## The Borrowed Sun

[Watch the arena preview](previews/borrowed-sun.mp4) · 18 seconds of silent in-engine footage with staged travel between encounters.

Press **J** to choose a chapter. **Show on map** previews its destination. Select **Journal** there to return without changing quests. **M** opens the terrain atlas. Follow the four roads out of the mire. Speak to a keeper with **E** to open a bell passage. Travel from the journal while on foot outside combat. Travel also changes your return point.

| Destination | Story | Guardian |
| --- | --- | --- |
| [Ashen Caldera](previews/borrowed-sun-west.jpg) · west | Help Rook rebuild the foundry wheel using timber or a recovered pin. | Vulkran |
| [Frostveil](previews/borrowed-sun-east.jpg) · east | Listen to Siv’s account of the flooded village to solve the bell sequence. | Veyra |
| [Lumenwild](previews/borrowed-sun-south.jpg) · south | Hunt an Oracle and decide where Pip’s lantern shines. | Orrus |
| [Eclipse Reach](previews/court-eclipse.jpg) · north | Seek Sir Fen and break the core powered by Mordane’s stolen sun. | Razz, the Hollow Sun |

The first three keepers can be helped in any order, even before the coronation. Return after each victory and local task for a blessing. The three boss embers and the Mudwater Crown break Razz’s second shield. His defeat and all three blessings open the northern altar. Its final choice is permanent within the save. Both outcomes allow continued free play.

**The Missing Fleet** is an optional expedition. Search four [outlying camps](previews/borrowed-sun-camp.jpg) for logbooks, then visit Ivo just southeast of the Lantern Mire return point. The sun moth restores three extra mana per second.

## The Fifth Ferry

Ask Ivo in Lantern Mire about **The Fifth Ferry**, or track it from **J**. Follow the brass skiff beyond each village. Offer the requested provisions or three river pearls, then use **E** at the Sun, Reed and Star lamps in the order given by the verse. Read the verse in the journal or choose **Guide me** at the skiff. A mistake resets only the notes. Defeat the crew and its captain, then return to the skiff to recover a memory. Revisit recovered memories from the journal.

Fishing, woodcutting, gathering herbs, cooking, building and taming now have an optional timing bonus. Tap **E** once in the gold band and finish the job for a river pearl and 20 bonus XP. Check your pearls in **I**. Starting the job and letting it finish still earns the regular reward.

After four crossings, choose Harbor or Storm with Ivo. Every third successful combat combo or Warden block heals 20 HP or adds 35 ultimate charge, up to the normal cap. Repeat the voyage for a rotated route, new signals, tougher crews and a chance to switch gifts.

The shared beacon and trade meshes come from `blender/crossing.py`. Sample the six poses with `node blender/exchange-sample.mjs --trades` and inspect them with Blender in background mode using `-P blender/exchange-audit.py -- --trades`. With the local server and Puppeteer configured, run `node test/crossing.mjs` for low graphics and `FULL=1 node test/crossing.mjs` for standard graphics. The test accelerates travel and defeats and checks progress across reloads.

## Dragon starters

On the title screen, choose **Fire** (Cinder, Emberstorm), **Ice** (Rime, Frost lance) or **Dark** (Umbra, Night spiral) before starting or continuing. Each slot remembers its dragon. You can switch elements without losing bond. Older slots with a hatched marsh drake keep a fourth option for the original Cinder.

Open the **Dragon roost** with **O**. Each dragon keeps its own XP, talents and growth. You keep your bond and hero levels when switching companions. Pet with **P** (+8 bond), share a cooked meal with **N** (+22), defeat an enemy (+8), or explore on foot. At 30 bond the dragon can assist in combat. At 100 bond, use **Y** outdoors to ride, **Space** to climb and **C** to descend.

| Size | Level | Height at the start of the stage |
|---|---|---|
| Small | 1–4 | 1 m, about half the ape's height |
| Medium | 5–11 | 3 m |
| Large | 12–99 | 6 m, reaching 9 m at level 21 |

[Compare growth beside the ape](previews/dragons.html#growth). The dragon grows gradually between levels. The scale uses a neutral pose, so the precise height varies as it moves. Vaults temporarily shrink large companions to fit, and a small dragon with full bond takes a larger form while carrying a rider.

Hatching gives 30 XP. Petting gives 20, feeding gives 40, and every 60 m of travel together on foot or in flight gives 15 base XP, rising to 25 at Dragon level 3. Landing a dragon breath earns 12 XP once per attack, and a victory earns 20. Dragon finishing blows also earn the kill reward. Training bonuses can increase these amounts.

| Dragon | Effect on breath, assist, mounted shot and dive strike |
|---|---|
| Fire | Emberstorm burns for 3 seconds. Four ticks each deal about 10% of the hit. New hits refresh the burn. |
| Ice | Frost lance freezes enemies for 2 seconds. Guardians and bosses slow for 1.2 seconds. Follow with Fireburst to shatter. |
| Dark | Night spiral restores 35% of the health taken, rounded to whole points and capped at the player's missing health. |

Aim at a foe and press **L** to attack. The original marsh drake shares Fire's effect.

The two small bars beside your health show dragon health in red and XP toward the next level in teal. Enemy strikes can hit your companion inside their attack zone, or hit both of you while mounted. Dragons start with 60 HP and gain 4 HP per level. They recover after 5 seconds without a hit, regain 45% health from a meal, and heal fully when they level up. At zero health they rest for 7 seconds before attacking again. Feeding ends the rest early. You can still steer and land safely.

[Compare poses, flight and attacks in 3D](previews/dragons.html) with the game server running, or see the [gameplay comparison](previews/dragon-gameplay.jpg). The [Blender builder](blender/starters/build.py) converts the [Meshy sources](blender/starters/source/) into rigged dragons, portraits and three attack meshes.

### Original marsh drake

[Inspect Cinder in 3D](previews/cinder.html) with the game server running. Drag to orbit and scroll to zoom. The [editable rig](blender/dragon/Cinder.blend) and [Blender builder](blender/dragon/cinder.py) include 35 bones, the rider and mouth sockets, a sculpted brow and textured scutes. Run `sh blender/dragon/build.sh --render` to regenerate the model and Cycles studies. The game animates the skeleton in `dragon.js`.

### Concord

Train and equip a dragon ultimate in **K**. Dragon hits fill the meter beside your health. Landing a fighting style ultimate (**Z**) adds 25 charge and starts a five-second Concord window. Cast **6** at full charge during that window to summon a spectral dragon and deal 20% more damage. Each cast follows the target until shortly before impact. A dragon forced to rest during the windup keeps its charge.

Open **O → Concord** to preview the five style pairings for each dragon. Changing the preview leaves your loadout alone. Both dragon ultimate paths keep their unique primary effects. The style that lands **Z** determines the follow-up even if you change styles before pressing **6**. Follow-up strikes do not build charge or repeat the dragon’s primary status effect.

## Dragon flight

Try [Cinder](http://127.0.0.1:4173/?flight=fire), [Rime](http://127.0.0.1:4173/?flight=ice) or [Umbra](http://127.0.0.1:4173/?flight=dark) with the local server running. Free flight starts above Lantern Mire with a grown dragon and leaves your journey slots untouched. Use **Esc** to return to the title.

![Rime above Lantern Mire](previews/dragon-flight.jpg)

* Hold **W** and bank with **A/D**. Drag to steer. **Shift** spends stamina for a burst of speed. Release to glide, or brake to a hover with **S**.
* Hold **C** to dive. Pull up with **Space** to carry your speed into a climb. Hold **C** through touchdown to land, then use **Y** or **R** to dismount.
* Face an enemy and watch for the gold marker. Press **L** or click to fire an elemental shot. **F** commits to a dive strike from at least 4 m up. Without a target you strike the ground ahead.
* In flight **L** gives Fire a wider blast, Ice a faster lance, and Dark a tracking projectile. Press **E** from 2 to 44 m for a special attack. The same move is available on the flight bar.
  * **Cinder Run** burns a line along your heading with five hits spaced 4.7 m apart. Aim down a column of enemies. It recharges in 7 seconds.
  * **Winter Fan** launches five freezing lances from the wings and mouth across the flight path. Aim at the centre of a group. It recharges in 8 seconds.
  * **Soul Harvest** drains up to three enemies within 33 m horizontally, favouring the marked target. It recharges in 9 seconds.
* **G** hides or restores the HUD. Reduced motion in Settings disables camera roll and speed zoom.

The [Blender flight study](blender/flight/Flight.blend) uses the same [pose sampler](dragon-motion.js) as the game. Run `sh blender/flight/review.sh` for the original rig or `sh blender/flight/starters.sh` to inspect the three starter poses. Both scripts leave the source models untouched.

## First steps

1. Gather the blue mushrooms beside the path. Approach the antlered Mosshorn, press **E** to feed it two herbs, then **R** to ride.
2. Cast **1** to mark an enemy. Follow within three seconds with **2** for a bonus fireburst. **3** drains health, **F** dodges, and **Q** eats a cooked meal.
3. Hunt the Rootbound and Mother Silt in either order. The two seals remove Razz’s protection. Free Sage at the abbey, then approach the throne and press **E** to claim the crown. Five repeatable royal hunts open after the coronation.
4. Fish at the skiff east of camp. Feed two fish to the Tideback or cook them at the campfire. The Lantern Owl at Owlwatch eats three cooked meals. Use **I** to switch companions.
5. Cut the cypresses near camp and follow the southern road to Cypress Rise. Build a timber cottage, raise a stone hall and finish the Crown keep. The stages cost 3, 5 and 8 logs respectively before talent discounts. At the keep, use spare logs for wards.

### Living at Cypress Rise

Open **House plans** with **Shift H** or **Home**, or choose Cypress Rise in the travel pack. Track the plot south of Lantern Mire. Walk or fly there, dismount by the board and talk to Nell. The board’s **E** action still builds the next main stage. **Survey grounds** shows the entire estate. Move to resume the normal camera.

- The cottage includes a bed and hearth. Press **E** at the hearth to rest or make the courtyard your return point after loading or defeat. Binding another shrine changes that point.
- Use **Rooms**, **Yard**, **Decor** and **Legacy** for 23 additions. Materials are spent on completion. Move or press Escape to cancel. Store or restore a whole project for free. The original hall, story wings, fence and pergola have fixed sites. The estate studio adds movable rooms, towers, walls and gates.
- Walk through the open front arch. The roof and near walls move out of view. Use **E** by the stove, library, supper table or bed. The stone hall adds space for a dragon den and a game lounge through its side arches. Play fetch, train against targets or repeat the lights in Lantern Echo to earn a pearl.
- The yard can supply herbs, food, honey wards and pearls. Build a smithy to work on equipment or call a grown dragon from the beacon. Recovery timers use in-game time and persist with the save.
- The Crown keep includes the Sun gallery, Sky terrace and two front towers. Stand on the round sun disk inside and press **E** to ride between floors. Walk from either upper floor onto the circular tower decks. Build **Watch spires** after both guardians for the rear pair. The Rootbound, all three seals and the coronation unlock the standards, seal gallery and royal regalia.

#### Construction guild

Use **Home** or **Shift H** for House plans. Select the Construction bar to spend talent points. The **Guild** tab shows your rank, streak record, design count and next unlock.

- A larger project earns more base XP. Saving a new type of catalog piece earns a one-time design bonus. During work, tap **E** once in each of the three gold zones for bonus XP. Three hits extend a streak. Skipping the taps still completes the job.
- Use **+** to queue up to six projects. Missing prerequisite projects go in first. Review the total and shortages under **Queue**. At the board choose **Build in order**. Move or press Escape to pause, then resume from the queue. Each completed project consumes its materials.
- Open **Workshop** at the board or joiner’s bench. Make planks, fittings and glass panes in batches of 1, 3 or 5. Those parts stay at the estate. **Orders** rotates through eight commissions as you level. **Upgrades** improves the kitchen, library, garden, orchard, hives, spring, dragon den and lounge twice each, at levels 5 and 10.
- Choose or change a specialty for free from level 5. Joinery makes two extra planks per batch. Masonry saves a plank per upgrade. Stewardship shortens yard recovery times by 25%. Level 75 activates all three.
- Place the joiner’s bench at level 3, harvest bell at 7, river mill at 10 and celestial globe at 15 under **Shift I → Build**. Use **E** beside them. The bell gathers ready herbs, fruit, honey wards and pearls from the spring. Collect two planks from the mill every two minutes and two pearls from the globe every four minutes. Copies share timers.
- Order payouts double at level 21 and triple at 99. Each batch yields one extra part at 25, two at 50 and three at 99. Level 50 opens two crown commissions.

[Guild](previews/cypress-guild.jpg) · [River mill in game](previews/cypress-mill.jpg) · [Celestial globe](previews/cypress-globe.jpg) · [Blender models](previews/cypress-guild.png) · [Moving a furnished wing](previews/cypress-wing.jpg)

#### Growing a settlement

At Cypress Rise, open **Home → Settlement** or **Shift H → Settlement**. On foot after building the cottage, **Shift I** opens the studio. The same settlement serves all three saved layouts. Storing a workplace pauses the affected job and keeps the worker, produce and progress. A season lasts 16 minutes of game time. **Pass time** advances crops and seasons. Resident shifts, market orders and restocking run only during active play.

1. Place a **Rose cottage**, **Raised crop bed** and **River market stall** under **Build**. The cottage houses two residents, a Highgarden manor houses three and a velvet four-poster adds one place. Up to six residents can move in. Welcome the first for two meals and ten Mudmarks. Give them the Grower job and supply the granary.
2. Use **E** by a raised bed or open **Farm**. Till the soil, plant for one herb, water, then return when ripe. Herb beds support two extra plots up to eight total. Plant in season for faster crops. Compost or the right season adds one crop per harvest. Combine both for one extra prize produce. Farming unlocks fireberries at rank 2 and moon lotus at rank 4. Rank 5 adds barley and flax yield. Higher ranks reduce growing time. A loaf provides two rations.
3. Choose **Residents** to assign jobs and collect the treasury. Every two minutes, each active worker needs one ration. A grower supplies two rations each shift and one barley every fourth shift. Start with a grower and merchant for steady income. Each fed worker pays one Mudmark every two shifts, and merchants add two per shift plus exports. Check the granary forecast before adding another worker. Work pauses if there are too few rations for everyone. Use **Hall** to host a gathering at the tea service, trestle or supper table. An exhibit on a star cup reliquary increases renown gains.
4. Open **Stores** for the field guide. A chest or strongbox lets you transfer carried supplies. Mine the copper spikes either side of the road north of the plot, and look for violet geodes beyond the village. Cut trees, fish and gather herbs for additional materials. The tool for each activity takes effect automatically. Rare regional finds include ember salt in the west, frost quartz in the east, heartwood in the south and eclipse dust in the north.
5. **Craft** connects six trades across 37 recipes. Place the desk, loom, alembic, enchanting stone and fireplace under **Furnish**, and the foundry under **Build**. Existing workstations can substitute for several of these. Make iron bars and carved hafts for tools, then combine crop products with field materials to develop advanced recipes. Multi-item recipes earn a bonus unit every six batches at rank 3 and every four at rank 6. Progress is saved per product.
6. **Equipment** works on the weapon or outfit you are wearing. Reforging or enchanting binds the item. Its material, rune and upgrade rank stay on the same inventory instance through swaps and banking. Study the unique blueprints at a bookcase or library. A smithy can turn an enchanted, reforged +3 item into Dawnbreaker or the Mantle of dusk.
7. Choose **Trade** at home or **Trade goods** at a River Guild merchant. Each of five markets has its own prices, stock and changing orders. A stall lets you open permanent caravan routes. Select an export for assigned merchants to sell once per shift when the local price reaches the minimum. Shipments draw from estate stores and pay into the treasury. Routes give access to market orders. Their value comes from trading and shipping goods. Watch for high demand before buying stock to resell.
8. The **Dragon roost platform** supports a grown dragon via **E**. The runtime exposes each placed platform through `estate.keep.roosts` with its layout key, world position, yaw, clearance and approach point.

[Settlement in game](previews/settlers-rise.jpg) · [Growing barley](previews/settlers-garden.jpg) · [Residents](previews/settlers-residents.jpg) · [Blender kit](previews/settlers-kit.png)

Rebuild the new kit with `blender/cypress/settlers.py` in a separate background Blender process, then use the existing `blender/regalia/pack.cjs` pipeline. Only the packed GLB loads in game. Use `node tools/settlement-seasons.mjs` to compare eight seasons of earnings, `node --test test/settlement*.test.js` for regression checks and `node test/settlers.mjs` for an isolated browser playthrough. Set `QA_SHOTS=previews` for optional stills.

#### Building and decorating the castle

On foot at your plot, press **Shift I** or choose **Decorate** in House plans. The cottage unlocks 35 reusable furnishings, including ten under **Furnish → Palace**. Choose one to place it, or select an existing furnishing in the scene or under **My items**. You can add 145 copies across the estate. Unlocking new rooms and their original furniture leaves that allowance intact. Purchased workstations move with their interactions and can only be placed once.

- **Finishes** changes walls, roof shape and tiles, window shape and glass, flooring and metalwork across the estate. Pick an estate palette or a solar, lunar or thorn crest above the entrance. **Style room** gives one movable wing its own finishes. **Match estate again** removes that override. Choose **Original finishes** to restore the old look without changing placements. **Exterior** previews the roofline. **Plan** exposes rooms and outlines the 38 × 26 m plot.
- **Build → Rooms** offers thirteen movable structures including the banquet hall, cloister junction, star pavilion and clock tower. The clock follows the world clock. Its sun lift leads to an open lookout. Drag anywhere clear on the plot, or use **West wing** or **East wing** to line up the arches. If the lounge or dragon den occupies that side, store it in House plans first. If a later project needs the same ground, check **Stored** for displaced pieces. Moving or rotating a room or tower carries its ground-floor furniture. Select **Contents** to switch to **Shell only** and leave the furniture behind. Copying a room makes an empty shell.
- Select a room and choose **Connect**. Pick an opening and hover over the new room to preview it. Click to join the arches. A cloister has four exits for turns and branches. Aligned doorways gain stone thresholds. Each wing remains independently movable.
- **Room sets** previews a royal suite, feast hall, scriptorium, stargazer’s study, apothecary, recital room or guardroom. Choose a set to place the pieces together. Each remains editable. Use **Undo** to remove the set in one step. The banquet hall accommodates all seven sets individually. Smaller rooms and towers show only the sets that fit as available. The cloister reserves its floor for circulation.
- **Build → Walls** includes a walk-through twin gatehouse, sentry bastion and marble balustrade. **Garden** adds an animated fountain, wisteria arbor, cypress urns, peonies, lamps and inlaid paths. Choose **Repeat row** on compatible pieces, set the number of extra copies and hover over a direction to preview the whole line. The direction rotates with the first piece. Each piece still counts toward the estate limit.
- **Saved layouts** keeps three sets of placements and finishes. Choose **Store**, **Replace** or **Load**, then **Save layout** to commit. Undo and Cancel also apply to the slots. Loading a plan preserves your purchases, supplies, upgrades and story progress.
- Walk inside a custom tower and press **E** at the sun disk to visit its lookout. Ride down before editing. Use **Furnish** for the ground rooms. The Astral tower has a middle gallery and upper observatory. Tower decks are for sightseeing.
- Shape the yard with wall sections, a moon gate, paving, sun medallions, rose hedges, blossom trees and lily pools. Each new piece shares the 145-copy allowance. Keep the main approach clear.
- Drag to move, use arrow keys to nudge, and press **R** to turn by 15°. Use the sliders for single degrees and height. **Q** turns to the next quarter turn. **Snap** switches to a half-metre grid and aligns nearby arches, foundation edges and bridge ends. Drag empty space to pan, scroll to zoom and use **Plan** for a view from above.
- **Move floor** carries a selected piece between levels. Store a built item and restore it under **Stored**, or remove an extra copy. Red marks show a blocked position. Keep doors and the sun disk clear.
- Undo with **Ctrl/Cmd Z** and redo with **Ctrl/Cmd Shift Z**. **Save layout** commits all floors together. **Cancel** or Escape discards the session.

[Palace and courtyard](previews/cypress-palace.jpg) · [Connect a wing](previews/cypress-connect.jpg) · [Room sets](previews/cypress-room-sets.jpg) · [Feast hall](previews/cypress-feast.jpg) · [Courtyard fountain](previews/cypress-cascade.jpg) · [Blender models](previews/cypress-courts.png)

[Finishes](previews/cypress-finishes.jpg) · [Moving a spire](previews/cypress-plan.jpg) · [Basalt keep](previews/cypress-basalt.jpg) · [Lookout](previews/cypress-spire.jpg) · [Dragon flyover](previews/cypress-flyover.jpg) · [Blender kit](previews/cypress-masonry.png)

[Furnishings](previews/cypress-editor.jpg) · [Sun gallery](previews/cypress-gallery.jpg) · [Sky terrace](previews/cypress-terrace.jpg) · [East watchtower](previews/cypress-watchtower.jpg) · [Guardian and brocade](previews/cypress-heirlooms.png)

The palace kit comes from `blender/cypress/courts.py`. It produces `PalaceCourts.blend`, `art/home/courts.glb` and 26 catalog portraits. The game uses the packed `art/stream/home-courts.glb`. After changing the source GLB, include it in the normal `blender/regalia/pack.cjs` rebuild so its paint attributes match the other packed home assets.

The editable Blender scenes and generators live in `blender/cypress/`. Run `build.py`, `atelier.py`, `heirlooms.py`, `masonry.py` and `guild.py` separately in Blender background mode to export construction meshes, furnishings, two textured pieces, modular architecture, scaffolding and guild stations to `art/home/`. The original construction mesh UVs encode per-piece build order. The source files in `blender/cypress/heirlooms/` allow offline rebuilds. The guardian uses Meshy preview `01a2ae95-84b0-7040-8ec2-ae644b9ab73a` and textured model `01a2ae97-5879-7676-b8fb-a25ff0fc55bd`. The brocade uses Higgsfield artwork `df8c7fa2-8d0d-41c1-abdc-c1e51a9449ac` mapped onto draped cloth.

Run `node --test test/homestead.test.js test/castle-layout.test.js test/architecture.test.js test/construction.test.js test/court-plans.test.js` for save migration, purchases, placement, deck boundaries and asset coverage. With the server and Puppeteer configured, run `node test/cypress.mjs` to build all 23 projects in a disposable save, play fetch, ride the lifts, move furniture, attach a room, change finishes, fill an order, improve the garden and restore a layout after reloading.

[Timber cottage](previews/cypress-Timber-cottage.jpg) · [Stone hall](previews/cypress-Stone-hall.jpg) · [Crown keep](previews/cypress-Crown-keep.jpg) · [Full grounds](previews/cypress-rise.jpg) · [Hall](previews/cypress-hall.jpg) · [Dragon den](previews/cypress-den.jpg) · [Catalog](previews/cypress-catalog.jpg)

| Action | Controls |
| --- | --- |
| Move, sprint, jump | WASD, Shift, Space |
| Aim, orbit and zoom | Drag or arrow keys, scroll wheel |
| Arc bolt, fireburst, siphon | Click or hold 1, 2, 3 |
| Glacial Lock and Stormcall | 4, 5 |
| Lock or release target | T or tap right-click |
| Shoulder aim on foot | Hold right-click or C |
| Toggle HUD | Backquote |
| Dodge, parry and eat | F, X, Q |
| Quest journal and fast travel | J |
| Interact or cancel work | E, Escape or move |
| House plans and yard | Shift H or Home |
| Decorate on your plot | Shift I |
| Ride the Crown keep lift | E on the sun disk |
| Rest at home | G |
| Summon or dismount | R |
| Pet your dragon or share a meal | P, N |
| Dragon attack or ride | L, Y |
| Ascend or descend on the owl or dragon | Space, C |
| Atlas and waypoint | M, click the map |
| Skills, pack, armory and help | K, I, U, H |
| Cycle weapon or outfit | [ or ], hold Shift for outfits |
| Toggle sound | V |
| Close menu, cancel, unlock or pause | Esc |

## Fighting styles

Press **B** to cycle styles or **Shift + B** to go back. Use **K → Fighting styles** to inspect and equip a style, check its combos and spend talent points. Click or hold **1** for the basic attack. Use **2–5** for techniques and **Z** at full charge. The meter fills on contact, including successful Warden counters. Each style retains its own meter and cooldowns when switching. Teleporting, respawning or loading a save clears temporary combat state.

| Style | Try this sequence | Ultimate |
| --- | --- | --- |
| Staff | **2 → 1 → 1 → 3** closes the gap and doubles the sweep. A third light hit also triggers a spin. | Hundredfold |
| Elements | **1 → 3 → 4** soaks, freezes and shatters. Use **1 → 2** against a crowd to spread lightning. | Worldsplitter |
| Warden | Catch a blow with **2** or parry with **X**. Use **3** for triple damage or **4** for double healing within three seconds. | Cathedral |
| Sky | **2 → 1 → 3 → 4** launches, extends airtime and spends air hits on a dive. | Heavenfall |
| Arcane | **1 → 2 → 3 → 5** marks, detonates, siphons and releases empowered lightning. | Astral Crown |

### Branching finishers

Land the two opening hits in order, then pick one of the highlighted keys. Each step gives you 2.4 seconds. The narrow bar above each key shows the time left. Taking damage, changing styles or travelling breaks the sequence. Standard attacks and the original chains still work.

| Style | Opening | First choice | Second choice |
|---|---|---|---|
| Arcane | **1 → 4** | **2** Starfire adds 25% to Fireburst, including shatters. | **3** Moonwell restores 18 extra mana and halves the remaining Glacial Lock cooldown. |
| Staff | **2 → 1** | **4** Iron Root boosts the slam and primes Thresh on **3**. | **5** Scissor Cut hits 25% harder and restores 8 stamina per strike. |
| Elements | **1 → 2** | **3** Stormglass freezes dry foes and refreshes Forked Sky. | **5** Fulgurite widens Fault Line to 6 m and adds 30% damage. |
| Warden | **Block or X parry → 3** | **1** Mercy heals 15 HP on hit. | **5** Belfry extends Toll to 8 m and grants 1.6 seconds of guard. |
| Sky | **2 → 1**, airborne | **4** Osprey expands the dive to 8 m and refreshes Updraft. | **5** Tailspin adds 30% damage and lifts you again on the second hit. |

[Watch the five styles in combat](previews/combo-finishers.mp4). This silent in-game capture uses an extra-health guardian with scripted attacks and replaces the HUD with input captions. The preview is separate from the game load.

Run `node test/links.mjs` and `FULL=1 node test/links.mjs` with the local server and Puppeteer configuration below. Rebuild the five instanced ornaments with Blender in background mode using `-P blender/finishers.py`. To inspect the ten contact poses, run `node blender/exchange-sample.mjs --links` and then Blender with `-P blender/exchange-audit.py -- --links`.

All five kits are immediately playable. Each [fighting style](previews/nocturne-staff.jpg) has 20 talents. Arcane shares Magic XP and talents. A landed technique earns 15 base XP, or 24 on a combo bonus or counter. Each action earns XP once, even when a sweep connects several times. Finishing blows award additional XP to the attacking discipline. The first six XP steps and existing purchases carry over.

| Style | Level 3 follow-up | Effect |
| --- | --- | --- |
| Arcane | Starshower | Restore 8 mana with a falling star |
| Staff | Reed Quake | Recover 12 stamina with a shockwave |
| Elements | Hailburst | Freeze enemies for 1.2 seconds |
| Warden | Dawn Ward | Heal 10 HP in a burst of light |
| Sky | Thunderwing | Restore 6 stamina with a lightning strike |

These follow-ups, called echoes, trigger automatically every third landed attack. At level 7, completing a named combo immediately triggers a 50% stronger echo. At level 12, each hit or counter that builds charge adds four more points. Level 21 expands echo radius by two meters. At level 99 an echo fires every second landed attack.

The two outer hexagons on the bottom row of each combat tree are alternate ultimates. Learning one equips it. You can learn both, then select one or restore your original style ultimate for free. Each dragon keeps its choice when you switch companions. Direct dragon hits build 25% charge per target, with bonuses from advanced talents. Use **6** or click the button beside the dragon bars at full charge. Use **Z** for the active fighting style.

| Tree | Left path | Right path |
| --- | --- | --- |
| Arcane | Sun Burial punishes marked foes | Moon Prison freezes and restores mana |
| Staff | Reed Cyclone sweeps and restores stamina | Quake Bell ends with a crushing slam |
| Elements | White Squall soaks and freezes | Caldera burns survivors |
| Warden | Last Judgment rewards a primed counter | Mercy Gate heals and guards |
| Sky | Raptor Dive spends air hits | Storm Choir refreshes your techniques |
| Fire | Ashen Sun extends burn | Phoenix Song heals both companions |
| Ice | Glass Avalanche shatters frozen enemies | Winter Palace shields the rider |
| Dark | Devour Light deals extra damage to wounded targets | Midnight Pact refills mana and stamina |

Run `node test/ultimates.mjs` with the browser test setup below to check all 16 alternate ultimates.

The [gameplay reel](previews/fighting-styles.mp4) shows trained characters with full meters against an isolated high-health guardian. The captions replace the HUD for this recording. To regenerate the spell meshes, run Blender in background mode from the project root with `--factory-startup --python blender/combat_forms.py`. The script exports `art/combat-forms.glb`. Run `node test/styles.mjs` with the same setup as the playthrough test for combat, menu and save checks.

### Hit reactions and chaining

The [combat exchange reel](previews/combat-exchanges.mp4) shows all five trained styles against isolated enemies moved to the same clearing with extra health. It was recorded at 30 fps with captions and the HUD hidden.

- Press the next move up to 260 ms early. The outlined slot shows what is queued. Landing a blow lets you chain during follow-through. Missing requires full recovery. **F** and **X** cancel ordinary techniques and clear the queue.
- A streak starts displaying at two hits. It counts damage actually taken by enemies and ends after 2.2 seconds without a hit, on taking damage, or on travel or respawn. The Arcane Stormcall meter has its own timer.
- Repeated blows can stagger ordinary foes. Bell Breaker, Toll and Fault Line force a stagger when the enemy is susceptible. Enemies resist another stagger for 1.6 seconds after recovering. Guardians and bosses retain their attack warnings.
- Basic attacks earn less ultimate charge than other techniques. Combos and timed defenses earn extra. Ultimate protection ends 100 ms after the last strike. From the second through sixth talent, each additional Staff, Elements, Warden or Sky talent adds 10% of base technique damage and 4% of base ultimate damage.

Run `node test/exchanges.mjs` using the browser test setup below to compare 12-second rotations and check input timing at 30 and 60 simulated fps. The damage comparison uses one stationary target with no misses and a successful block for each Stillwater. Run `node blender/exchange-sample.mjs`, then Blender with `--background --factory-startup --python blender/exchange-audit.py` to inspect seven runtime Staff poses on the original rig.

## Spell combat

Open **K → Magic** to see current damage, costs and cooldowns. The [combat preview](previews/magic-combat.mp4) demonstrates the five moves with the six original Magic talents, a hidden HUD and extra health on the practice target.

- **1 → 2** marks and detonates for 50% extra Fireburst damage. Spark extends the mark from three to five seconds.
- **4 → 2** breaks Glacial Lock for double Fireburst damage. A shatter takes priority over a mark and consumes both. Guardians and bosses slow instead of freezing.
- **3** restores up to 24 health. Still Mind also restores 10 mana on hit, in addition to reducing spell costs.
- **5** chains lightning through up to three enemies. Land three spells with keys 1–4 to empower it for up to five targets and 80% extra damage. Each hit refreshes the 3.3-second timer. Taking damage breaks the chain. Starfall adds a delayed strike where the first target stood.

Witchfire cuts 1.5 seconds from Fireburst’s remaining cooldown on detonation or shatter. Spellstorm grants a second charge on the same reactions, so **4 → 2 → 5** can trigger Starfall. A single blast earns these bonuses once, regardless of how many enemies it hits. Quickdraw speeds up cooldown recovery and Magic XP gain.

With the server and browser test dependencies below, run `node test/magic.mjs` to check the spellbook and cast sequence in an isolated profile.

### Skill atlas and Dragon Roost

Press **Esc** for the [journey menu](previews/nocturne-pause.jpg) and **K** for the [skill atlas](previews/skill-route-magic.jpg). The atlas tracks 300 talents across 15 trees. These cover five fighting styles, three dragon bloodlines, Vitality and six trades. Select a hexagon to inspect its effect and trace its prerequisites. Gold lines show the proposed route. Green links connect learned skills, a plus marks a purchasable skill and a check marks a learned one. Nodes with ∧ require both parents. The filled diamond marks your equipped ultimate. Use the arrow keys from a selected node and press Enter to learn or equip it. Preview other dragons in the Dragon tab, then switch at the title screen to train them.

Press **O** or open **Dragon** in any journal tab to visit the [Dragon Roost](previews/dragon-roost.jpg). Bond unlocks automatic combat assistance at 30 and riding at 100. Switch combat assist off to keep manual control of breath with **L**. Your companion earns Dragon XP for hatching, care, travel, breath hits and victories. Older saves get a one-time Dragon XP credit based on bond. Choose **Train talents** to improve breath damage, accelerate bonding, heal when petting or shorten the breath cooldown.

Run `node test/progression.mjs` for fresh-save training, refunds, combat unlocks and reload checks in a disposable Chrome profile. Run `node test/journal.mjs` with the same local browser setup as the other menu tests to verify care, saving, training and responsive layouts.

**Plan a build.** Select a branch title or a hexagon to see the shortest route, its point cost and any XP still needed. Train the whole route at once or purchase individual talents. **Reset · Free** asks once before returning that tree’s points and unequipping its specialization. Your XP, levels and level rewards stay intact. Retraining removes any bonus tied to the refunded talents.

**Branch arts.** Open Skills with K and select a move under any branch title. Spend two points on the foundation and the first node in a lane to learn the art as early as level 3. Use 8 for your fighting style and 9 for one shared field art from Vitality, a trade or your active dragon. Each style remembers its own binding. Resetting a tree removes access until you train it again. Switching bindings does not reset cooldowns.

At level 5 an art gains its second effect and the style slot changes your regular combat echoes. Level 10 widens the attack and adds a final hit at 60% power. Try Fishing's Harpoon (9) followed by Storm Relay (8) in Elements. The wet target takes double damage from both the volley and the equipped style's level 5 echo. For a defensive build try Mirror Shield in Warden with Cooking's Herbal Broth.

Run `node test/branch-arts.mjs` against the local server with Chrome to verify all 45 arts at levels 3, 5 and 10. Use `LOW=0 LEVELS=10 PLATES=art/branch-arts node test/branch-arts.mjs` to regenerate the stills. Run Blender in background mode with `--python blender/branch-insignia.py` from the root to rebuild the field art emblems. The exchange sampler and audit both accept `--branches` for the 14 pose families.

**Paired attacks.** Land one of the two moves, then start its partner within three seconds and connect with the same foe. Either order works. The available button lights up with the combo name. Open K to see which moves pair together.

| Build | Style · 8 | Field · 9 | Combo payoff |
| --- | --- | --- | --- |
| Stormcaller | Storm Relay | Harpoon | Lightning Net jumps to two nearby foes. Lead with Harpoon for wet damage. |
| Blood Ape | Reed Dance | Redline | Crimson Harvest hits harder at low health. Use 1 or 3 within three seconds to heal. |
| Iron Guardian | Mirror Shield | Palisade | Bastion Reversal reflects a blocked attack. Follow with 3 for Riposte. |
| Sky Reaper | Talon Drop | Marsh Stampede | Raptor Dive refreshes 4. Land it through an attack to evade damage. |
| Shadow Wizard | Lunar Tether | Eclipse Flare | Nightfall restores dragon health and marks a survivor for 2. |

Frontier bosses finish an attack they have already signaled before changing phase. Against intact guard, damage above 90 per hit is reduced by 45% on the excess portion. Use an exposure or guard break to land a full-strength critical hit.

See the [Chrome boss report](previews/build-bosses/README.md). With the local server and Chrome set up, run `LEVELS=3,5,10 LOW=0 node test/build-bosses.mjs` and repeat with `LOW=1`. For slower inputs use `PAUSE=.24` and optionally `EVADE=1`. The script accepts `REPORT` for a JSON filename and `QA_SHOTS` for a stills directory. Rebuild the five effects in Blender with `blender/paired-arts.py`. The exchange sampler and Blender audit both take `--pairs` for the combo pose checks.

**Central mastery.** Each foundation opens three branches. The gold and rose paths lead to signature abilities. The teal branch forks in two and rejoins at a free mastery node. With six points you can complete it as early as level 7. A mastered fighting style gains 8 more ultimate charge per echo. Dragon mastery cuts the breath cooldown by 0.75 seconds. Vitality mastery restores 6 health per parry. A mastered trade earns 20 more base XP on perfect work.

Use `node --run test` for the Node suite. Browser tests run separately. `node test/skill-plates.mjs` renders the still illustrations for the atlas in a disposable Chrome profile from the local game, using the same PORT and PUPPETEER_CORE settings as the browser tests.

| Goal | Skills including Magic | Staff, Elements, Warden or Sky |
| --- | ---: | ---: |
| Level 2 · First point | 50 XP | 45 XP |
| Level 3 · First automatic perk | 125 XP | 110 XP |
| Level 5 · Four points for a signature | 350 XP | 320 XP |
| Level 8 · Both signatures with seven points | 843 XP | 843 XP |
| Level 21 · All 20 talents | 3,914 XP | 3,914 XP |
| Level 99 · Mastery | 94,783 XP | 94,783 XP |

**Train through play.** Gathering, cooking, construction, riding, dragon care and fighting train their own skills. Perfect jobs earn extra supplies, and well-timed dodges and parries build Vitality. Expand **All milestones** to see the rewards for your selected skill. XP gains grow after level 7. After 21, power keeps growing at a slower pace. Levels 25, 50, 75 and 99 each add 5% to the speed bonus for that skill or to cooldown recovery for weapon styles.

The [winged crest](previews/mudtopia-level-up.jpg) below the minimap shows hero level, starting at one and increasing with each skill level. Weapon style levels also count toward hero level. The atlas total adds the current levels of the 13 active disciplines, counting Magic once. Hero level also keeps progress from resting dragons. Click the XP bar to train the most recently advanced skill or style. Reduce motion keeps the progress text and skips the particle effects.

Run `blender --background --factory-startup --python blender/ascension.py` to bake the crest. Run `node test/ascension.mjs` with the same browser setup as the menu tests to check previews, comparison, quick changes, saved gear, XP and ranks.

The first slot uses `openape.mudtopia.1`. Inventory, skills, talents, home, mount unlocks, selected mount, guardian seals, crown and hunts persist. Regional bosses, logbooks, quest choices, unlocked passages and your selected return point also persist. Reloading returns you there, or to Lantern Mire by default. Position, transient combat state and ordinary spawn timers reset. There is no account or cloud sync.

## Art and performance

See the [weapon finishes](previews/weapon-finishes.jpg), [small props](previews/prop-finishes.jpg) and [Cinderhook in play](previews/marsh-detail-game.jpg). The [Blender script](blender/marsh_detail.py) generates a 384 × 384 relief texture and the near-view marsh flower. Rebuild both from the project root with `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/marsh_detail.py`.

[Surface detail](art/world/detail.js) layers grain over the original materials and shares one refined geometry per prop mesh. Small props switch to that geometry within 8 m and switch back beyond 10 m. [Blade profiles](art/armory/fluting.js) keep sharp bevels across each section while smoothing the curves along the blade. Performance graphics skip the prop subdivisions, close flower and lily meshes, and 2048² weapon patina. Run `node --test test/detail.test.js test/armory.test.js` to check the geometry, asset sizes and weapon budgets.

[The Blender scene](blender/Mudtopia.blend) contains the editable modular kit, linked abbey layout, procedural marsh stage, camera, lighting and bounded fog. [The Cycles render](blender/Abbey.png) is the environment study. [The GLB](art/ruins/Abbey.glb) contains the linked architectural layout. Three.js creates its terrain, trees, reflections, atmosphere, interactions, characters and effects at runtime. The Blender camera and web camera are distinct.

The web scene batches the masonry into ten instanced meshes. Terrain tiles change resolution with distance. Foliage uses spatial bins, and the water refreshes its planar reflection at a reduced cadence. Regional weights drive the sky, fog, hemisphere lighting, embers, snow, aurora and spores. Full graphics uses a half-float scene buffer, reduced-resolution bloom and light shafts when supported. The outer landmarks and arenas are assembled in Three.js with geometry from the abbey kit and new procedural elements. Blender uses a 15° sun and a bounded Principled Volume with density 0.006 and anisotropy 0.55.

- `blender/manifest.json` records triangle counts and linked mesh totals. Kit anchors use a 2 m grid with unit scale.
- Each of the two 2048² atlases has an albedo, a mask image and a tangent-space normal image. R stores crevice AO, G roughness, B moss in the mask images. The GLB carries the combined stone color with the AO and moss already baked in, plus glTF roughness and normal maps. The live material uses local height, upward normals, 0.9 m ambient occlusion and three scales of grain.
- `sh blender/build.sh --render` rebuilds the blend, textures, GLB and render with the local Blender 5.3 executable. This regenerates the outputs, so save manual edits separately. Use `--reuse` only when the original geometry, UVs and materials are unchanged. Use `--uv` for a quick check of all islands within each atlas.
- `/Applications/Blender.app/Contents/MacOS/Blender -b blender/Mudtopia.blend --disable-autoexec --python-exit-code 1 -P blender/audit.py` validates the saved project.

## Verification

Run `node --test test/calendar.test.js` for the clock, weather transitions and regional precipitation checks. With the local Chrome setup below, run `node test/weather.mjs` and `QA_LOW=1 node test/weather.mjs` to check the clock, lighting, village streets, precipitation and vault shelter in each renderer. Set `QA_SHOTS` or `QA_REEL` to existing directories for screenshots or a silent time-lapse. The capture uses a temporary Chrome profile and advances the sky between staged camera positions.

With the server running and Puppeteer configured, run `node test/autoplay.mjs` for the separate title-screen run and `node test/autoplay-slot.mjs` for the pause menu, manual takeover, saved progress and royal hunts. Both use disposable Chrome profiles.

Run `node --test test/settlements.test.js` for village, patrol and dungeon checks. To inspect the gameplay poses in Blender, run the following commands from the project root.

```sh
RESIDENT_POSES=/private/tmp/settlement-audit.json node --test test/settlements.test.js
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python blender/resident-audit.py -- /private/tmp/settlement-audit.json
```

The Blender sources for the [wayhouse](previews/village-wayhouse.png), workbench, [dungeon kit](previews/underkeep-kit.png) and [four hanging sculptures](previews/vault-votives.png) are `blender/village.py`, `blender/resident-workbench.py`, `blender/vaults.py` and `blender/vault_icons.py`. These previews are Blender renders.

With the server running and Puppeteer configured as below, run `node test/villages.mjs` and `QA_LOW=1 node test/villages.mjs`. The isolated Chrome test visits all four villages, follows local rumours, checks the map and locked gates, fights eight sentinels and four wardens, then reloads to verify the relics. It moves the player between test locations and uses the normal controls for combat and interactions. Set `QA_SHOTS` to an existing directory to save gameplay captures. The reported frame intervals are short headless samples at 1440 × 900. Draw counts include all render passes.

Run `node --test test/kit.test.js` for the mesh, rig, animation and texture checks. With the server running, `node test/e2e.mjs` uses an isolated Chrome profile. Install puppeteer-core for this optional test or provide `PUPPETEER_CORE` as its absolute JS entry point. Set `CHROME_PATH` if Chrome is outside the normal macOS location. The test advances simulation time, moves between sites, exercises all story gates and five hunts, and checks the reloaded save. A final independent check adds XP to click every talent. Set `QA_COMBAT=1` for the four new arena fights. Run `node test/story.mjs` to check a legacy save, alternative dialogue branches, both endings, all four logbooks and checkpoint travel. Run `node test/magic.mjs` for spell reactions. Run `node test/menus.mjs` for the title, settings, save isolation and menu navigation. Run `node test/loading.mjs` for the loading slideshow, automatic entry, browsing and reduced motion. Gameplay tests use response overrides for travel, setup and accelerated encounters. There are no test controls in the shipped game.

## Sources and scope

The 89-joint ape and deltoid controls come from the local Crown & Current work in Mudwater AfterDark. The staff, enemies, throne, props, sky, spell sheets, mounts and vegetation sources come from the local Royal and Trailer/mon Swamp Dock builds. The abbey kit, terrain, additional trees, cloth, mount articulation, combat, progression, interface and procedural foley were built or adapted for OpenApe. Original projects remain separate. Three.js r187 and its add-ons are in vendor with their license. Cinzel and Inter licenses are beside the fonts.

The solo campaign and online rooms have separate progress. The house uses a fixed plot with three upgrade tiers. The crown quest is short, companion faces retain their stylized source look, and camera or fabric clipping can occur near dense scenery. Free placement of individual building parts, touch support, and streaming between distant regions are future work.

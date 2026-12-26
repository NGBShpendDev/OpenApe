# The Broken Choir

Press **Shift M** on foot to find the five bells and the current world hunt. At a bell, use **E** to enter. The first bell stands a few steps southwest of the Lantern Mire starting point, at **−3, 16**. Additional bell gates connect the four original mainland vaults to their regional halls. The existing story, guardians and crown quests retain their own progress.

![Blender cast](cast.png)

| Region | Creature | Keeper | Prepare | First clear |
| --- | --- | --- | --- | --- |
| Ashen Caldera | Cinder pincer | [Odrik](keeper0.jpg) | Ice, avoid fire | Molten clasp improves heavy attacks |
| Frostveil | Glasswing | [Ysra](keeper1.jpg) | Fire, avoid ice | Glass feather restores mana on parry |
| Lumenwild | Orchard hart | [Bramblecrown](keeper2.jpg) | Storm, avoid drain | Heartwood tine heals on guard breaks |
| Eclipse Reach | Vesper eye | [Velis](keeper3.jpg) | Drain, avoid storm | Midnight lens improves weakness damage |
| Lantern Mire | Bellmouth | [Old Toll](keeper4.jpg) | Fire, avoid bolt | Reed whistle restores mana on kills |

## Exploration and mastery

The first two bells occupy opposite galleries. Follow the three notes on the quest card. A wrong note resets the sequence and arms the floor traps. Raise the shortcut from the far side of the nave. Check both side walls for a glint and look for the spring. The hidden champion awards three shards.

A heavy blow or a weakness hit strips three armour points. A repeated attack can trigger a brace and counter. Step behind the guard or vary your approach. Elite modifiers can provide plating, another attack lane, life drain or faster casts. Ordinary Choir enemies award a shard and elites award two plus 42 Mudmarks. Spend two at a surface bell to call a wandering keeper between timed hunts.

A victory unlocks that keeper’s rematch, deeper dungeon runs and four-wave survival. Depth is shared. Each rank adds 24% base health and 12% base attack power to the original values. Attack speed increases by 4.5% per rank up to 36%. The seal order, secret side and curse rotate. Gilded Cadence gives finishers 8% extra damage. The Crown of Endurance cuts incoming enemy strikes by 6%. Wins, relics, secrets, shards and depth persist. Live encounters, patrol territory, puzzle state and hunt timers reset on reload.

## Gameplay captures

![Entry gallery](gallery.jpg)

[Odrik's pouring iron](phase0.jpg) · [Ysra's glacial iris](phase1.jpg) · [Bramblecrown's grafting knife](phase2.jpg) · [Velis's blind meridian](phase3.jpg) · [Old Toll's undertow](phase4.jpg)

## Build and verification

[Blender source](../../blender/resonance/build.py) generates a 1.87 MB [GLB](../../art/resonance/choir.glb) with 28,110 triangles across the entire kit. Each model has six articulated rigid parts, with idle, walk, attack, special, hit and death segments. These are transform animations on rigid pieces. Each family shares a mesh set with its enhanced keeper. The arena, trap, gate, crown and five skyline motifs share vertex-painted geometry. Run the following from the project root.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/resonance/build.py
node --test test/resonance.test.js
node serve.js
```

With Chrome and Puppeteer Core available, run `node test/choir.mjs` and `QA_LOW=1 node test/choir.mjs`. Set `PORT`, `CHROME_PATH` and `PUPPETEER_CORE` as needed. The [encounter run](encounters.txt) uses an isolated profile, scripted movement, invulnerability, phase targeting and boosted finishing damage. It checks transitions, interaction, saved rewards, gate collision, rematch scaling, survival, world hunts, fourth-phase entry and cleanup. Difficulty and completion times still need normal player runs.

The uncapped Apple M5 benchmark recorded 95th-percentile frame intervals of 14.2 / 16.7 / 24.6 ms in [standard mode](standard.txt) and 8.7 / 13.7 / 9.9 ms in [performance mode](low.txt) on the village, battle and flight routes respectively. The 60 FPS budget is 16.67 ms. First-use stalls still occur. Concurrent project changes and system load affect these results.

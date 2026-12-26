# Dragon sanctuary

[Legendary Rime in flight](preview.jpg) uses the Aurora markings, Stag horns, Star steel armor and Obsidian scales. Open **O → Growth, bond & outfitting** to check the active companion. The Dragon den at Cypress Rise lists previously chosen companions, including the original marsh drake when owned.

## Rig and art

Run from the game root with Blender 5.3.1.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/sanctum/forge.py
```

The script writes only `art/dragon/sanctum.glb`. Ten reusable meshes use local X across the body, Y forward and Z up. The export intentionally skips Y-up conversion because the parent bones already provide it. Barding UVs carry the gold plate engraving. The script then loads each existing rig into a disposable scene to check vertex weights and pose deformation. The runtime attaches equipment to Skull, Neck, Rider and Carpus without changing bind poses or hero grip anchors.

## Progression

The journey keeps its existing bond, skills and stable. Each entry under `dragonLives` records a dragon's relationships, cosmetic choices, care timers and ultimate history. A dragon grows at levels 1, 3, 5, 12, 21 and 35. Mounting still requires 100 bond. A favorite meal for Cinder, fish for Rime or herbs for Umbra improves all three relationship traits. Care cooldowns use world time. The world pauses while the den is open.

At 20 trust a rider can use B to lift a small enemy while flying at 2–7 m. Use X with A or D to evade, with a full roll from 6 m when motion is enabled. Hold Z and steer to strafe. Connect two different attacks in six seconds and land a dive strike with F before the chain expires. Circle through rising gold motes at speed for thermal lift.

Each landed ultimate advances its dragon's mastery once. Echoes improve at 3, 9 and 18 hits. Every third landed Concord can trigger an Ascendant echo at Legendary with at least 9 hits and 60 of each relationship trait. Echoes resolve after the final partner beat and skip elemental talent procs. Style-specific Concord progress stays independent.

## Regression checks

```sh
node --test test/*.test.js
```

With the local server running, set PORT and PUPPETEER_CORE for the browser checks. Set QA_SHOTS only for optional stills.

```sh
node test/dragon-sanctuary.mjs
node test/flight.mjs
node test/saddle.mjs
node test/aerial.mjs
node test/concord.mjs
```

The browser tests instrument temporary responses in a fresh profile. The sanctuary test compares render calls with all cosmetics hidden and enabled on the same paused scene. Its JavaScript draw times measure CPU submission and do not establish GPU frame rate.

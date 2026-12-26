# Wizard hats, gloves and boots

[Accessory gallery](../../previews/wizards/collection.jpg) · [Matching outfits](../../previews/robes/collection.jpg) · [Mix and dye](../../previews/wizards/mix.jpg) · [Phone](../../previews/wizards/mobile.jpg) · [Meridian](../../previews/wizards/meridian.jpg) · [Emberhorn on low](../../previews/wizards/pyre.jpg)

## Dressing the character

Open the Armory with U. Mix & dye selects a robe, hat, gloves and boots independently. Auto follows the equipped piece, with an empty accessory slot inheriting the visible robe. Match robe keeps that accessory coordinated even over other equipped items. Color changes the main cloth and tints the contrasting silks. Gems, leather and metal retain their material colors.

Preview any design. Applying it requires the corresponding hero level and Magic skill, with existing inherited gear exceptions. Cosmetic access does not add gear or grant set bonuses. The Workshop stores the look alongside each saved loadout. Keep the helmet slot ID for existing saves, drops and quests.

## Source

The Blender build imports an isolated copy of the hero, samples the hand surface and weights, and writes a separate GLB. Each of 13 designs has a hat, a boot, a cuff and a hand plate. Mirror the last three across paired sockets. Two skinned finger meshes share the original joint names and inverse bind matrices. A separate coronation band fits over every hat. Each rigid part has its origin at the corresponding socket, in the rest orientation of the character.

The shared robe brocade atlas supplies the woven ground, cuff pattern and trim. Red in the vertex color selects a palette entry. Green controls shading. Blue marks stones revealed at forge ranks 1 through 3. The visible item takes the actual equipped slot rank, falling back to the robe when the slot is empty. The Blender proof uses flat colors and shows the fit against the body without a robe. The web viewer renders the real material and pose.

## Rebuild

From the project root, install the packages in blender/regalia and provide Puppeteer Core and Chrome for the browser checks. Set PUPPETEER_CORE to the absolute module path when necessary. Use the same temporary directory throughout.

```sh
export QA_SHOTS="$(mktemp -d)"
export NODE_PATH="$PWD/blender/regalia/node_modules"
node blender/robes/poses.mjs > "$QA_SHOTS/poses.json"
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/wizards/build.py -- "$QA_SHOTS" --proof
node blender/wizards/pack.cjs "$QA_SHOTS"
node --test test/wardrobe.test.js test/robes.test.js
```

With node serve.js running, set PORT to its port if different from 4173.

```sh
node blender/wizards/review.mjs
node blender/wizards/gallery.cjs
node blender/wizards/review.mjs --icons
node blender/robes/review.mjs
node blender/robes/gallery.cjs
node blender/robes/movement.mjs
node blender/wizards/fitting.mjs
node test/guild.mjs
```

The browser checks run in temporary profiles. Inspect the 16 movement stills for finger grip, sole contact, brims and extreme skirt poses. The attachments follow joints and the existing skirt deforms with the pose. There is no cloth collision solver.

## Local checks

The packed library adds 3,045,404 bytes. The 55 meshes are shared across mirrored parts and the studio. In the mire, a local Chrome run measured 401 draws and 1.76M triangles in normal mode, and 302 draws and 1.05M triangles with low=1. Median render submission took 2.2 and 1.4 ms respectively. The earlier robe build recorded 411 draws and 1.73M triangles, and 302 draws and 0.99M triangles. These are whole-scene samples with changing actors, not isolated GPU benchmarks. The same-camera Guild check measured 408 starter and 406 armored draws.

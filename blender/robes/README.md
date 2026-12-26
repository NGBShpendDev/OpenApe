# Mudtopia robe workshop

[Collection](../../previews/robes/collection.jpg) · [Briar detail](../../previews/robes/detail.jpg) · [Meridian in the mire](../../previews/robes/meridian.jpg) · [Emberhorn on low](../../previews/robes/pyre.jpg)

Five base robes use the original outfit IDs. Eight overrobes use the original chest IDs. The chest determines the outer cut and crest. A nonstarter outfit contributes the lining dye. See the [wizard workshop](../wizards/README.md) for matching accessories and cosmetic overrides. Detail and Embroidery can isolate an outfit while an overrobe is equipped. Each forge rank adds a pair of stones on the heraldic panel.

## Rebuild

Run from the project root. The offline packer and gallery use the dependencies in blender/regalia/package.json. The browser checks use Puppeteer Core and Chrome. Set PUPPETEER_CORE to an absolute module path if necessary.

```sh
export QA_SHOTS="$(mktemp -d)"
export NODE_PATH="$PWD/blender/regalia/node_modules"
node blender/robes/poses.mjs > "$QA_SHOTS/poses.json"
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/robes/cut.py -- "$QA_SHOTS" --proof
node blender/robes/pack.cjs "$QA_SHOTS"
node blender/robes/brocade.cjs
node --test test/robes.test.js test/kingfisher.test.js test/moonwood.test.js test/guild.test.js test/armory.test.js test/motion.test.js
```

The proof shows fit without the live material or wind. It imports disposable copies of the hero and staff, samples idle, sprint and cast from the game and checks the 89 joint transforms. The build does not save the imported rig. The GLB contains only the bind skeleton and garments. Retain the names Robe_ followed by the outfit ID or order key. The packer snaps positions to 1/4096 metre, removes collapsed tip triangles, normalizes weights and uses meshopt compression.

## Review

Start the local server with node serve.js in another terminal. Use the same QA_SHOTS directory as above. Set PORT if the server is not on 4173.

```sh
node blender/robes/review.mjs
node blender/robes/gallery.cjs
node blender/robes/movement.mjs
node blender/robes/review.mjs --icons
node test/guild.mjs
```

Review writes pairs of WebGL stills to the temporary directory. The gallery uses the actual item metadata. The icons option updates only the five robes and eight chest portraits. Movement samples sprint, roll, jump, cast, riding and recovery, including Meridian at +3. The Guild check also exercises purchase, equipping, preset storage, set powers and mobile layout.

## Materials and motion

One skinned primitive per cut shares one 2048-square atlas. Vertex red selects the dye, green controls shading and blue masks skirt motion. Atlas red carries the metallic trim, green the silk and blue the emissive glass. The final three cells hold jacquard, cuff embroidery and plain cloth. Keep cell order in cut.py and brocade.cjs aligned.

The game resolves the original bind matrices by bone name. Three relative morphs add sway, running drag and a seated or tucked gather before skinning. The leg tubes stay pinned to the original skeleton. This is a pose-driven approximation without collision simulation. Check extreme rolls and high kicks after changing the hero motion or the hem shapes.

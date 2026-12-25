# OpenApe and Mudtopia

## Video approval

Ask the user and wait for their approval before making a video or spending credits on video production. Use still screenshots and movement tests for routine game checks.

## Art direction and Blender

Use Blender for 3D work where it improves the final game. Inspect the existing source and a gameplay frame first. Match the established stylized shapes, scale, materials and lighting. Judge the result from the player's camera as well as up close.

- **World and props** — Use Blender for custom landmarks, modular architecture, foliage, weapons and wearables. Check silhouettes, bevels, UVs, texture density, normals, pivots and attachments. Share geometry and materials across repeated objects.
- **Characters and motion** — Inspect the armature, weights and animation in Blender for pose, deformation, grip, foot contact and clipping issues. Preserve joint names, bind poses and clip names used by the game. Check motion at game speed and through transitions.
- **Effects and presentation** — Use Blender for authored spell meshes, baked effects, rendered item portraits and 3D menu scenes when useful. Keep responsive controls, live particles, shader timing and gameplay logic in their native runtime. Straightforward UI or code changes do not need a Blender pass.
- **Source and exports** — Preserve editable sources or reproducible Blender scripts under `blender/`. Work in a separate, task-specific file when other chats are editing the project. Avoid overwriting another chat's scene, rig, textures or exports. Export only the needed game assets to `art/` using the project's existing formats, usually GLB.
- **Acceptance checks** — Inspect a render or viewport capture, then load the export in the actual game. Check for broken textures, wrong scale or orientation, clipping, and animation regressions. Compare load size, draw calls and frame time when relevant, including `?low=1`. Keep a useful preview and report what Blender produced, what was tested and any remaining issues.

## Local Blender

On this Mac use `/Applications/Blender.app/Contents/MacOS/Blender` directly if the connector cannot find `blender`. For batch jobs use a background process so another open scene stays intact. The existing abbey scene can be checked without saving changes from the project root.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec blender/Mudtopia.blend --python-exit-code 1 --python blender/audit.py
node --test test/kit.test.js
```

The abbey rebuild script regenerates source and exports. Use the audit alone for inspection.

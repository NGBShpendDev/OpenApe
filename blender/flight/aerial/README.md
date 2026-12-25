# Starter wing and paw checks

Use the repository root and a temporary directory. Blender reads the three original sculpts from `blender/starters/source` and applies the weight fields in `blender/starters/membrane.py`. The motion samples use the runtime steering and pose code.

```sh
out=$(mktemp -d)
node blender/flight/aerial/probe.mjs > "$out/poses.json"
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/flight/aerial/check.py -- --stills --export "$out/poses.json" "$out"
```

Omit `--export` for an audit alone and omit `--stills` for faster numerical checks. The exporter writes only to the selected directory. Compare the joint hierarchy, bind transforms and materials before replacing the three starter GLBs. The existing portraits and elemental effect assets are independent.

The sweep covers 198 sampled poses per rig, including idle, stride, takeoff, climb, aerial attack, bank, dive and normal touchdown. STRETCH reports the 99th percentile and maximum of each outer wing edge’s peak length divided by its bind length. ROOT reports the neighbouring inner bands separately. FEET measures the lowest paw vertex over flat ground at unit scale including model tilt, bob and altitude. Actual terrain varies across a large dragon’s stance.

For a gameplay check run `node serve.js` and run `node test/aerial.mjs`, `node test/saddle.mjs`, `node test/companion.mjs` and `node test/flight.mjs` separately with Chrome and Puppeteer Core available. The optional QA_SHOTS directory takes game stills. Use a different output directory for each suite.

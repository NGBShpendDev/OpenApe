#!/bin/sh
set -eu
cd "$(dirname "$0")"
samples="$(mktemp)"
node poses.mjs > "$samples"
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --disable-autoexec ../dragon/Cinder.blend --python-exit-code 1 -P inspect.py -- "$samples"

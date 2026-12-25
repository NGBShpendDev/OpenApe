#!/bin/sh
set -eu
cd "$(dirname "$0")"
poses=$(mktemp)
node poses.mjs starters > "$poses"
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --disable-autoexec --python-exit-code 1 -P starters.py -- "$poses"

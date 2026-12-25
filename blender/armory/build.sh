#!/bin/sh
set -eu
cd "$(dirname "$0")"
app=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
stage=${1:-$(mktemp -d)}
mkdir -p "$stage"
"$app" -b --factory-startup --disable-autoexec --python-exit-code 1 -P clasp.py
node capture.mjs "$stage"
"$app" -b --factory-startup --disable-autoexec --python-exit-code 1 -P contact.py -- "$stage"
"$app" -b --factory-startup --disable-autoexec --python-exit-code 1 -P inspection.py -- "$stage"
echo "Review images in $stage"

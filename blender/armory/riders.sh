#!/bin/sh
set -eu
cd "$(dirname "$0")"
app=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
stage=${1:-$(mktemp -d)}
node capture.mjs "$stage" riders
"$app" -b --factory-startup --disable-autoexec --python-exit-code 1 -P contact.py -- "$stage"
"$app" -b --factory-startup --disable-autoexec --python-exit-code 1 -P inspection.py -- "$stage"
echo "Review images in $stage"

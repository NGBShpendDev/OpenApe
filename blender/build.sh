#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/ruins.py -- "$@"

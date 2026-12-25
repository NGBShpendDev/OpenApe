#!/bin/sh
set -eu
cd "$(dirname "$0")"
exec "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --disable-autoexec --python-exit-code 1 -P cinder.py -- "$@"

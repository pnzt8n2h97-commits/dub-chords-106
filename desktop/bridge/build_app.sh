#!/bin/sh
# Builds "Dub Chords Link Clock.app" into dist/ using the bridge's own venv.
set -e
cd "$(dirname "$0")"
./.venv/bin/pyinstaller --noconfirm --windowed --name "Dub Chords Link Clock" \
  --osx-bundle-identifier com.dubchords.linkclock link_clock_app.py
echo "built: $(pwd)/dist/Dub Chords Link Clock.app"

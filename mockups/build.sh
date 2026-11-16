#!/bin/sh
# Builds the throwaway folding-bars prototype: a copy of index.html with mockups/fold.js added at the end. Usage: sh mockups/build.sh <out-dir>
set -e; OUT=${1:-/tmp/fold-proto}; ROOT=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "$OUT"
cp "$ROOT/drum-samples.js" "$OUT/"; cp -r "$ROOT/icons" "$OUT/" 2>/dev/null || true
cp "$ROOT/index.html" "$OUT/before.html"
awk -v f="$ROOT/mockups/fold.js" '/<\/body>/ && !d { print "<script>"; while((getline l < f)>0) print l; print "</script>"; d=1 } { print }' "$ROOT/index.html" > "$OUT/after.html"
echo "built $OUT/before.html $OUT/after.html"

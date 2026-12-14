#!/usr/bin/env bash
# Renders the React Native screens in Chromium at iPhone 17 Pro size (402 x 874 pt at 3x), with
# React Native Web on the test fakes, into artifacts/web-gallery/, then puts each one next to its
# Flutter render (scripts/flutter-reference/render.sh) in artifacts/web-gallery/compare/.
#
# Roboto stands in for San Francisco, as in the Flutter renders, so text widths match too. What the
# web can't show: iOS text scaling (large text), native controls and the keyboard.
#
# The build runs in a copy of the project outside it (WORK, default $TMPDIR/lift-cycle-web-gallery)
# where react-native-web and Playwright are installed; this project's dependencies don't change.
# Needs Node 22, Chromium (CHROMIUM), the Flutter SDK for its Roboto files (FLUTTER_ROOT) and
# Python 3 with Pillow.
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
here=$root/scripts/web-gallery
work=${WORK:-${TMPDIR:-/tmp}/lift-cycle-web-gallery}
out=${1:-$root/artifacts/web-gallery}
flutter_root=${FLUTTER_ROOT:-$(cd "$(dirname "$(command -v flutter)")/.." && pwd)}
chromium=${CHROMIUM:-$(command -v chromium || command -v chromium-browser || command -v google-chrome)}
port=${PORT:-8765}

# The copy: the project's sources every time, its dependencies when the lock file changes.
mkdir -p "$work"
rsync -a --delete --exclude /.git --exclude /ios --exclude /android --exclude /artifacts \
  --exclude /.expo --exclude /dist --exclude /public --exclude /node_modules --exclude /.lock \
  "$root/" "$work/"
lock=$(sha256sum "$root/package-lock.json" | cut -d' ' -f1)
if [ "$(cat "$work/.lock" 2>/dev/null)" != "$lock" ]; then
  echo "Copying node_modules and adding the web packages (first run, or the lock file changed)"
  rm -rf "$work/node_modules"
  cp -a "$root/node_modules" "$work/node_modules"
  versions=$(cd "$work" && node -p "const m = require('expo/bundledNativeModules.json');
    ['react-native-web', '@expo/metro-runtime'].map((p) => p + '@' + m[p]).join(' ')")
  # One npm call: a later --no-save install would remove these again.
  # shellcheck disable=SC2086
  (cd "$work" && npm install --no-save --no-audit --no-fund $versions playwright-core > /dev/null)
  echo "$lock" > "$work/.lock"
fi

# The gallery's root and in-memory store, and web as a single-page platform.
cp "$here/GalleryRoot.tsx" "$work/app/_layout.tsx"
cp "$here/deviceStore.ts" "$work/src/lib/storage/deviceStore.ts"
python3 - "$work/app.config.ts" <<'PY'
import sys
path = sys.argv[1]
config = open(path).read()
old = "platforms: ['ios'],"
assert old in config, 'app.config.ts no longer lists its platforms as expected'
open(path, 'w').write(config.replace(
    old, "platforms: ['ios', 'web'],\n  web: { bundler: 'metro', output: 'single' },"))
PY
mkdir -p "$work/public/fonts"
cp "$root/assets/fonts/LiftCycleIcons.otf" "$work/public/fonts/"
for weight in Light Regular Medium Bold Black; do
  cp "$flutter_root/bin/cache/artifacts/material_fonts/Roboto-$weight.ttf" "$work/public/fonts/"
done

echo "Building for the web"
rm -rf "$work/dist"
(cd "$work" && npx expo export -p web > "$work/export.log" 2>&1) || {
  tail -40 "$work/export.log"
  exit 1
}

python3 "$here/serve.py" "$work/dist" "$port" > /dev/null 2>&1 &
server=$!
trap 'kill "$server" 2> /dev/null || true' EXIT
sleep 1

echo "Capturing"
rm -rf "$out"
mkdir -p "$out"
cp "$here/capture.mjs" "$work/capture.mjs"
(cd "$work" && node capture.mjs "http://127.0.0.1:$port" "$out" "$chromium")
echo "Wrote $(find "$out" -maxdepth 1 -name '*.png' | wc -l) screens to $out"

if [ -d "$root/artifacts/flutter-reference" ]; then
  python3 "$here/compare.py" "$root/artifacts/flutter-reference" "$out" "$out/compare"
else
  echo "No Flutter renders to compare with: run scripts/flutter-reference/render.sh first"
fi

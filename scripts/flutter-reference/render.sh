#!/usr/bin/env bash
# Renders the Flutter app's screens at iPhone 17 Pro size into artifacts/flutter-reference/
# (light, dark and large text), to compare with the iOS simulator screenshots.
#
# Needs the Flutter SDK (FLUTTER, default `flutter`) and the reference repo (FLUTTER_REPO, default
# ../lift_cycle-flutter). The repo is copied to a temporary folder: it is only read.
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
repo=${FLUTTER_REPO:-$root/../lift_cycle-flutter}
flutter=${FLUTTER:-flutter}
out=${1:-$root/artifacts/flutter-reference}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

rsync -a --exclude build --exclude .git --exclude .dart_tool --exclude android --exclude web \
  --exclude ios/Pods "$repo/" "$work/"
cp "$root/scripts/flutter-reference/reference_test.dart" "$work/test/reference_test.dart"
cd "$work"
"$flutter" pub get --offline >/dev/null 2>&1 || "$flutter" pub get >/dev/null
for mode in light dark large; do
  "$flutter" test --dart-define=MODE="$mode" test/reference_test.dart
done
mkdir -p "$out"
cp out/*.png "$out/"
echo "Wrote $(ls out | wc -l) images to $out"

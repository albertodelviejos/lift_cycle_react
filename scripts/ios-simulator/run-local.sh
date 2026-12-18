#!/usr/bin/env bash
# Runs the iOS simulator check of .github/workflows/ios-simulator.yml on a Mac: builds the app for
# the simulator, installs it on its own iPhone simulator and runs the Maestro flows in .maestro/ in
# light, dark and large-text mode. Screenshots and reports go to artifacts/ios-simulator/; when the
# Flutter renders are in artifacts/flutter-reference/ (scripts/flutter-reference/render.sh) and
# Python has Pillow, each screenshot is put next to its render in artifacts/ios-simulator/compare/.
#
# Usage: scripts/ios-simulator/run-local.sh [--flows-only]
#   --flows-only   Reuse the last build and only run the flows again.
# Settings: MODES (default "light dark large"), KEEP_SIMULATOR=1 to leave the simulator running,
# OUT (default artifacts/ios-simulator), LIFT_CYCLE_CACHE (default ~/Library/Caches/lift-cycle,
# where the build products and Maestro are kept).
#
# Needs macOS with Xcode and an iOS simulator runtime (Xcode > Settings > Components), Node 22,
# CocoaPods and Java 17 or newer (for Maestro, which the script downloads at the workflow's pinned
# version). The first build takes 10 to 20 minutes.
#
# The app is built against the workflow's placeholder project, as in CI, so the flows never reach
# Supabase; .env is not read or changed. The flows run on a simulator of their own, "Lift Cycle
# check", so the settings they change (appearance, text size) don't touch your other simulators.
# Open Simulator.app to watch them.
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
workflow=$root/.github/workflows/ios-simulator.yml
out=${OUT:-$root/artifacts/ios-simulator}
cache=${LIFT_CYCLE_CACHE:-$HOME/Library/Caches/lift-cycle}
derived=$cache/DerivedData
app=$derived/Build/Products/Release-iphonesimulator/LiftCycle.app
modes=${MODES:-light dark large}
device_name='Lift Cycle check'
flows_only=''

case "${1:-}" in
  '') ;;
  --flows-only) flows_only=1 ;;
  -h | --help)
    sed -n '2,/^set -euo/p' "$0" | sed '$d; s/^# \{0,1\}//'
    exit 0
    ;;
  *)
    echo "Unknown option: $1 (see --help)" >&2
    exit 2
    ;;
esac

fail() {
  echo "error: $*" >&2
  exit 1
}

# What it needs.
[ "$(uname)" = Darwin ] || fail 'the iOS simulator needs macOS with Xcode'
if ! command -v xcrun > /dev/null || ! xcrun simctl help > /dev/null 2>&1; then
  fail 'no Xcode: install it from the App Store, then run: sudo xcode-select -s /Applications/Xcode.app'
fi
command -v python3 > /dev/null || fail 'python3 is missing (it comes with Xcode command line tools)'
command -v node > /dev/null || fail "Node $(cat "$root/.nvmrc") is missing"
node_major=$(node -p 'process.versions.node.split(".")[0]')
[ "$node_major" = "$(tr -d 'v \n' < "$root/.nvmrc")" ] ||
  fail "Node $(cat "$root/.nvmrc") is required (.nvmrc); this is Node $node_major"
if [ -z "$flows_only" ]; then
  command -v pod > /dev/null || fail 'CocoaPods is missing: brew install cocoapods'
elif [ ! -d "$app" ]; then
  fail "no earlier build in $app: run without --flows-only first"
fi
if [ -z "${JAVA_HOME:-}" ] && /usr/libexec/java_home -v 17+ > /dev/null 2>&1; then
  JAVA_HOME=$(/usr/libexec/java_home -v 17+)
  export JAVA_HOME
fi
if [ -z "${JAVA_HOME:-}" ] && ! java -version > /dev/null 2>&1; then
  fail 'Maestro needs Java 17 or newer: brew install openjdk@17, then follow its note to link it'
fi
echo "Using $(xcodebuild -version | head -n 1), Node $(node -v)"

# Maestro, at the version and checksum the workflow pins.
maestro_version=$(sed -n 's/^ *MAESTRO_VERSION: *//p' "$workflow")
maestro_sha=$(sed -n 's/^ *MAESTRO_SHA256: *//p' "$workflow")
[ -n "$maestro_version" ] && [ -n "$maestro_sha" ] || fail "can't read Maestro's version from $workflow"
maestro_dir=$cache/maestro-$maestro_version
if [ ! -x "$maestro_dir/maestro/bin/maestro" ]; then
  echo "Downloading Maestro $maestro_version"
  mkdir -p "$cache"
  rm -rf "$maestro_dir" "$cache/maestro.zip"
  curl -fsSL -o "$cache/maestro.zip" \
    "https://github.com/mobile-dev-inc/Maestro/releases/download/cli-$maestro_version/maestro.zip"
  echo "$maestro_sha  $cache/maestro.zip" | shasum -a 256 -c - > /dev/null ||
    fail "Maestro's download doesn't match the workflow's checksum"
  unzip -q "$cache/maestro.zip" -d "$maestro_dir"
  rm "$cache/maestro.zip"
fi
maestro=$maestro_dir/maestro/bin/maestro
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
# Maestro's XCTest driver can take minutes to start the first time.
export MAESTRO_DRIVER_STARTUP_TIMEOUT=300000

# The simulator: its own iPhone 17 Pro (the Flutter renders' size) on the newest iOS runtime.
picked=$(xcrun simctl list runtimes -j | python3 -c '
import json, subprocess, sys
runtimes = [r for r in json.load(sys.stdin)["runtimes"]
            if r.get("platform") == "iOS" and r.get("isAvailable")]
if not runtimes:
    sys.exit("error: no iOS simulator runtime: install one in Xcode > Settings > Components")
runtime = max(runtimes, key=lambda r: [int(p) for p in r["version"].split(".")])
types = runtime.get("supportedDeviceTypes") or json.loads(subprocess.run(
    ["xcrun", "simctl", "list", "devicetypes", "-j"], capture_output=True, check=True,
    text=True).stdout)["devicetypes"]
iphones = [t for t in types if t["name"].startswith("iPhone")]
if not iphones:
    sys.exit("error: the iOS runtime has no iPhone simulators")
chosen = next((t for t in iphones if t["name"] == "iPhone 17 Pro"), iphones[-1])
print(runtime["identifier"], chosen["identifier"], chosen["name"], sep="\t")')
runtime=$(printf '%s' "$picked" | cut -f1)
device_type=$(printf '%s' "$picked" | cut -f2)
device_type_name=$(printf '%s' "$picked" | cut -f3)
[ "$device_type_name" = 'iPhone 17 Pro' ] ||
  echo "warning: no iPhone 17 Pro simulator; using $device_type_name, so sizes differ from the Flutter renders" >&2
udid=$(xcrun simctl list devices -j | python3 -c '
import json, sys
name, runtime, device_type = sys.argv[1:4]
devices = json.load(sys.stdin)["devices"].get(runtime, [])
print(next((d["udid"] for d in devices if d["name"] == name and d.get("isAvailable")
            and d.get("deviceTypeIdentifier", device_type) == device_type), ""))' \
  "$device_name" "$runtime" "$device_type")
if [ -z "$udid" ]; then
  udid=$(xcrun simctl create "$device_name" "$device_type" "$runtime")
  echo "Created the simulator \"$device_name\" ($device_type_name, $runtime)"
fi
echo "Booting \"$device_name\""
xcrun simctl boot "$udid" 2> /dev/null || true
xcrun simctl bootstatus "$udid" -b > /dev/null

# Only what this script writes is removed, whatever OUT points at.
mkdir -p "$out"
rm -rf "$out/compare" "$out/prebuild.log" "$out/pod-install.log" "$out/xcodebuild.log"
find "$out" -maxdepth 1 -name '*.png' -delete
SECONDS=0

if [ -z "$flows_only" ]; then
  cd "$root"
  if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
    echo 'Installing the npm dependencies'
    npm ci --no-audit --no-fund > /dev/null
  fi
  # The workflow's placeholder project. Variables already set win over .env.
  export EXPO_PUBLIC_SUPABASE_URL=https://ciplaceholder.supabase.co
  export EXPO_PUBLIC_SUPABASE_ANON_KEY=ci-placeholder-anon-key-not-real
  echo 'Generating the iOS project'
  # Non-interactive: with its output in a log, a prompt would wait unseen.
  CI=1 EXPO_NO_GIT_STATUS=1 npx expo prebuild --platform ios --clean --no-install \
    < /dev/null > "$out/prebuild.log" 2>&1 ||
    { tail -n 40 "$out/prebuild.log"; fail "expo prebuild failed (log: $out/prebuild.log)"; }
  echo 'Installing the CocoaPods dependencies'
  attempt=1
  until (cd ios && pod install --repo-update > "$out/pod-install.log" 2>&1); do
    [ "$attempt" -lt 3 ] ||
      { tail -n 40 "$out/pod-install.log"; fail "pod install failed (log: $out/pod-install.log)"; }
    echo "pod install failed (attempt $attempt of 3); retrying in 30 s"
    attempt=$((attempt + 1))
    sleep 30
  done
  # Release embeds the JS bundle, so the app runs without Metro or the dev launcher. Only the
  # simulator's own architecture is built.
  echo "Building for the simulator (log: $out/xcodebuild.log)"
  xcodebuild -workspace ios/LiftCycle.xcworkspace -scheme LiftCycle \
    -configuration Release -destination "platform=iOS Simulator,id=$udid" \
    -derivedDataPath "$derived" ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO \
    COMPILER_INDEX_STORE_ENABLE=NO build \
    > "$out/xcodebuild.log" 2>&1 ||
    { tail -n 60 "$out/xcodebuild.log"; fail "the build failed (log: $out/xcodebuild.log)"; }
  [ -d "$app" ] || fail "the build left no app in $app"
  echo "Built in $((SECONDS / 60)) min $((SECONDS % 60)) s"
fi

# Skip the keyboard's one-time "slide to type" tip, which covers the bottom of screenshots, and
# show the status bar of the Flutter renders.
for key in DidShowContinuousPathIntroduction DidShowGestureKeyboardIntroduction; do
  xcrun simctl spawn "$udid" defaults write com.apple.keyboard.preferences "$key" -bool true || true
done
xcrun simctl status_bar "$udid" override --time 9:41 --dataNetwork wifi --wifiMode active \
  --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100 ||
  true
xcrun simctl install "$udid" "$app"

# As in the workflow: the driver is started once first, and a mode that fails runs once more.
# Each mode runs in its own folder, where the flows' takeScreenshot steps write.
for attempt in 1 2 3; do
  "$maestro" --device "$udid" hierarchy > /dev/null 2>&1 && break
  echo "Maestro's driver did not start (attempt $attempt of 3)"
done
run_flows() {
  rm -rf "${out:?}/$1"
  mkdir -p "$out/$1"
  (cd "$out/$1" && "$maestro" --device "$udid" test "$root/.maestro" --env APPEARANCE="$1" \
    --test-output-dir "$out/$1" --format junit --output "$out/$1/report.xml")
}
failed=''
for mode in $modes; do
  case "$mode" in
    light | dark)
      xcrun simctl ui "$udid" appearance "$mode"
      xcrun simctl ui "$udid" content_size large
      ;;
    large)
      xcrun simctl ui "$udid" appearance light
      xcrun simctl ui "$udid" content_size accessibility-extra-large
      ;;
    *) fail "unknown mode: $mode (light, dark or large)" ;;
  esac
  echo "Running the flows in $mode mode"
  run_flows "$mode" ||
    { echo "The flows failed in $mode mode; running them once more"; run_flows "$mode"; } ||
    failed="$failed $mode"
  find "$out/$mode" -name "*-$mode.png" -exec cp {} "$out/" \;
done
xcrun simctl ui "$udid" content_size large
[ -n "${KEEP_SIMULATOR:-}" ] || xcrun simctl shutdown "$udid" || true

count=$(find "$out" -maxdepth 1 -name '*.png' | wc -l | tr -d ' ')
echo "Wrote $count screenshots to $out"
reference=$root/artifacts/flutter-reference
if [ -d "$reference" ] && python3 -c 'import PIL' 2> /dev/null; then
  python3 "$root/scripts/web-gallery/compare.py" "$reference" "$out" "$out/compare"
else
  echo 'To put them next to the Flutter renders: run scripts/flutter-reference/render.sh and'
  echo 'pip3 install Pillow, then run this script again with --flows-only.'
fi
echo "Took $((SECONDS / 60)) min $((SECONDS % 60)) s"
[ -z "$failed" ] || fail "the flows failed in:$failed (reports: $out/<mode>/report.xml)"

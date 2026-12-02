#!/usr/bin/env bash
# Przebieg flow Maestro na emulatorze (krok emulatora w mobile-e2e.yml).
# Cały przebieg w jednym procesie bash: zmienne i procesy w tle nie przechodzą między liniami runnera.
set -euo pipefail

adb install -r frontend/mobile/android/app/build/outputs/apk/release/app-release.apk
mkdir -p "$RUNNER_TEMP/maestro-artifacts"
# Nagranie ekranu: screenrecord ma limit 180 s, dłuższy przebieg zostanie ucięty.
adb shell screenrecord --time-limit 180 /sdcard/maestro-run.mp4 &
recorder=$!
status=0
(cd frontend/mobile && maestro test \
  --debug-output "$RUNNER_TEMP/maestro-debug" \
  --test-output-dir "$RUNNER_TEMP/maestro-artifacts" \
  -e EMAIL="$MAESTRO_TEST_EMAIL" \
  -e NEW_PASSWORD="$MAESTRO_NEW_PASSWORD" \
  -e MAILHOG_URL="$MAILHOG_URL" \
  .maestro/) || status=$?
adb shell 'kill -INT $(pidof screenrecord)' || true
wait "$recorder" || true
adb pull /sdcard/maestro-run.mp4 "$RUNNER_TEMP/maestro-artifacts/" || true
exit "$status"

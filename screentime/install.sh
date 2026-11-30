#!/bin/bash
# Installs the hourly launchd job that runs sync.py on this Mac.
#   ./install.sh            install / reinstall
#   ./install.sh uninstall  remove the job
set -euo pipefail

LABEL="com.chetopsa.screentime-sync"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
STATE="$HOME/Library/Application Support/screentime-sync"
LOG="$HOME/Library/Logs/screentime-sync.log"
DOMAIN="gui/$(id -u)"

if [[ "${1:-}" == "uninstall" ]]; then
  launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Removed $LABEL. (Left $STATE in place.)"
  exit 0
fi

# Copy the script out of the repo so the job doesn't depend on this checkout
# (or on whatever branch it happens to be on).
mkdir -p "$STATE" "$HOME/Library/LaunchAgents"
cp "$(dirname "$0")/sync.py" "$STATE/sync.py"

# Resolve to a real binary: Full Disk Access is granted per executable, and a
# symlink or pyenv shim would make the grant land on the wrong file.
PY="${SCREENTIME_PYTHON:-$(python3 -c 'import os,sys; print(os.path.realpath(sys.executable))')}"
# python.org's framework build: bin/python3.x is a stub that re-execs
# Resources/Python.app, and TCC checks Full Disk Access against Python.app.
# Run that binary directly so the grant you make is the one that's checked.
APP_BIN="$(dirname "$(dirname "$PY")")/Resources/Python.app/Contents/MacOS/Python"
if [[ -z "${SCREENTIME_PYTHON:-}" && -x "$APP_BIN" ]]; then
  PY="$APP_BIN"
fi
GRANT="$PY"
[[ "$PY" == *"/Python.app/Contents/MacOS/Python" ]] && GRANT="${PY%/Contents/MacOS/Python}"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$PY</string>
    <string>$STATE/sync.py</string>
  </array>
  <!-- Hourly. If the Mac was asleep, launchd fires once on wake. -->
  <key>StartInterval</key><integer>3600</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin</string>
  </dict>
</dict>
</plist>
EOF

launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
launchctl bootstrap "$DOMAIN" "$PLIST"

cat <<EOF
Installed $LABEL (runs hourly, and on wake).

One manual step: give this Full Disk Access.
  System Settings > Privacy & Security > Full Disk Access > + > Cmd+Shift+G, paste:
    $GRANT

Then trigger a run and watch it:
  launchctl kickstart -k $DOMAIN/$LABEL && tail -f "$LOG"
EOF

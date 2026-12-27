#!/usr/bin/env bash
# Space follows Workspace's helper keeps serving the browser, one helper per
# browser, across the ways it used to stop or pile up: Help > Restart Output
# (the browser comes back as a new process), a close followed at once by a
# reopen (the closing browser's helper was still finishing), and links opened
# from other apps. KWin and the session bus are stand-ins.
#   tests/workspace-helper.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d) || exit 1
KIT="$T/kit"; PROF="$KIT/profile"; BIN="$T/bin"
mkdir -p "$KIT/firefox" "$PROF" "$BIN"
: > "$T/signals"; echo desk-1 > "$T/current"
# KWin's answers, read from files the test changes.
cat > "$BIN/busctl" <<B
#!/bin/sh
for a; do last=\$a; done
case "\$last" in
  current) printf '{"type":"s","data":"%s"}\n' "\$(cat "$T/current")" ;;
  desktops) echo '{"type":"a(uss)","data":[[0,"desk-1","One"],[1,"desk-2","Two"]]}' ;;
esac
B
# The bus's change notices, as they are added to a file.
printf '#!/bin/sh\nexec tail -n 0 -f "%s"\n' "$T/signals" > "$BIN/dbus-monitor"
chmod +x "$BIN/busctl" "$BIN/dbus-monitor"
# A stand-in browser: a process running from the kit's firefox folder that
# holds the profile's lock, as Firefox does.
# (A script, not a copy of sleep: some systems' sleep is one program of many,
# which won't run under another name.)
printf '#!/bin/sh\nwhile :; do sleep 1; done\n' > "$KIT/firefox/output-browser-gecko"
chmod +x "$KIT/firefox/output-browser-gecko"
browser() { "$KIT/firefox/output-browser-gecko" & B=$!; ln -sfn "127.0.0.1:+$B" "$PROF/lock"; }
helper() { PATH="$BIN:$PATH" OB_WORKSPACE_GRACE=6 python3 "$HERE/helper/workspace-helper.py" "$KIT/workspace.json" "$1" "$PROF" >> "$T/helper.log" 2>&1 & }
# Moves the desktop to a Workspace and says whether the browser's file followed.
moves() {
  echo "$1" > "$T/current"; echo "signal member=currentChanged" >> "$T/signals"
  for _ in $(seq 40); do grep -q "\"current\": \"$1\"" "$KIT/workspace.json" 2>/dev/null && return 0; sleep 0.25; done
  return 1
}
fail=0
cleanup() { pkill -f "$KIT/firefox/" 2>/dev/null; pkill -f "$HERE/helper/workspace-helper.py $KIT/" 2>/dev/null; rm -rf "$T"; }
trap cleanup EXIT

# 1. Restart: the browser goes and a new process takes the profile.
browser; A=$B; helper "$A"; sleep 1
moves desk-2 || { echo "workspace helper: never followed the desktop"; fail=1; }
kill "$A"; sleep 1; browser; sleep 8
moves desk-1 || { echo "workspace helper: stopped after the browser restarted"; fail=1; }
kill "$B"; rm -f "$PROF/lock"
for _ in $(seq 60); do pgrep -f "helper/workspace-helper.py $KIT/" >/dev/null || break; sleep 0.25; done
pgrep -f "helper/workspace-helper.py $KIT/" >/dev/null && { echo "workspace helper: kept running after the browser closed"; fail=1; }

# 2. A close and an immediate reopen: the old helper is still finishing.
browser; A=$B; helper "$A"; sleep 1
moves desk-2 || { echo "workspace helper: never followed the desktop (second start)"; fail=1; }
kill "$A"; rm -f "$PROF/lock"; browser; helper "$B"; sleep 10
moves desk-1 || { echo "workspace helper: stopped after a quick close and reopen"; fail=1; }
[ "$(pgrep -fc "helper/workspace-helper.py $KIT/")" = 1 ] || { echo "workspace helper: $(pgrep -fc "helper/workspace-helper.py $KIT/") helpers left after a quick close and reopen"; fail=1; }

# 3. Links opened from other apps: each starts the launcher, whose own
# process hands the link to the running browser and ends at once.
for _ in 1 2 3 4; do sh -c 'sleep 0.3' & helper $!; sleep 0.5; done
sleep 5
n=$(pgrep -fc "helper/workspace-helper.py $KIT/")
[ "$n" = 1 ] || { echo "workspace helper: $n helpers for one browser after four links"; fail=1; }
moves desk-2 || { echo "workspace helper: stopped after links from other apps"; fail=1; }

[ "$fail" = 0 ] && echo "workspace helper: passed" || cat "$T/helper.log"
exit "$fail"

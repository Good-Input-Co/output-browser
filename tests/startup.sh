#!/usr/bin/env bash
# Start-up check: installs Output over a given Firefox into a throwaway home,
# starts it with no screen, and fails when Output's frame didn't load or one of
# its parts threw while starting. CI runs it against Mozilla's current Firefox,
# so a Firefox release that breaks Output shows here before it reaches people.
#   tests/startup.sh /path/to/firefox-folder
set -uo pipefail
FF=$(readlink -f "${1:?give the Firefox folder}")
HERE=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d) || exit 1; trap 'rm -rf "$T"' EXIT
export HOME="$T/home" XDG_DATA_HOME="$T/home/.local/share" XDG_CONFIG_HOME="$T/home/.config" XDG_CACHE_HOME="$T/home/.cache"
mkdir -p "$HOME"
KIT="$XDG_DATA_HOME/output-browser-gecko"
env OUTPUT_DEFAULT=no FIREFOX_DIR="$FF" bash "$HERE/install.sh" "$KIT" > "$T/install.log" 2>&1 || { cat "$T/install.log"; echo "startup: install failed"; exit 1; }
python3 "$HERE/tests/modules.py" "$FF" || { echo "startup: a button of Output's would do nothing on this Firefox"; exit 1; }
# Closes Output and waits until every part of it has gone.
closed() {
  pkill -f "$KIT/firefox/" 2>/dev/null
  for _ in $(seq 600); do pgrep -f "$KIT/firefox/" >/dev/null 2>&1 || return 0; sleep 0.1; done
  echo "startup: Output was still closing after a minute"; fail=1
}
fail=0
# Two starts: the first makes the profile, the second is an ordinary start.
for n in 1 2; do
  OB_SCOPED=1 OB_REST_SELFTEST=1 MOZ_HEADLESS=1 timeout 45 "$KIT/run.sh" --headless about:blank >/dev/null 2>&1
  closed
done
LOG="$KIT/run.log"
grep -a "\[output-browser\]" "$LOG" | tail -n 80
grep -aq "\[output-browser\] Shuffle isn't here" "$LOG" || { echo "startup: Output's window script never ran"; fail=1; }
grep -aq "\[output-browser\] search engine: " "$LOG" || { echo "startup: start-up stopped before its last step"; fail=1; }
grep -aq "\[output-browser\] downloads pill: ready" "$LOG" || { echo "startup: the downloads pill never started"; fail=1; }
grep -aq "\[output-browser\] logins: ready" "$LOG" || { echo "startup: Spaces' logins never started"; fail=1; }
grep -aq "\[output-browser\] site info: ready" "$LOG" || { echo "startup: site info never started"; fail=1; }
grep -aq "\[output-browser\] tab row: media details reader ready" "$LOG" || { echo "startup: media details reader never started"; fail=1; }
grep -aq "\[output-browser\] rest: idle: resting" "$LOG" || { echo "startup: an idle window never rested"; fail=1; }
grep -aqE "\[output-browser\] rest: input \\(((pointer|mouse)move|active)\\): letting go" "$LOG" || { echo "startup: a pointer move didn't end the rest"; fail=1; }
if grep -aE "\[output-browser\] [^\"]*: (TypeError|ReferenceError|SyntaxError|RangeError|NS_ERROR)" "$LOG"; then
  echo "startup: a part of Output threw while starting (above)"; fail=1
fi
# A second profile has Spaces of its own, so opening it leaves the first one's
# Spaces, and the Workspaces they go with, as they were.
RC="$XDG_CONFIG_HOME/outputbrowserrc"; mkdir -p "$XDG_CONFIG_HOME"
printf '[Spaces]\nOrder=s0,work\n\n[Space s0]\nName=Everyday\nColour=#6fa8c9\n\n[Space work]\nName=Work\nColour=#7fc8a9\n\n[Workspaces]\ndesk-2=work\n' > "$RC"
OB_PROFILE="$KIT/profiles/second" OB_SCOPED=1 OB_TABS_SELFTEST=1 MOZ_HEADLESS=1 timeout 45 "$KIT/run.sh" --headless about:blank >/dev/null 2>&1
closed
grep -q '^desk-2=work$' "$RC" || { echo "startup: opening a second profile dropped the first one's Workspace link"; fail=1; }
[ -s "$KIT/profiles/second/outputbrowserrc" ] || { echo "startup: a second profile keeps no Spaces file of its own"; fail=1; }
# The tab button in that second window: in its corner, counting, sliding the
# row in and out, and never leaving the tabs out of reach.
grep -aq "\[output-browser\] tabs self-test: passed" "$LOG" || { grep -a "tabs self-test" "$LOG"; echo "startup: the tab button, its count, the tab row's slide or a held tab's menu is broken"; fail=1; }
# With Output's window script missing altogether, the tabs are still there:
# the styles put them away only once the script has started.
grep -q '^:root\[ob-live\] #navigator-toolbox:not(\[ob-folded\])' "$KIT/profile/chrome/userChrome.css" || { echo "startup: the tab row can be put away without Output's script"; fail=1; }
# A mark left by the last close is gone once Output runs: kept, it would hold
# up every link opened from another app.
echo 1 > "$KIT/profile/ob-closing"
# Every part of Firefox that Output calls by name is still there.
OB_SCOPED=1 MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 MOZ_HEADLESS=1 timeout 120 "$KIT/run.sh" --headless --marionette about:blank >/dev/null 2>&1 &
timeout 110 python3 "$HERE/tests/reach.py" --close || { echo "startup: something of Output's would not work on this Firefox"; fail=1; }
# A private window with a page, a name and words of its own on the console:
# closed, nothing of it is left in the install folder, the log included. It is
# opened while that last Output is still closing, which takes it longer than
# Firefox waits: the page has to open all the same.
SITE="$T/site"; mkdir -p "$SITE"
echo '<!doctype html><title>obprivatepage</title><script>console.log("obprivatewords"); console.error("obprivatewords")</script>' > "$SITE/obprivateaddress.html"
python3 -u -m http.server 0 --bind 127.0.0.1 --directory "$SITE" > "$T/site.log" 2>&1 & WEB=$!
for i in $(seq 50); do PORT=$(sed -n 's/.* port \([0-9]*\) .*/\1/p' "$T/site.log"); [ -n "$PORT" ] && break; sleep 0.1; done
printf 'user_pref("dom.security.https_only_mode", false);\nuser_pref("dom.security.https_first", false);\nuser_pref("network.proxy.type", 0);\n' >> "$KIT/profile/user.js"
for _ in $(seq 100); do [ -s "$KIT/profile/ob-closing" ] && break; sleep 0.1; done
kill -0 "$(cat "$KIT/profile/ob-closing" 2>/dev/null)" 2>/dev/null || { echo "startup: a closing Output doesn't say so"; fail=1; }
OB_SCOPED=1 MOZ_HEADLESS=1 timeout 40 "$KIT/run.sh" --headless --private-window "http://127.0.0.1:$PORT/obprivateaddress.html" >/dev/null 2>&1
closed; kill $WEB
grep -q 'GET /obprivateaddress' "$T/site.log" || { echo "startup: the private page never opened"; fail=1; }
LEFT=$(grep -rlaE 'obprivate(page|words|address)' "$KIT" || true)
[ -z "$LEFT" ] || { echo "startup: a private page can be read back from $LEFT"; grep -ahE 'obprivate(page|words|address)' "$KIT/run.log" | cut -c1-200; fail=1; }
[ "$(stat -c %a "$LOG")" = 600 ] || { echo "startup: others can read the log"; fail=1; }
[ $fail = 1 ] && { echo "--- run.log"; tail -n 60 "$LOG"; }
[ $fail = 0 ] && echo "startup: Output started and drew its frame on Firefox $("$FF/firefox" --version 2>/dev/null | awk '{print $NF}')"
exit $fail

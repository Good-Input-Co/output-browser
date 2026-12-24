#!/usr/bin/env bash
# The system package's own promises, checked with a made-up Firefox in a
# throwaway home: the first start sets a person up without asking anything or
# leaving a second launcher, a newer package reaches them at the next start but
# never under an open browser, direct starts are refreshed too, a failed set-up
# is tried again, and a copy the person installed on their own is left alone.
#   tests/package.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d); trap 'kill $(jobs -p) 2>/dev/null; rm -rf "$T"' EXIT
export HOME="$T/home" XDG_DATA_HOME="$T/home/.local/share" XDG_CONFIG_HOME="$T/home/.config" OB_SCOPED=1
unset OUTPUT_DEFAULT
mkdir -p "$HOME" "$T/sys" "$T/bin"
KIT="$XDG_DATA_HOME/output-browser-gecko"
fail=0
ok() { if [ "$1" = 0 ]; then echo "ok: $2"; else echo "FAIL: $2"; fail=1; fi; }
# A Firefox that writes down what it was started with.
printf '#!/bin/sh\nfor a; do last=$a; done; echo "$last" >> "%s/opened"; env | grep -c OUTPUT_FROM_COMMAND >> "%s/leaks"\n' "$T" "$T" > "$T/sys/firefox"; chmod +x "$T/sys/firefox"
echo 'Version=1' > "$T/sys/application.ini"; echo 1 > "$T/sys/omni.ja"
export FIREFOX_DIR="$T/sys"
opened() { tail -n1 "$T/opened" 2>/dev/null; }
lay() { chmod -R u+w "$T/root" 2>/dev/null; rm -rf "$T/root"; bash "$HERE/packaging/lay-out.sh" "$T/root" "$1" abc1234; chmod -R a-w "$T/root/usr/share"; }
CMD="$T/root/usr/bin/output-browser-gecko"

lay 1.0-1
diff <(grep -v ^Exec= "$HERE/packaging/output-browser-gecko.desktop") \
  <(sed -n '/^\[Desktop Entry\]/,/^DESK/p' "$HERE/install.sh" | grep -v '^Exec=\|^DESK') >/dev/null
ok $? "the package's launcher is the installer's own"

"$CMD" https://one.example & "$CMD" https://two.example & wait
grep -q one.example "$T/opened" && grep -q two.example "$T/opened"; ok $? "a first start, tapped twice, opens both"
[ "$(cat "$KIT/system-build")" = "1.0-1 abc1234" ]; ok $? "and the copy knows its package"
grep -q "(abc1234)" "$KIT/profile/chrome/version.txt"; ok $? "with the version Help shows"
[ -z "$(find "$HOME/.local/bin" "$XDG_DATA_HOME/applications" "$XDG_DATA_HOME/icons" "$XDG_CONFIG_HOME" 2>/dev/null)" ]; ok $? "with no second launcher, command, icons or default browser"
grep -q 'lockPref("outputbrowser.system", true)' "$KIT/firefox/config.js" && grep -q 'lockPref("outputbrowser.updates.check", false)' "$KIT/firefox/config.js"
ok $? "and its own updates are off"

echo mine > "$KIT/profile/kept"
lay 1.1-1
"$KIT/firefox/firefox" >/dev/null 2>&1
sleep 60 & held=$!
bash -c 'exec -a "$1/firefox/open" sleep 60' _ "$KIT" & open=$!; sleep 0.3
"$CMD" https://three.example
[ "$(opened)" = https://three.example ] && grep -q '^1.0-1' "$KIT/system-build"; ok $? "a newer package waits while Output is open"
kill $open $held; wait $open $held 2>/dev/null
"$KIT/run.sh" https://four.example
[ "$(opened)" = https://four.example ] && grep -q '^1.1-1' "$KIT/system-build"; ok $? "and a restart brings it in"
[ "$(cat "$KIT/profile/kept")" = mine ]; ok $? "with the profile kept"
! grep -q '[1-9]' "$T/leaks"; ok $? "and the browser isn't marked as started by the command"

# A disk that is full while a newer package sets up, then has room.
lay 1.2-1
CP=$(command -v cp)
printf '#!/bin/sh\ncase "$*" in *profile/chrome/*) exit 1 ;; esac\nexec "%s" "$@"\n' "$CP" > "$T/bin/cp"; chmod +x "$T/bin/cp"
PATH="$T/bin:$PATH" "$CMD" https://five.example 2>/dev/null
[ "$(opened)" = https://five.example ] && grep -q '^1.1-1' "$KIT/system-build"; ok $? "a failed refresh still opens the copy that was there"
"$CMD" https://six.example; grep -q '^1.2-1' "$KIT/system-build"; ok $? "and is done at the next start"
mv "$KIT" "$T/aside"
PATH="$T/bin:$PATH" "$CMD" https://seven.example 2>/dev/null; [ $? != 0 ] && [ "$(opened)" = https://six.example ]; ok $? "a first set-up that fails says so"
rm -rf "$KIT"; mv "$T/aside" "$KIT"

# The person's own install over it, from a checkout.
OUTPUT_DEFAULT=no bash "$HERE/install.sh" "$KIT" >/dev/null 2>&1
[ ! -e "$KIT/system-build" ] && ! grep -q outputbrowser.system "$KIT/kit/config.js" && ! grep -q OUTPUT_FROM_COMMAND:- "$KIT/run.sh"; ok $? "a person's own install takes over"
was=$(cat "$KIT/run.sh" | cksum); lay 1.3-1; "$CMD" https://eight.example
[ "$(opened)" = https://eight.example ] && [ "$was" = "$(cat "$KIT/run.sh" | cksum)" ] && [ ! -e "$KIT/system-build" ]; ok $? "and the package leaves it alone"
chmod -R u+w "$T/root"
[ $fail = 0 ] && echo "package: all checks passed"
exit $fail

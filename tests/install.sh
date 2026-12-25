#!/usr/bin/env bash
# The install's own promises, checked with a made-up Firefox in a throwaway
# home: a Firefox that changes while it is copied is never kept half old and
# half new, an install that can't finish copying leaves the browser that was
# there whole, and a restart waits for its own window, not another profile's.
#   tests/install.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d) || exit 1; trap 'kill $(jobs -p) 2>/dev/null; rm -rf "$T"' EXIT
export HOME="$T/home" XDG_DATA_HOME="$T/home/.local/share" XDG_CONFIG_HOME="$T/home/.config" OUTPUT_DEFAULT=no
mkdir -p "$HOME" "$T/bin" "$T/sys"
KIT="$XDG_DATA_HOME/output-browser-gecko"
fail=0
ok() { if [ "$1" = 0 ]; then echo "ok: $2"; else echo "FAIL: $2"; fail=1; fi; }
firefox_is() { # the system's Firefox, every file at version $1
  printf '#!/bin/sh\n' > "$T/sys/firefox"; chmod +x "$T/sys/firefox"
  printf 'Version=%s\n' "$1" > "$T/sys/application.ini"
  echo "$1" > "$T/sys/libxul.so"; echo "$1" > "$T/sys/omni.ja"; touch -d "$2" "$T/sys/omni.ja"
}
export FIREFOX_DIR="$T/sys"
CP=$(command -v cp)

firefox_is 1 "2 days ago"
bash "$HERE/install.sh" "$KIT" > "$T/log" 2>&1; ok $? "a first install finishes"
[ "$(cat "$KIT/firefox/libxul.so")" = 1 ]; ok $? "and has the system's Firefox"

# The package manager has replaced some files and not the rest when the copy
# is made; the rest arrive just after.
printf '2\n' > "$T/sys/omni.ja"; touch -d "1 day ago" "$T/sys/omni.ja"
cat > "$T/bin/cp" <<S
#!/bin/sh
"$CP" "\$@"; r=\$?
case "\$*" in *firefox.new*) echo 2 > "$T/sys/libxul.so"; echo Version=2 > "$T/sys/application.ini" ;; esac
exit \$r
S
chmod +x "$T/bin/cp"
PATH="$T/bin:$PATH" bash "$KIT/refresh-firefox.sh" > "$T/log" 2>&1; ok $? "opening while Firefox updates still works"
[ "$(cat "$KIT/firefox/libxul.so")" = "$(cat "$KIT/firefox/omni.ja")" ]; ok $? "and the copy is never half of each"
[ ! -e "$KIT/.output-firefox.new" ] && [ ! -e "$KIT/.output-firefox.old" ]; ok $? "with nothing left over"
bash "$KIT/refresh-firefox.sh" > "$T/log" 2>&1
[ "$(cat "$KIT/firefox/libxul.so")$(cat "$KIT/firefox/omni.ja")" = 22 ]; ok $? "the next start has the new Firefox"

# A disk that fills partway through copying Output's own files.
rm -rf "$T/new"; "$CP" -r "$HERE" "$T/new"; for f in "$T"/new/profile/chrome/*.js; do echo '// newer' >> "$f"; done
cat > "$T/bin/cp" <<S
#!/bin/sh
case "\$*" in *profile/chrome/*) for last; do :; done; "$CP" "$T/new/profile/chrome/asks.js" "\$last"; : > "\$last/groups.js"; echo "cp: No space left on device" >&2; exit 1 ;; esac
exec "$CP" "\$@"
S
was=$(cat "$KIT"/profile/chrome/* | cksum)
PATH="$T/bin:$PATH" bash "$T/new/install.sh" "$KIT" > "$T/log" 2>&1; [ $? != 0 ]; ok $? "an install on a full disk says it failed"
[ "$was" = "$(cat "$KIT"/profile/chrome/* | cksum)" ]; ok $? "and the browser that was there is whole"
[ ! -e "$KIT/incoming" ]; ok $? "with nothing left over from it"
bash "$T/new/install.sh" "$KIT" > "$T/log" 2>&1; tail -n1 "$KIT/profile/chrome/groups.js" | grep -q newer; ok $? "with room again it installs"

# The restart for a waiting Firefox, with another profile's window open.
node -e '
const s = require("fs").readFileSync(process.argv[1], "utf8");
process.stdout.write(eval(/const script = ([\s\S]*?);\n/.exec(s)[1]));' "$HERE/profile/chrome/updates.js" > "$T/restart"
printf '#!/bin/sh\ntouch "%s/reopened"\n' "$T" > "$KIT/run.sh"
printf '#!/bin/sh\nsleep 60 & wait\n' > "$KIT/firefox/other-profile"; chmod +x "$KIT/firefox/other-profile"
"$KIT/firefox/other-profile" & other=$!
sleep 3 & mine=$!
bash -c "$(cat "$T/restart")" output-restart "$KIT" "$mine" &
sleep 1; [ ! -e "$T/reopened" ]; ok $? "a restart waits for this window to close"
for n in $(seq 40); do [ -e "$T/reopened" ] && break; sleep 0.5; done
[ -e "$T/reopened" ]; ok $? "and comes back though another profile's window is open"

# Reset puts settings back and leaves what the person made: a new key for
# something made has to be told apart here too.
node -e '
const s = require("fs").readFileSync(process.argv[1], "utf8"), made = eval(/const MADE = (.*);/.exec(s)[1]);
const o = "outputbrowser.", keeps = ["spaces.list", "spaces.containers", "spaces.pinned", "spaces.folder", "spaces.root", "spaces.colours", "spaces.current", "stacks", "stacks.colours", "stacks.open"];
const goes = ["look.theme", "tabs.shown", "spaces.ownLogins", "spaces.followWorkspace", "newtab.url"];
process.exit(keeps.every(k => made.test(o + k)) && !goes.some(k => made.test(o + k)) ? 0 : 1);' "$HERE/profile/chrome/settings-pages.js"; ok $? "a reset keeps the Spaces and groups a person made"

# Output in a folder of the person's own, with their things beside it under
# the very names Output's parts have.
kill $other 2>/dev/null; pkill -P $other 2>/dev/null
MINE="$T/home/Apps"; SUB="$MINE/output-browser-gecko"
for n in firefox profile profiles/work update kit incoming; do mkdir -p "$MINE/$n"; echo "$n" > "$MINE/$n/theirs"; done
printf '#!/bin/sh\n' > "$MINE/firefox/firefox"; echo theirs > "$MINE/run.sh"
all_of() { (cd "$1" && find . -path ./output-browser-gecko -prune -o -type f -print | sort | xargs cksum); }
theirs=$(all_of "$MINE")
bash "$HERE/install.sh" "$MINE" > "$T/log" 2>&1; ok $? "it installs into a folder that holds other things"
[ -x "$SUB/run.sh" ] && [ "$theirs" = "$(all_of "$MINE")" ]; ok $? "in a folder of its own there, touching none of them"
grep -q "^Exec=\"$SUB/run.sh\"" "$XDG_DATA_HOME/applications/output-browser-gecko.desktop"; ok $? "and the launcher opens that one"
echo kept > "$SUB/profile/places.sqlite"
echo "an older log" > "$SUB/run.log"; chmod 644 "$SUB/run.log"
bash "$HERE/install.sh" "$MINE/" > "$T/log" 2>&1 && [ ! -e "$SUB/output-browser-gecko" ] && [ -f "$SUB/profile/places.sqlite" ]; ok $? "installing there again updates it in place"
[ ! -s "$SUB/run.log" ] && [ "$(stat -c %a "$SUB/run.log")" = 600 ]; ok $? "emptying the older log, which only its owner can read"
bash "$HERE/install.sh" "$SUB" > "$T/log" 2>&1 && [ ! -e "$SUB/output-browser-gecko" ]; ok $? "as does its own update"
mkdir -p "$SUB/firefox-own" "$SUB/firefox.old" "$SUB/firefox.new"
bash "$HERE/uninstall.sh" --all "$MINE" > "$T/log" 2>&1; ok $? "it is removed from there with its profile"
[ ! -e "$SUB" ] && [ "$theirs" = "$(all_of "$MINE")" ]; ok $? "leaving the other things as they were"
bash "$HERE/uninstall.sh" --all "$MINE" > "$T/log" 2>&1; [ $? != 0 ] && [ "$theirs" = "$(all_of "$MINE")" ]; ok $? "and a folder without Output is refused, untouched"
mkdir -p "$SUB"; echo theirs > "$SUB/file"
bash "$HERE/install.sh" "$MINE" > "$T/log" 2>&1; [ $? != 0 ] && [ "$(ls -A "$SUB")" = file ]; ok $? "nor does it install over a folder of that name that isn't its own"

# An Output from before, loose among other things, with no mark.
OLD="$T/home/Old"; mkdir "$OLD"
bash "$HERE/install.sh" "$OLD" > "$T/log" 2>&1 && [ -x "$OLD/run.sh" ]; ok $? "an empty folder is used as it is"
rm "$OLD/.output-browser"; echo kept > "$OLD/profile/places.sqlite"
mkdir -p "$OLD/another-app" "$OLD/update" "$OLD/incoming" "$OLD/profiles/theirs" "$OLD/profiles/p1/chrome"
for n in another-app update incoming profiles/theirs kit; do echo theirs > "$OLD/$n/theirs"; done
touch "$OLD/profiles/p1/chrome/output.uc.js"
mkdir "$OLD/firefox.old" "$OLD/firefox.new" "$OLD/firefox-own"
echo theirs > "$OLD/firefox.old/theirs"; for n in firefox.new firefox-own; do touch "$OLD/$n/output-browser-gecko"; done
theirs=$(find "$OLD" -name theirs -type f | sort)
bash "$HERE/install.sh" "$OLD" > "$T/log" 2>&1 && [ ! -e "$OLD/output-browser-gecko" ] && [ "$(cat "$OLD/profile/places.sqlite")" = kept ]; ok $? "one already loose in a folder is updated where it is"
[ "$theirs" = "$(find "$OLD" -name theirs -type f | sort)" ]; ok $? "with the other things there"
rm "$OLD/.output-browser"; bash "$OLD/uninstall.sh" "$OLD" > "$T/log" 2>&1
bash "$HERE/install.sh" "$OLD" > "$T/log" 2>&1 && [ ! -e "$OLD/output-browser-gecko" ] && [ "$(cat "$OLD/profile/places.sqlite")" = kept ]; ok $? "removed with its profile kept, installing again brings it back"
bash "$OLD/uninstall.sh" --all "$OLD" > "$T/log" 2>&1; ok $? "and it can be removed whole"
[ "$theirs" = "$(find "$OLD" -type f | sort)" ]; ok $? "with only the other things left"
bash "$HERE/uninstall.sh" --all > "$T/log" 2>&1; [ ! -e "$KIT" ]; ok $? "its own folder goes whole"
[ $fail = 0 ] && echo "install: all checks passed"
exit $fail

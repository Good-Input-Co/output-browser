#!/usr/bin/env bash
# How an install brings in Output's own Firefox from a release
# (installer/firefox-release.txt), checked with made-up Firefoxes in a
# throwaway home: a good package is kept for the next start; a failed or cut
# off download, a package that doesn't match its check or doesn't unpack
# whole, and too little disk space all leave the kept Firefox as it was and
# the install working; an install on the system's Firefox is never touched;
# and a Firefox left aside part way is put back.
#   tests/firefox-fetch.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d) || exit 1; trap 'rm -rf "$T"' EXIT
export HOME="$T/home" XDG_DATA_HOME="$T/home/.local/share" XDG_CONFIG_HOME="$T/home/.config" OUTPUT_DEFAULT=no
mkdir -p "$HOME" "$T/bin" "$T/pkgs"
KIT="$XDG_DATA_HOME/output-browser-gecko"
OWN="$KIT/firefox-own"
fail=0
ok() { if [ "$1" = 0 ]; then echo "ok: $2"; else echo "FAIL: $2"; fail=1; fi; }
# A made-up Firefox of Output's own build, at version $2, in folder $1.
own_ff() {
  mkdir -p "$1"; printf '#!/bin/sh\n' > "$1/output-browser"; chmod +x "$1/output-browser"
  printf 'Version=%s\n' "$2" > "$1/application.ini"; echo "$2" > "$1/omni.ja"; echo "$2" > "$1/libxul.so"
}
# Its package, as build/build.sh makes it: one output-browser/ folder.
package() { # version, file, [version inside]
  rm -rf "$T/p"; own_ff "$T/p/output-browser" "${3:-$1}"; tar -cJf "$2" -C "$T/p" output-browser
}
# A copy of the checkout whose firefox-release.txt names $1 with the sha256
# of file $2 at address $3.
release() {
  rm -rf "$T/rel"; mkdir "$T/rel"
  (cd "$HERE" && tar -c --exclude=.git .) | tar -x -C "$T/rel"
  printf '%s %s %s\n' "$1" "$(sha256sum "$2" | cut -d' ' -f1)" "$3" > "$T/rel/installer/firefox-release.txt"
}
kept() { sed -n 's/^Version=//p' "$OWN/application.ini" 2>/dev/null; }
leftovers() { [ ! -e "$KIT/.output-firefox-fetch" ] && [ ! -e "$OWN.old" ]; }

# The install the installer makes: its Firefox kept beside the install.
own_ff "$OWN" 162.0.1
FIREFOX_DIR="$OWN" bash "$HERE/install.sh" "$KIT" > "$T/log" 2>&1; ok $? "an install on Output's own Firefox 162.0.1 finishes"
package 162.0.2 "$T/pkgs/good.tar.xz"

# Each way it can go wrong leaves 162.0.1 kept and the install working.
release 162.0.2 "$T/pkgs/good.tar.xz" "file://$T/pkgs/missing.tar.xz"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "couldn't download" "$T/log"; ok $? "a failed download leaves 162.0.1 and the install works"

# A download stopped part way (curl gives up after writing some of it).
cat > "$T/bin/curl" <<'S'
#!/bin/sh
while [ $# -gt 0 ]; do [ "$1" = -o ] && { printf 'part' > "$2"; }; shift; done
exit 28
S
chmod +x "$T/bin/curl"
release 162.0.2 "$T/pkgs/good.tar.xz" "file://$T/pkgs/good.tar.xz"
PATH="$T/bin:$PATH" FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "couldn't download" "$T/log"; ok $? "a download stopped part way leaves 162.0.1"
rm "$T/bin/curl"

head -c 100 "$T/pkgs/good.tar.xz" > "$T/pkgs/cut.tar.xz"
release 162.0.2 "$T/pkgs/good.tar.xz" "file://$T/pkgs/cut.tar.xz"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "doesn't match its check" "$T/log"; ok $? "a download cut off halfway leaves 162.0.1"

package 162.0.2 "$T/pkgs/other.tar.xz" 162.0.9
release 162.0.2 "$T/pkgs/good.tar.xz" "file://$T/pkgs/other.tar.xz"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "doesn't match its check" "$T/log"; ok $? "a package that isn't the one checked leaves 162.0.1"

package 162.0.2 "$T/pkgs/wrong.tar.xz" 162.0.9
release 162.0.2 "$T/pkgs/wrong.tar.xz" "file://$T/pkgs/wrong.tar.xz"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "didn't unpack whole" "$T/log"; ok $? "a package whose Firefox says another version leaves 162.0.1"

cat > "$T/bin/df" <<'S'
#!/bin/sh
printf 'Filesystem 1024-blocks Used Available Capacity Mounted\n/dev/x 1000000 900000 100000 90%% /\n'
S
chmod +x "$T/bin/df"
release 162.0.2 "$T/pkgs/good.tar.xz" "file://$T/pkgs/good.tar.xz"
PATH="$T/bin:$PATH" FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.1 ] && leftovers && grep -q "too little disk space" "$T/log"; ok $? "too little disk space leaves 162.0.1"
rm "$T/bin/df"

# An install on the system's Firefox is never touched, and fetches nothing.
mkdir -p "$T/sys"; printf '#!/bin/sh\n' > "$T/sys/firefox"; chmod +x "$T/sys/firefox"
printf 'Version=161.0\n' > "$T/sys/application.ini"; echo 161 > "$T/sys/omni.ja"
SK="$T/syskit"
FIREFOX_DIR="$T/sys" bash "$T/rel/install.sh" "$SK" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ ! -e "$SK/firefox-own" ] && [ ! -e "$SK/.output-firefox-fetch" ] && grep -q '^Version=161.0$' "$T/sys/application.ini" && grep -q '^Version=161.0$' "$SK/firefox/application.ini"
ok $? "an install on the system's Firefox fetches nothing and leaves it alone"

# The good package comes in whole, kept for the next start.
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.2 ] && leftovers && [ -x "$OWN/output-browser" ]; ok $? "a good package is kept as Firefox 162.0.2"
bash "$KIT/refresh-firefox.sh" > /dev/null 2>&1
[ "$(sed -n 's/^Version=//p' "$KIT/firefox/application.ini")" = 162.0.2 ]; ok $? "and the next start's copy follows it"
grep -n "Ready:" "$T/log" > /dev/null && [ "$(grep -n "Ready:\|firefox: Firefox 162.0.2 is kept" "$T/log" | tail -1 | grep -c kept)" = 1 ]; ok $? "the Firefox comes last, after Output's files are whole"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1
! grep -q "firefox: Firefox" "$T/log"; ok $? "installing again fetches nothing more"

# A newer kept Firefox is never swapped for an older release's.
package 162.0.1 "$T/pkgs/old.tar.xz"
release 162.0.1 "$T/pkgs/old.tar.xz" "file://$T/pkgs/old.tar.xz"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1
[ "$(kept)" = 162.0.2 ]; ok $? "an older release's Firefox never replaces a newer one"

# A browser that stopped between the two moves: only firefox-own.old is left.
mv "$OWN" "$OWN.old"
FIREFOX_DIR="$OWN" bash "$T/rel/install.sh" "$KIT" > "$T/log" 2>&1; r=$?
[ $r = 0 ] && [ "$(kept)" = 162.0.2 ] && leftovers; ok $? "a Firefox left aside part way is put back"

[ $fail = 0 ] && echo "firefox-fetch: all checks passed"
exit $fail

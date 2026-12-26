#!/usr/bin/env bash
# Sets up Output Browser on the computer's Firefox, without touching that
# Firefox or its profiles:
#   - a private copy of Firefox in <folder>/firefox, with our settings file
#     (config.js) that loads our frame code,
#   - its own profile in <folder>/profile,
#   - its launcher in the app drawer, and the Output icon in the icon theme.
#   bash install.sh [folder]        (default ~/.local/share/output-browser-gecko)
# A folder that already holds other things gets a folder of Output's own
# inside it, output-browser-gecko, so nothing there is mixed with Output's.
# Run it again after changing the kit: it refreshes our files and keeps the
# profile's own data (sign-ins, extensions, history).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# Its own folder. ~/.local/share/output-browser held an earlier engine's
# data and is never touched.
OWN=${XDG_DATA_HOME:-$HOME/.local/share}/output-browser-gecko
DEST=${1:-$OWN}
# Whether Output is, or was, installed straight into a folder: its launcher is
# there, or a profile kept from it, or the mark every install leaves.
has_output() {
  [ -f "$1/.output-browser" ] || grep -qs output-browser-gecko "$1/run.sh" ||
    { [ -f "$1/profile/chrome/output.uc.js" ] && { [ -f "$1/kit/policies.json" ] || [ -f "$1/profile/prefs.js" ]; }; }
}
# Where the system keeps Firefox: Arch and Debian /usr/lib/firefox, Fedora and
# openSUSE /usr/lib64/firefox, ESR builds firefox-esr, Mozilla's tarball /opt.
if [ -z "${FIREFOX_DIR:-}" ]; then
  for d in /usr/lib/firefox /usr/lib64/firefox /usr/lib/firefox-esr /usr/lib64/firefox-esr /opt/firefox; do
    if [ -x "$d/firefox" ] || [ -x "$d/output-browser" ]; then FIREFOX_DIR=$d; break; fi
  done
fi
SRC=${FIREFOX_DIR:-/usr/lib/firefox}
# Output's own Firefox left aside by an update that stopped part way goes
# back before anything looks for it (fetch_firefox, further down).
case "$SRC" in */firefox-own) [ ! -e "$SRC" ] && [ -d "$SRC.old" ] && mv "$SRC.old" "$SRC" && echo "[output-browser] firefox: put the kept Firefox back" ;; esac
# The program is "firefox" in Mozilla's builds and "output-browser" in Output's own.
BIN_NAME=firefox; [ -x "$SRC/firefox" ] || BIN_NAME=output-browser
[ -x "$SRC/$BIN_NAME" ] || { echo "No Firefox found (looked in /usr/lib, /usr/lib64 and /opt). Install firefox, or set FIREFOX_DIR."; exit 1; }
mkdir -p "$DEST"
DEST=$(cd "$DEST" && pwd)
# Output's parts have everyday names (firefox, profile, update), so in a folder
# with other things they could be someone's own. An Output already loose in
# such a folder stays where it is and is updated there.
if [ "$DEST" != "$OWN" ] && [ -n "$(ls -A "$DEST")" ] && ! has_output "$DEST"; then
  DEST="$DEST/output-browser-gecko"
  if [ -n "$(ls -A "$DEST" 2>/dev/null)" ] && ! has_output "$DEST"; then
    echo "$DEST already holds something else. Nothing was changed. Choose another folder."
    exit 1
  fi
  echo "That folder holds other things, so Output goes in a folder of its own: $DEST"
fi
mkdir -p "$DEST/kit"
: > "$DEST/.output-browser"
# The new files are copied beside the old ones first and moved into place
# further down, so a full disk stops the install here, with the browser that
# was there still whole.
IN="$DEST/.output-incoming"
trap 'rm -rf "$IN"' EXIT
rm -rf "$IN"; mkdir "$IN"
cp "$HERE"/profile/chrome/* "$IN/" || { echo "Couldn't copy Output's files to $DEST. Nothing was changed."; exit 1; }
# Output's own files for the Firefox copy, kept with the install so the
# launcher can lay them on a fresh copy without this checkout.
cp "$HERE/autoconfig/config-prefs.js" "$HERE/autoconfig/config.js" "$DEST/kit/"
# Firefox's own policy file: Output's defaults, locked only where Output
# would break (its start page, the hidden toolbar and Firefox View).
sed "s|@START@|file://$DEST/profile/chrome/start.html|" "$HERE/policies/policies.json" > "$DEST/kit/policies.json"
for n in 16 32 48 64 128; do cp "$HERE/icons/hicolor/${n}x${n}/apps/co.goodinput.output.png" "$DEST/kit/default$n.png"; done
# Makes or refreshes the private copy of Firefox. The launcher runs it at
# every start, so the copy follows the system's Firefox: when the system's
# is newer, and the browser is closed, the copy is made again.
cat > "$DEST/refresh-firefox.sh" <<REFRESH
#!/usr/bin/env bash
set -euo pipefail
SRC="$SRC"; DEST="$DEST"; BIN="$BIN_NAME"
REFRESH
cat >> "$DEST/refresh-firefox.sh" <<'REFRESH'
[ -x "$SRC/$BIN" ] || { echo "[output-browser] firefox: none at $SRC, keeping the copy"; exit 0; }
ver() { sed -n 's/^Version=//p' "$1/application.ini" 2>/dev/null | head -1; }
# A newer one by date, or a different build by its own word (application.ini's
# BuildID), is copied: a package unpacked with older file dates still counts.
bid() { sed -n 's/^BuildID=//p' "$1/application.ini" 2>/dev/null | head -1; }
if [ ! -x "$DEST/firefox/$BIN" ] || [ "$SRC/omni.ja" -nt "$DEST/firefox/omni.ja" ] || [ "$(bid "$SRC")" != "$(bid "$DEST/firefox")" ]; then
  if pgrep -f "$DEST/firefox/" >/dev/null 2>&1; then
    echo "[output-browser] firefox: the system has $(ver "$SRC"); the copy follows once the browser is closed"
    exit 0
  fi
  rm -rf "$DEST/.output-firefox.old"
  # The system may be putting its new Firefox in place at this moment, and a
  # copy of half the old one and half the new one never starts. So a copy
  # counts only if the system's files are the same after it as before it.
  # Otherwise the old copy stays, and the next start tries again.
  files() { (cd "$SRC" && find . -type f -printf '%P %s %T@ %C@\n' | sort | cksum); }
  whole=no
  for try in 1 2 3; do
    rm -rf "$DEST/.output-firefox.new"
    before=$(files)
    if cp -a "$SRC" "$DEST/.output-firefox.new" && sleep 1 && [ "$before" = "$(files)" ]; then whole=yes; break; fi
    [ -x "$DEST/firefox/$BIN" ] && break
    sleep 5
  done
  if [ $whole = yes ]; then
    [ -d "$DEST/firefox" ] && mv "$DEST/firefox" "$DEST/.output-firefox.old"
    mv "$DEST/.output-firefox.new" "$DEST/firefox"
    rm -rf "$DEST/.output-firefox.old" "$DEST/profile/startupCache"
    echo "[output-browser] firefox: copy is now $(ver "$DEST/firefox")"
  else
    rm -rf "$DEST/.output-firefox.new"
    [ -x "$DEST/firefox/$BIN" ] || { echo "[output-browser] firefox: couldn't copy the system's; try again in a minute"; exit 1; }
    echo "[output-browser] firefox: the system's is changing or didn't copy; staying on $(ver "$DEST/firefox")"
  fi
fi
# Output's files, laid on every time: a fresh copy has none, and an install
# may have changed them.
F="$DEST/firefox"
# The program under the browser's own name (a second name for the same
# file), so nothing matches it to the system's Firefox by its file name.
ln -f "$F/$BIN" "$F/output-browser-gecko"
# Mozilla's own Firefox starts through a small launcher that runs the program
# named like itself plus -bin, so that name is given too.
[ -x "$F/$BIN-bin" ] && ln -f "$F/$BIN-bin" "$F/output-browser-gecko-bin"
mkdir -p "$F/defaults/pref" "$F/distribution" "$F/browser/chrome/icons/default"
cp "$DEST/kit/config-prefs.js" "$F/defaults/pref/"
cp "$DEST/kit/config.js" "$F/config.js"
cp "$DEST/kit/policies.json" "$F/distribution/policies.json"
# Firefox's own window icons, which the dock falls back to, become ours.
for n in 16 32 48 64 128; do cp "$DEST/kit/default$n.png" "$F/browser/chrome/icons/default/default$n.png"; done
REFRESH
chmod +x "$DEST/refresh-firefox.sh"
# Output's own Firefox, when the install runs on one, comes from Output's
# releases. installer/firefox-release.txt names the release's Firefox:
#   <version> <sha256 of the package> [address]
# When the kept Firefox (<folder>/firefox-own) is older, the package is
# downloaded, checked against that sha256, unpacked and moved in whole. An
# update from inside Output runs this file, so this is how an older Output's
# update brings the new Firefox. Anything that goes wrong leaves the kept
# Firefox as it was and the install carries on; the system's Firefox is
# never touched. The launcher copies the new one in at the next start.
OWN_FF="$DEST/firefox-own"
fetch_firefox() {
  local spec want sum url have tmp free
  # A browser that stopped between the two moves below left the old one aside.
  if [ ! -e "$OWN_FF" ] && [ -d "$OWN_FF.old" ]; then mv "$OWN_FF.old" "$OWN_FF" && echo "[output-browser] firefox: put the kept Firefox back"; fi
  [ "$SRC" = "$OWN_FF" ] || return 0
  # Output's own updater has brought and checked the release's Firefox itself.
  [ "${OUTPUT_FIREFOX_FETCH:-yes}" = no ] && return 0
  spec=$(grep -v '^#' "$HERE/installer/firefox-release.txt" 2>/dev/null | head -1) || true
  read -r want sum url <<< "$spec" || true
  [ -n "${want:-}" ] && [ -n "${sum:-}" ] || return 0
  url=${url:-https://github.com/Good-Input-Co/output-browser/releases/download/v$(tr -d ' \n' < "$HERE/VERSION")/output-browser-$want.en-US.linux-x86_64.tar.xz}
  have=$(sed -n 's/^Version=//p' "$OWN_FF/application.ini" 2>/dev/null | head -1)
  [ "$have" = "$want" ] && return 0
  [ "$(printf '%s\n%s\n' "$have" "$want" | sort -V | tail -1)" = "$want" ] || return 0
  command -v curl >/dev/null || { echo "[output-browser] firefox: no curl, so Firefox $want waits for the installer"; return 0; }
  # The package, unpacked, and the Firefox it replaces for a moment: about
  # 600 MB.
  free=$(df -Pk "$DEST" 2>/dev/null | awk 'NR==2 { print $4 }')
  if [ -n "$free" ] && [ "$free" -lt 600000 ]; then echo "[output-browser] firefox: too little disk space for Firefox $want; staying on $have"; return 0; fi
  tmp="$DEST/.output-firefox-fetch"
  rm -rf "$tmp"; mkdir -p "$tmp/ff"
  if ! curl -fsSL --retry 2 --connect-timeout 20 --max-time 600 -o "$tmp/pkg" "$url"; then
    echo "[output-browser] firefox: couldn't download Firefox $want; staying on $have"; rm -rf "$tmp"; return 0
  fi
  if [ "$(sha256sum "$tmp/pkg" | cut -d' ' -f1)" != "$sum" ]; then
    echo "[output-browser] firefox: the download of Firefox $want doesn't match its check; staying on $have"; rm -rf "$tmp"; return 0
  fi
  if ! tar -xJf "$tmp/pkg" -C "$tmp/ff" --strip-components=1 2>/dev/null ||
     [ "$(sed -n 's/^Version=//p' "$tmp/ff/application.ini" 2>/dev/null | head -1)" != "$want" ] || [ ! -x "$tmp/ff/output-browser" ]; then
    echo "[output-browser] firefox: Firefox $want didn't unpack whole; staying on $have"; rm -rf "$tmp"; return 0
  fi
  rm -f "$tmp/pkg"
  rm -rf "$OWN_FF.old"
  if mv "$OWN_FF" "$OWN_FF.old" && mv "$tmp/ff" "$OWN_FF"; then
    rm -rf "$OWN_FF.old"
    echo "[output-browser] firefox: Firefox $want is kept for the next start (was $have)"
  else
    [ -e "$OWN_FF" ] || mv "$OWN_FF.old" "$OWN_FF"
    echo "[output-browser] firefox: couldn't move Firefox $want in; staying on $have"
  fi
  rm -rf "$tmp"
}
"$DEST/refresh-firefox.sh"
mkdir -p "$DEST/profile/chrome"
mv -f "$IN"/* "$DEST/profile/chrome/"
# The app icon, for Output's own pages (Help shows it).
cp "$HERE/icons/hicolor/scalable/apps/co.goodinput.output.svg" "$DEST/profile/chrome/output-icon.svg"
# Output's version (VERSION) and, from a git checkout, its commit.
V=$(tr -d ' \n' < "$HERE/VERSION" 2>/dev/null || true)
# A checkout names its commit, and "+changes" when its files differ from it; a
# download (a release, the installer, an update) carries it in commit.txt.
# (Only Output's own checkout: a folder inside some other repository isn't one.)
C=""
[ "$(git -C "$HERE" rev-parse --show-toplevel 2>/dev/null)" = "$(cd "$HERE" && pwd -P)" ] && C=$(git -C "$HERE" rev-parse --short HEAD 2>/dev/null || true)
if [ -n "$C" ]; then
  git -C "$HERE" diff --quiet HEAD -- 2>/dev/null || C="$C+changes"
else
  C=$(tr -d ' \n' < "$HERE/profile/commit.txt" 2>/dev/null || true)
  case "$C" in *'$'*|*Format*) C="" ;; esac
fi
echo "${V:-0.0.0}${C:+ ($C)}" > "$DEST/profile/chrome/version.txt"
# Firefox keeps compiled copies of the code it loads; drop them so the files
# just copied are the ones it runs.
rm -rf "$DEST/profile/startupCache"
# A browser left running keeps the old scripts and writes them back into
# that cache as it quits, so the next fresh start clears it again (run.sh).
date +%s%N > "$DEST/chrome-stamp"
# Older versions wrote page names in the log, those of private windows too.
# An update restarts without the launcher, so the log is made private here too.
[ ! -f "$DEST/run.log" ] || { : > "$DEST/run.log"; chmod 600 "$DEST/run.log"; }
rm -f "$DEST/run.log.old"
sed "s|@START@|file://$DEST/profile/chrome/start.html|" "$HERE/profile/user.js" > "$DEST/profile/user.js"
cat > "$DEST/run.sh" <<RUN
#!/usr/bin/env bash
# The name the desktop knows the browser by: its media player, its windows and
# its Card name output-browser-gecko, not Firefox.
export MOZ_APP_REMOTINGNAME=output-browser-gecko
# The browser keeps its own look, apart from the desktop's colour scheme: the
# toolkit underneath draws with a plain dark theme instead of the one the
# desktop hands to every app, and the profile pins every system colour.
export GTK_THEME=Adwaita:dark
# The desktop's session restore must never start the program on its own: it
# would come up without this script, on Firefox's default profile under the
# name firefox. Without a session manager to register with, it isn't saved
# into the desktop session; the browser brings back its own tabs when opened.
unset SESSION_MANAGER
# Another of Output's profiles (the Profiles page starts it): OB_PROFILE
# names its folder under profiles/. It gets this install's browser files,
# copied fresh each start, and the same settings file.
PROF="\${OB_PROFILE:-$DEST/profile}"
case "\$PROF" in "$DEST/profile"|"$DEST/profiles/"*) ;; *) PROF="$DEST/profile" ;; esac
if [ "\$PROF" != "$DEST/profile" ]; then
  mkdir -p "\$PROF/chrome"
  for f in "$DEST/profile/chrome/"*; do case "\$f" in */ob-data.js) ;; *) cp -r "\$f" "\$PROF/chrome/" ;; esac; done
  cp "$DEST/profile/user.js" "\$PROF/user.js"
  readlink "\$PROF/lock" >/dev/null 2>&1 || rm -rf "\$PROF/startupCache"
fi
# The dock matches a window to its launcher by the systemd scope it runs in,
# then by its program's file name. Both say output-browser-gecko, never
# firefox: its own app scope, and the program under its own name.
# The scope's description is given: without one the system's journal would
# write down the whole command, and the address in it.
if [ -z "\${OB_SCOPED:-}" ] && command -v systemd-run >/dev/null && command -v systemd-escape >/dev/null; then
  UNIT="app-\$(systemd-escape output-browser-gecko)-\$\$.scope"
  OB_SCOPED=1 exec systemd-run --user --scope --quiet --collect --description="Output Browser" --unit="\$UNIT" "\$0" "\$@"
fi
# Log lines go to run.log beside this file, appended (a second launch while
# one runs must not cut the first one's log); it starts over past 5 MB. No
# line names a page, a site, a file, a group or a Space.
LOG="$DEST/run.log"
[ -f "\$LOG" ] && [ "\$(stat -c %s "\$LOG")" -gt 5000000 ] && mv "\$LOG" "\$LOG.old"
touch "\$LOG" && chmod 600 "\$LOG"
echo "--- start \$(date -Is)" >> "\$LOG"
# --group NAME URL...: those sites open together as one group (Search's
# "Open all as a group"). --stack is the older name and still works. It goes to the browser as one request in the start
# page's address, which the browser reads and closes.
if { [ "\${1:-}" = "--group" ] || [ "\${1:-}" = "--stack" ]; } && [ \$# -ge 3 ] && command -v python3 >/dev/null; then
  NAME="\$2"; shift 2
  REQ=\$(python3 -c 'import json,sys,time,urllib.parse; print(urllib.parse.quote(json.dumps({"c":"openStack","id":"x%x"%time.time_ns(),"t":sys.argv[1],"urls":sys.argv[2:]})))' "\$NAME" "\$@")
  set -- "file://$DEST/profile/chrome/start.html#ob=\$REQ"
elif [ "\${1:-}" = "--group" ] || [ "\${1:-}" = "--stack" ]; then
  shift \$(( \$# < 2 ? \$# : 2 ))
fi
# Opened again while the last one is still closing: this waits for it to
# finish (config.js says which one that is), up to the minute Firefox gives
# itself. Firefox alone would wait five seconds, then say it is already
# running and lose the link.
for _ in \$(seq 700); do
  OLD=\$(cat "\$PROF/ob-closing" 2>/dev/null) && [ -n "\$OLD" ] || break
  [ "\$(readlink "\$PROF/lock" 2>/dev/null | sed 's/.*+//')" = "\$OLD" ] || break
  { tr '\\0' ' ' < "/proc/\$OLD/cmdline"; } 2>/dev/null | grep -qF "$DEST/firefox/" || break
  sleep 0.1
done
# The desktop's Workspaces and the current one, for Space follows Workspace,
# kept in workspace.json beside this file while the browser runs. The helper
# is given this script's process, which becomes the browser's just below,
# and the profile, whose lock names the browser again after a restart.
if command -v python3 >/dev/null && command -v busctl >/dev/null && command -v dbus-monitor >/dev/null; then
  python3 "$DEST/workspace-helper.py" "$DEST/workspace.json" "\$\$" "\$PROF" >> "\$LOG" 2>&1 &
fi
# Firefox keeps ready-made copies of the browser's own scripts and styles.
# The first start after an install with no copy of the browser running throws
# them away, so a browser that was still open at install time can't bring the
# old ones back.
if ! cmp -s "$DEST/chrome-stamp" "$DEST/cache-stamp" 2>/dev/null; then
  PID=\$(readlink "\$PROF/lock" 2>/dev/null | sed 's/.*+//')
  if [ -z "\$PID" ] || ! kill -0 "\$PID" 2>/dev/null; then
    rm -rf "\$PROF/startupCache"
    cp "$DEST/chrome-stamp" "$DEST/cache-stamp" 2>/dev/null || true
  fi
fi
# The copy follows the system's Firefox (refresh-firefox.sh).
"$DEST/refresh-firefox.sh" >> "\$LOG" 2>&1 || true
# A browser already running takes the address in its own window: the
# remoting name and the profile keep it apart from any other Firefox.
exec "$DEST/firefox/output-browser-gecko" --name output-browser-gecko --class output-browser-gecko \\
  --profile "\$PROF" "\$@" >> "\$LOG" 2>&1
RUN
chmod +x "$DEST/run.sh"
cp "$HERE/helper/workspace-helper.py" "$DEST/workspace-helper.py"
# Help's Uninstall runs this copy once the browser has closed.
cp "$HERE/uninstall.sh" "$DEST/uninstall.sh"
# The app's icon: the Output icon set, installed into the user's icon theme.
ICONS=${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor
mkdir -p "$ICONS"
cp -r "$HERE/icons/hicolor/." "$ICONS/"
rm -f "$DEST/output-browser.svg"
command -v gtk-update-icon-cache >/dev/null && gtk-update-icon-cache -f -t "$ICONS" >/dev/null 2>&1 || true
cat > "$DEST/output-browser-gecko.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Output Browser
Comment=Browse the web
Exec="$DEST/run.sh" %u
Icon=co.goodinput.output
Terminal=false
Categories=Network;WebBrowser;
MimeType=text/html;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
StartupNotify=true
StartupWMClass=output-browser-gecko
DESK
# The launcher goes in the app drawer every time: the dock finds the browser's
# name and icon through it, and without it shows Firefox's.
APPS=${XDG_DATA_HOME:-$HOME/.local/share}/applications
mkdir -p "$APPS"
cp "$DEST/output-browser-gecko.desktop" "$APPS/"
# A launcher the desktop made for the bare program (Open with, or a default
# chosen by its path) starts it without its profile and looks, as a plain
# Firefox. Such a launcher is pointed at run.sh instead, so whatever was
# chosen with it still opens this browser.
for f in "$APPS"/userapp-*.desktop; do
  [ -f "$f" ] || continue
  if grep -q "^Exec=.*$DEST/firefox/output-browser-gecko" "$f"; then
    sed -i "s|^Exec=.*|Exec=\"$DEST/run.sh\" %u|; s|^Name=.*|Name=Output Browser|; s|^Icon=.*|Icon=co.goodinput.output|" "$f"
    grep -q '^StartupWMClass=' "$f" || echo "StartupWMClass=output-browser-gecko" >> "$f"
    echo "Repaired $(basename "$f"): it now opens Output Browser through run.sh"
  fi
done
command -v update-desktop-database >/dev/null && update-desktop-database "$APPS" >/dev/null 2>&1 || true
# Plasma's dock finds launchers through its own cache (sycoca), which a new
# file doesn't always reach by itself; without it the dock matches the
# program, firefox, to the system's Firefox launcher.
for k in kbuildsycoca6 kbuildsycoca5; do command -v $k >/dev/null && { $k >/dev/null 2>&1 || true; break; }; done
# Offered once as the default browser, so links from other apps open here.
# Asked only at a terminal and only when it isn't already the default; the
# answer is kept, so later installs don't ask again. OUTPUT_DEFAULT=yes or no
# answers without asking. Written into mimeapps.list directly (xdg-settings
# needs tools some systems lack) and Plasma's own browser setting.
MIMEAPPS=${XDG_CONFIG_HOME:-$HOME/.config}/mimeapps.list
ASKED="$DEST/default-browser-asked"
# Every default-apps list counts: the desktop's own (kde-mimeapps.list on
# Plasma) is read before mimeapps.list, so each one that exists is written.
mime_lists() { echo "$MIMEAPPS"; ls "${MIMEAPPS%/*}"/*-mimeapps.list 2>/dev/null || true; }
make_default() {
  touch "$MIMEAPPS"
  for L in $(mime_lists); do
    grep -q '^\[Default Applications\]' "$L" || printf '\n[Default Applications]\n' >> "$L"
    # Only the Default Applications lines for web pages change; the rest stays.
    awk -v app=output-browser-gecko.desktop '
      /^\[/ { sec = $0 }
      sec == "[Default Applications]" && /^(text\/html|application\/xhtml\+xml|x-scheme-handler\/https?)=/ { next }
      { print }
      $0 == "[Default Applications]" && !done { done = 1
        print "text/html=" app; print "application/xhtml+xml=" app
        print "x-scheme-handler/http=" app; print "x-scheme-handler/https=" app }
    ' "$L" > "$L.new" && mv "$L.new" "$L"
  done
  for k in kwriteconfig6 kwriteconfig5; do command -v $k >/dev/null && { $k --file kdeglobals --group General --key BrowserApplication output-browser-gecko.desktop || true; break; }; done
  echo "Output Browser is now the default browser."
}
is_default() { for L in $(mime_lists); do grep -q '^x-scheme-handler/https=output-browser-gecko.desktop' "$L" 2>/dev/null || return 1; done; }
ANSWER=${OUTPUT_DEFAULT:-}
if [ -z "$ANSWER" ] && ! is_default && [ ! -f "$ASKED" ] && [ -t 0 ]; then
  read -r -p "Make Output Browser the default browser, so links from other apps open in it? [Y/n] " ANSWER || ANSWER=n
  case "$ANSWER" in [nN]*) ANSWER=no ;; *) ANSWER=yes ;; esac
  echo "$ANSWER" > "$ASKED"
fi
# A yes given before is finished where a list still names another browser,
# but only while some list still names Output: a browser picked since in the
# desktop's settings is kept.
if [ -z "$ANSWER" ] && [ "$(cat "$ASKED" 2>/dev/null)" = yes ] &&
   grep -qs '^x-scheme-handler/https=output-browser-gecko.desktop' $(mime_lists); then ANSWER=yes; fi
case "$ANSWER" in [yY]*) is_default || make_default ;; esac
# On the PATH as output-browser-gecko, for Search and other apps.
BIN="$HOME/.local/bin"; mkdir -p "$BIN"; ln -sf "$DEST/run.sh" "$BIN/output-browser-gecko"
echo "Ready: $DEST/run.sh"
# Last of all, once Output's files are whole: the Firefox download can take
# minutes, and a browser closed or a computer asleep in that time must not
# leave new files under old scripts.
fetch_firefox || true

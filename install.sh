#!/usr/bin/env bash
# Sets up Output Browser on the computer's Firefox, without touching that
# Firefox or its profiles:
#   - a private copy of Firefox in <folder>/firefox, with our settings file
#     (config.js) that loads our frame code,
#   - its own profile in <folder>/profile,
#   - its launcher in the app drawer, and the Output icon in the icon theme.
#   bash install.sh [folder]        (default ~/.local/share/output-browser-gecko)
# Run it again after changing the kit: it refreshes our files and keeps the
# profile's own data (sign-ins, extensions, history).
# Run from a system package (packaging/), it makes this person's copy only: the
# launcher, command, icons and updates are the package's, and nothing is asked.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
SYSTEM=""; [ -f "$HERE/system-build" ] && { SYSTEM=1; OUTPUT_DEFAULT=no; }
# Its own folder. ~/.local/share/output-browser held an earlier engine's
# data and is never touched.
DEST=${1:-${XDG_DATA_HOME:-$HOME/.local/share}/output-browser-gecko}
# Where the system keeps Firefox: Arch and Debian /usr/lib/firefox, Fedora and
# openSUSE /usr/lib64/firefox, ESR builds firefox-esr, Mozilla's tarball /opt.
if [ -z "${FIREFOX_DIR:-}" ]; then
  for d in /usr/lib/firefox /usr/lib64/firefox /usr/lib/firefox-esr /usr/lib64/firefox-esr /opt/firefox; do
    if [ -x "$d/firefox" ] || [ -x "$d/output-browser" ]; then FIREFOX_DIR=$d; break; fi
  done
fi
SRC=${FIREFOX_DIR:-/usr/lib/firefox}
# The program is "firefox" in Mozilla's builds and "output-browser" in Output's own.
BIN_NAME=firefox; [ -x "$SRC/firefox" ] || BIN_NAME=output-browser
[ -x "$SRC/$BIN_NAME" ] || { echo "No Firefox found (looked in /usr/lib, /usr/lib64 and /opt). Install firefox, or set FIREFOX_DIR."; exit 1; }
# cp -f throughout: files copied from a read-only package stay read-only, and
# the next set-up has to replace them.
mkdir -p "$DEST/kit"
# The new files are copied beside the old ones first and moved into place
# further down, so a full disk stops the install here, with the browser that
# was there still whole.
IN="$DEST/incoming"
trap 'rm -rf "$IN"' EXIT
rm -rf "$IN"; mkdir "$IN"
cp -f "$HERE"/profile/chrome/* "$IN/" || { echo "Couldn't copy Output's files to $DEST. Nothing was changed."; exit 1; }
# Output's own files for the Firefox copy, kept with the install so the
# launcher can lay them on a fresh copy without this checkout.
cp -f "$HERE/autoconfig/config-prefs.js" "$HERE/autoconfig/config.js" "$DEST/kit/"
chmod u+w "$DEST/kit/config.js"
# A package's copy is updated and removed with the system, so Settings and Help
# leave those out, and Output never asks GitHub.
[ -z "$SYSTEM" ] || cat >> "$DEST/kit/config.js" <<'CONF'
lockPref("outputbrowser.system", true);
lockPref("outputbrowser.updates.check", false);
CONF
# Firefox's own policy file: Output's defaults, locked only where Output
# would break (its start page, the hidden toolbar and Firefox View).
sed "s|@START@|file://$DEST/profile/chrome/start.html|" "$HERE/policies/policies.json" > "$DEST/kit/policies.json"
for n in 16 32 48 64 128; do cp -f "$HERE/icons/hicolor/${n}x${n}/apps/co.goodinput.output.png" "$DEST/kit/default$n.png"; done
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
if [ ! -x "$DEST/firefox/$BIN" ] || [ "$SRC/omni.ja" -nt "$DEST/firefox/omni.ja" ]; then
  if pgrep -f "$DEST/firefox/" >/dev/null 2>&1; then
    echo "[output-browser] firefox: the system has $(ver "$SRC"); the copy follows once the browser is closed"
    exit 0
  fi
  rm -rf "$DEST/firefox.old"
  # The system may be putting its new Firefox in place at this moment, and a
  # copy of half the old one and half the new one never starts. So a copy
  # counts only if the system's files are the same after it as before it.
  # Otherwise the old copy stays, and the next start tries again.
  files() { (cd "$SRC" && find . -type f -printf '%P %s %T@ %C@\n' | sort | cksum); }
  whole=no
  for try in 1 2 3; do
    rm -rf "$DEST/firefox.new"
    before=$(files)
    if cp -a "$SRC" "$DEST/firefox.new" && sleep 1 && [ "$before" = "$(files)" ]; then whole=yes; break; fi
    [ -x "$DEST/firefox/$BIN" ] && break
    sleep 5
  done
  if [ $whole = yes ]; then
    [ -d "$DEST/firefox" ] && mv "$DEST/firefox" "$DEST/firefox.old"
    mv "$DEST/firefox.new" "$DEST/firefox"
    rm -rf "$DEST/firefox.old" "$DEST/profile/startupCache"
    echo "[output-browser] firefox: copy is now $(ver "$DEST/firefox")"
  else
    rm -rf "$DEST/firefox.new"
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
cp -f "$DEST/kit/config-prefs.js" "$F/defaults/pref/"
cp -f "$DEST/kit/config.js" "$F/config.js"
cp -f "$DEST/kit/policies.json" "$F/distribution/policies.json"
# Firefox's own window icons, which the dock falls back to, become ours.
for n in 16 32 48 64 128; do cp -f "$DEST/kit/default$n.png" "$F/browser/chrome/icons/default/default$n.png"; done
REFRESH
chmod +x "$DEST/refresh-firefox.sh"
"$DEST/refresh-firefox.sh"
mkdir -p "$DEST/profile/chrome"
mv -f "$IN"/* "$DEST/profile/chrome/"
# The app icon, for Output's own pages (Help shows it).
cp -f "$HERE/icons/hicolor/scalable/apps/co.goodinput.output.svg" "$DEST/profile/chrome/output-icon.svg"
# Output's version (VERSION) and, from a git checkout, its commit.
V=$(tr -d ' \n' < "$HERE/VERSION" 2>/dev/null || true)
if [ -n "$SYSTEM" ]; then C=$(cut -s -d' ' -f2 "$HERE/system-build"); else C=$(git -C "$HERE" rev-parse --short HEAD 2>/dev/null || true); fi
echo "${V:-0.0.0}${C:+ ($C)}" > "$DEST/profile/chrome/version.txt"
# Firefox keeps compiled copies of the code it loads; drop them so the files
# just copied are the ones it runs.
rm -rf "$DEST/profile/startupCache"
# A browser left running keeps the old scripts and writes them back into
# that cache as it quits, so the next fresh start clears it again (run.sh).
date +%s%N > "$DEST/chrome-stamp"
sed "s|@START@|file://$DEST/profile/chrome/start.html|" "$HERE/profile/user.js" > "$DEST/profile/user.js"
cat > "$DEST/run.sh" <<RUN
#!/usr/bin/env bash
$([ -z "$SYSTEM" ] || cat <<FROM
# Started directly (a restart, another profile): the package's command first
# brings this copy up to the package, then comes back.
if [ -z "\${OUTPUT_FROM_COMMAND:-}" ] && [ -x "${OUTPUT_COMMAND:-/usr/bin/output-browser-gecko}" ]; then
  exec "${OUTPUT_COMMAND:-/usr/bin/output-browser-gecko}" "\$@"
fi
FROM
)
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
  for f in "$DEST/profile/chrome/"*; do case "\$f" in */ob-data.js) ;; *) cp -f -r "\$f" "\$PROF/chrome/" ;; esac; done
  cp -f "$DEST/profile/user.js" "\$PROF/user.js"
  readlink "\$PROF/lock" >/dev/null 2>&1 || rm -rf "\$PROF/startupCache"
fi
# The dock matches a window to its launcher by the systemd scope it runs in,
# then by its program's file name. Both say output-browser-gecko, never
# firefox: its own app scope, and the program under its own name.
if [ -z "\${OB_SCOPED:-}" ] && command -v systemd-run >/dev/null && command -v systemd-escape >/dev/null; then
  UNIT="app-\$(systemd-escape output-browser-gecko)-\$\$.scope"
  OB_SCOPED=1 exec systemd-run --user --scope --quiet --collect --unit="\$UNIT" "\$0" "\$@"
fi
# Log lines go to run.log beside this file, appended (a second launch while
# one runs must not cut the first one's log); it starts over past 5 MB.
LOG="$DEST/run.log"
[ -f "\$LOG" ] && [ "\$(stat -c %s "\$LOG")" -gt 5000000 ] && mv "\$LOG" "\$LOG.old"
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
# The desktop's Workspaces and the current one, for Space follows Workspace,
# kept in workspace.json beside this file while the browser runs. The helper
# is given this script's process, which becomes the browser's just below.
if command -v python3 >/dev/null && command -v busctl >/dev/null && command -v dbus-monitor >/dev/null; then
  python3 "$DEST/workspace-helper.py" "$DEST/workspace.json" "\$\$" >> "\$LOG" 2>&1 &
fi
# Firefox keeps ready-made copies of the browser's own scripts and styles.
# The first start after an install with no copy of the browser running throws
# them away, so a browser that was still open at install time can't bring the
# old ones back.
if ! cmp -s "$DEST/chrome-stamp" "$DEST/cache-stamp" 2>/dev/null; then
  PID=\$(readlink "\$PROF/lock" 2>/dev/null | sed 's/.*+//')
  if [ -z "\$PID" ] || ! kill -0 "\$PID" 2>/dev/null; then
    rm -rf "\$PROF/startupCache"
    cp -f "$DEST/chrome-stamp" "$DEST/cache-stamp" 2>/dev/null || true
  fi
fi
# The copy follows the system's Firefox (refresh-firefox.sh).
"$DEST/refresh-firefox.sh" >> "\$LOG" 2>&1 || true
# Not handed on to the browser, whose own restarts are direct starts again.
unset OUTPUT_FROM_COMMAND
# A browser already running takes the address in its own window: the
# remoting name and the profile keep it apart from any other Firefox.
exec "$DEST/firefox/output-browser-gecko" --name output-browser-gecko --class output-browser-gecko \\
  --profile "\$PROF" "\$@" >> "\$LOG" 2>&1
RUN
chmod +x "$DEST/run.sh"
cp -f "$HERE/helper/workspace-helper.py" "$DEST/workspace-helper.py"
# Help's Uninstall runs this copy once the browser has closed.
cp -f "$HERE/uninstall.sh" "$DEST/uninstall.sh"
if [ -n "$SYSTEM" ]; then
  # Last, so a set-up that stopped part way is done again at the next start.
  cp -f "$HERE/system-build" "$DEST/system-build"
  echo "Ready: $DEST/run.sh"
  exit 0
fi
rm -f "$DEST/system-build"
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

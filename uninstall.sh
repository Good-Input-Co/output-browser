#!/usr/bin/env bash
# Removes Output Browser: its launcher, its command, its icons and its private
# copy of Firefox (and the one the installer brought, if any). The profile (sign-ins, bookmarks, history, extensions) is
# kept unless --all is given.
#   bash uninstall.sh [--all] [folder]   (default ~/.local/share/output-browser-gecko)
set -euo pipefail
ALL=0
[ "${1:-}" = "--all" ] && { ALL=1; shift; }
DATA=${XDG_DATA_HOME:-$HOME/.local/share}
OWN=$DATA/output-browser-gecko
DEST=${1:-$OWN}
# As install.sh tells it: Output straight in a folder, or in one of its own
# inside it. A folder with neither is left alone.
has_output() {
  [ -f "$1/.output-browser" ] || grep -qs output-browser-gecko "$1/run.sh" ||
    { [ -f "$1/profile/chrome/output.uc.js" ] && { [ -f "$1/kit/policies.json" ] || [ -f "$1/profile/prefs.js" ]; }; }
}
[ -d "$DEST" ] && DEST=$(cd "$DEST" && pwd)
if [ "$DEST" != "$OWN" ] && ! has_output "$DEST"; then
  has_output "$DEST/output-browser-gecko" || { echo "Output Browser isn't in $DEST. Nothing was removed."; exit 1; }
  DEST="$DEST/output-browser-gecko"
fi
if pgrep -f "$DEST/firefox/" >/dev/null 2>&1; then
  echo "Stopped: Output Browser is running. Quit it fully, then run this again."
  exit 1
fi
rm -f "$DATA/applications/output-browser-gecko.desktop" "$HOME/.local/bin/output-browser-gecko"
find "$DATA/icons/hicolor" -name 'co.goodinput.output*' -delete 2>/dev/null || true
command -v gtk-update-icon-cache >/dev/null && gtk-update-icon-cache -f -t "$DATA/icons/hicolor" >/dev/null 2>&1 || true
# Its copy of Firefox is known by the name the launcher starts it under, so a
# Firefox someone has put in this folder since stays.
if [ "$DEST" = "$OWN" ]; then rm -rf "$DEST/firefox" "$DEST/firefox-own" "$DEST/firefox-own.old" "$DEST/.output-firefox-fetch"
elif [ -e "$DEST/firefox/output-browser-gecko" ]; then rm -rf "$DEST/firefox"; fi
rm -rf "$DEST/refresh-firefox.sh" "$DEST/run.sh" "$DEST/workspace-helper.py" "$DEST/output-browser-gecko.desktop"
if [ "$ALL" = 1 ]; then
  if [ "$DEST" = "$OWN" ] || { [ "${DEST##*/}" = output-browser-gecko ] && [ -f "$DEST/.output-browser" ]; }; then
    rm -rf "$DEST"
  else
    # A folder the person chose may hold things of their own beside Output's:
    # only what Output makes goes, then the folder if that leaves it empty.
    # Folders with everyday names go only with Output's own files in them.
    for p in "$DEST/profile" "$DEST/profiles"/*; do
      if [ -f "$p/chrome/output.uc.js" ]; then rm -rf "$p"; fi
    done
    for f in config-prefs.js config.js policies.json default16.png default32.png default48.png default64.png default128.png; do
      rm -f "$DEST/kit/$f"
    done
    for f in firefox-own firefox-own.old firefox.old firefox.new; do
      if [ -e "$DEST/$f/output-browser-gecko" ] || [ -x "$DEST/$f/output-browser" ]; then rm -rf "${DEST:?}/$f"; fi
    done
    rm -rf "$DEST/update"/output-*
    rmdir "$DEST/profiles" "$DEST/kit" "$DEST/update" 2>/dev/null || true
    for own in .output-incoming .output-update .output-firefox-fetch .output-firefox.old .output-firefox.new .output-browser profiles.json profiles.json.tmp \
      site-icons saved-sites.json saved-sites.json.tmp workspace.json run.log run.log.old \
      cache-stamp chrome-stamp default-browser-asked output-browser.svg uninstall.sh; do
      rm -rf "${DEST:?}/$own"
    done
    rmdir "$DEST" 2>/dev/null || true
  fi
  echo "Removed Output Browser and its profile."
  if [ -d "$DEST" ]; then echo "What else was in $DEST is still there."; fi
else
  echo "Removed Output Browser. Your profile is kept in $DEST/profile; run with --all to remove it too."
fi
# Gives the default browser back: links fall back to the desktop's next choice.
MIMEAPPS=${XDG_CONFIG_HOME:-$HOME/.config}/mimeapps.list
for L in "$MIMEAPPS" "${MIMEAPPS%/*}"/*-mimeapps.list; do [ -f "$L" ] && sed -i '/=output-browser-gecko\.desktop;\?$/d' "$L"; done
for k in kreadconfig6 kreadconfig5; do
  command -v $k >/dev/null || continue
  [ "$($k --file kdeglobals --group General --key BrowserApplication 2>/dev/null)" = output-browser-gecko.desktop ] &&
    { ${k/read/write} --file kdeglobals --group General --key BrowserApplication --delete || true; }
  break
done
rm -f "$DEST/default-browser-asked"
command -v update-desktop-database >/dev/null && update-desktop-database "$DATA/applications" >/dev/null 2>&1 || true
for k in kbuildsycoca6 kbuildsycoca5; do command -v $k >/dev/null && { $k >/dev/null 2>&1 || true; break; }; done
exit 0

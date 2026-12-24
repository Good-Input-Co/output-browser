#!/usr/bin/env bash
# Lays Output's files out as a system package keeps them, under a folder that
# stands for /.
#   packaging/lay-out.sh <folder> <package version> [commit]
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
ROOT=${1:?give the folder}; BUILD=${2:?give the package version}; COMMIT=${3:-}
SHARE="$ROOT/usr/share/output-browser"
install -d "$SHARE" "$ROOT/usr/share/icons" "$ROOT/usr/share/licenses/output-browser"
cp -r "$HERE"/{install.sh,uninstall.sh,VERSION,profile,autoconfig,policies,helper,icons} "$SHARE/"
# Tells install.sh it runs from a package, and each person's copy which one it
# was made from. The commit is for Help's version line.
echo "$BUILD${COMMIT:+ $COMMIT}" > "$SHARE/system-build"
cp -r "$HERE/icons/hicolor" "$ROOT/usr/share/icons/"
install -Dm755 "$HERE/packaging/output-browser-gecko" "$ROOT/usr/bin/output-browser-gecko"
install -Dm644 "$HERE/packaging/output-browser-gecko.desktop" "$ROOT/usr/share/applications/output-browser-gecko.desktop"
install -Dm644 "$HERE/LICENSE" "$ROOT/usr/share/licenses/output-browser/LICENSE"
chmod -R u=rwX,go=rX "$ROOT/usr"

#!/usr/bin/env bash
# Makes the Output Browser installer: one file, Output-Browser-<version>-x86_64.AppImage,
# that installs Output in a window (installer/AppRun). It carries this
# checkout's Output files and, given a built Firefox, Output's own Firefox:
# either its folder or the package build/build.sh prints (a .tar.xz).
#   bash installer/build.sh [out-folder] [own-firefox-folder-or-package]
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
OUT=${1:-$HERE/dist}; FF=${2:-}
VER=$(tr -d ' \n' < "$HERE/VERSION")
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
APP="$WORK/Output.AppDir"
mkdir -p "$APP/output" "$OUT"
# Output's files as committed (no local leftovers).
git -C "$HERE" archive HEAD | tar -x -C "$APP/output"
cp "$HERE/installer/AppRun" "$APP/AppRun"; chmod +x "$APP/AppRun"
if [ -f "$FF" ]; then
  # The package holds one folder, output-browser/, with the program in it.
  mkdir "$WORK/ff" && tar -xf "$FF" -C "$WORK/ff"
  FF=$(find "$WORK/ff" -mindepth 1 -maxdepth 1 -type d | head -1)
fi
if [ -n "$FF" ]; then
  [ -x "$FF/output-browser" ] || { echo "no output-browser program in $FF" >&2; exit 1; }
  cp -a "$FF" "$APP/firefox"
fi
# The installer file shows Output's icon in the file manager.
cp "$HERE/icons/hicolor/256x256/apps/co.goodinput.output.png" "$APP/co.goodinput.output.png"
ln -s co.goodinput.output.png "$APP/.DirIcon"
cat > "$APP/output-browser-installer.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Install Output Browser
Exec=AppRun
Icon=co.goodinput.output
Categories=Network;
DESK
# appimagetool, pinned to a release and checked.
TOOL="$WORK/appimagetool"
curl -fsSL -o "$TOOL" "https://github.com/AppImage/appimagetool/releases/download/1.9.0/appimagetool-x86_64.AppImage"
echo "46fdd785094c7f6e545b61afcfb0f3d98d8eab243f644b4b17698c01d06083d1  $TOOL" | sha256sum -c --quiet - || { echo "appimagetool download doesn't match its checksum" >&2; exit 1; }
chmod +x "$TOOL"
ARCH=x86_64 "$TOOL" --appimage-extract-and-run -v --no-appstream "$APP" "$OUT/Output-Browser-$VER-x86_64.AppImage"
echo "$OUT/Output-Browser-$VER-x86_64.AppImage"

#!/usr/bin/env bash
# Builds Firefox under Output's name, from Mozilla's source.
#
#   bash build/build.sh <version> [work folder]
#
# For example: bash build/build.sh 162.0 /var/tmp/output-build
# The work folder defaults to ~/.cache/output-browser-build. Nothing is
# installed. The last line printed is the package's path.
set -euo pipefail
VERSION=${1:?"Usage: bash build/build.sh <Firefox version> [work folder]"}
[[ $VERSION =~ ^[0-9]+(\.[0-9]+)+(esr|b[0-9]+)?$ ]] || { echo "Not a Firefox version: $VERSION"; exit 1; }
HERE=$(cd "$(dirname "$0")/.." && pwd)
WORK=${2:-${XDG_CACHE_HOME:-$HOME/.cache}/output-browser-build}
BASE=https://archive.mozilla.org/pub/firefox/releases/$VERSION
TAR=firefox-$VERSION.source.tar.xz
TREE=$WORK/firefox-${VERSION%esr}
step() { echo "[output-build] $*" >&2; }

mkdir -p "$WORK"
cd "$WORK"
# Mozilla's list of checksums, then the source, fetched once and checked
# every time.
curl -sSfL -o "SHA256SUMS-$VERSION" "$BASE/SHA256SUMS"
[ -f "$TAR" ] || { step "downloading $TAR"; curl -sSfL -o "$TAR.part" "$BASE/source/$TAR"; mv "$TAR.part" "$TAR"; }
SUM=$(awk -v f="source/$TAR" '$2 == f { print $1 }' "SHA256SUMS-$VERSION")
[ -n "$SUM" ] || { echo "Mozilla's list has no checksum for $TAR"; exit 1; }
echo "$SUM  $TAR" | sha256sum -c --quiet - || { echo "$TAR does not match Mozilla's checksum. Delete it and run this again."; exit 1; }
step "checksum matches"
if [ ! -f "$TREE/.output-unpacked" ]; then
  step "unpacking"
  tar -xf "$TAR"
  touch "$TREE/.output-unpacked"
fi

# Output's name and marks, beside Firefox's own in the source, with the
# icons the desktop uses. None of Firefox's own files change.
BRAND=$TREE/browser/branding/output
rm -rf "$BRAND"
cp -r "$HERE/build/branding/output" "$BRAND"
icon() { echo "$HERE/icons/hicolor/$1/apps/co.goodinput.output.${2:-png}"; }
for n in 16 32 48 64 128 512; do cp "$(icon "${n}x$n")" "$BRAND/default$n.png"; done
cp "$(icon 96x96@2)" "$BRAND/default192.png"
cp "$(icon scalable svg)" "$BRAND/output.svg"
cp "$HERE/build/mozconfig" "$TREE/mozconfig"
# Google Safe Browsing (warnings for dangerous sites): Output's key, kept out
# of the repository in a file named by OUTPUT_SAFEBROWSING_KEYFILE, default
# ~/.config/output-browser/safebrowsing.key. Without it the lists don't update.
KEYFILE=${OUTPUT_SAFEBROWSING_KEYFILE:-$HOME/.config/output-browser/safebrowsing.key}
if [ -s "$KEYFILE" ]; then
  echo "ac_add_options --with-google-safebrowsing-api-keyfile=$KEYFILE" >> "$TREE/mozconfig"
  echo "Safe Browsing: key from $KEYFILE"
else
  echo "Safe Browsing: no key at $KEYFILE, so dangerous-site lists won't update in this build"
fi

cd "$TREE"
[ -d "$HOME/.cargo/bin" ] && export PATH="$HOME/.cargo/bin:$PATH"
# No desktop notifications, and nothing about the build sent to Mozilla.
export MOZ_NOSPAM=1 MACH_TELEMETRY_DISABLE=1 MOZCONFIG=$TREE/mozconfig
step "building $VERSION at low priority, log in $WORK/build.log"
nice -n 10 ./mach build > "$WORK/build.log" 2>&1 || { tail -n 30 "$WORK/build.log" >&2; step "the build failed"; exit 1; }
step "packaging"
nice -n 10 ./mach package > "$WORK/package.log" 2>&1 || { tail -n 30 "$WORK/package.log" >&2; step "packaging failed"; exit 1; }
PKG=$(ls -t "$TREE"/obj-output/dist/output-browser-*.linux-*.tar.* 2>/dev/null | head -1)
[ -n "$PKG" ] || { step "no package in $TREE/obj-output/dist"; exit 1; }
echo "$PKG"

# Releases and updates

Output's own version lives in `VERSION` (for example `0.1.0`). `install.sh`
writes it, with the commit when installed from a git checkout, to
`profile/chrome/version.txt`, which Help shows.

## Making a release

1. Raise `VERSION` on `main` (0.1.0 → 0.1.1 for fixes, 0.2.0 for new parts).
2. Tag that commit `v<version>` and publish a GitHub release from the tag.
   The release needs no files: Output downloads the tag's source.

## How a copy updates

Once a day (Settings › General › "Check for Output updates"), Output asks
GitHub for the latest release. When it is newer than this copy, Help and the
⋯ menu offer "Update to <version>". Nothing downloads until the person
chooses it. Then Output downloads the release, runs its `install.sh` over the
install (same folder, same Firefox it was made with), and restarts. Sign-ins,
history and settings stay. If any step fails, the copy stays as it was.

Firefox itself is not part of this: it updates with the system's Firefox, or
with each build of Output's own Firefox.

The download is checked by HTTPS only; releases are not yet signed.

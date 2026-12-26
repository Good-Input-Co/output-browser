# Releases and updates

Output's own version lives in `VERSION` (for example `0.1.0`). `install.sh`
writes it, with the commit when installed from a git checkout, to
`profile/chrome/version.txt`, which Help shows.

## Making a release

1. Raise `VERSION` on `main` (0.1.0 → 0.1.1 for fixes, 0.2.0 for new parts).
2. On the build computer, build Output's own Firefox from that commit
   (`bash build/build.sh <firefox-version>`, about an hour; see
   `build/README.md`). It prints the package's path.
   Write the package's version and sha256 into
   `installer/firefox-release.txt` (`162.0.2 <sha256>`) and commit it: an
   update from inside an older Output runs this release's `install.sh`, which
   downloads that package, checks it against the sha256 and keeps it as
   Output's own Firefox for the next start (`tests/firefox-fetch.sh`).
3. Tag the commit `v<version>` and make a **draft** release from the tag.
   Put the package on the draft:
   `gh release upload v<version> <package> --repo Good-Input-Co/output-browser`.
4. Publish the draft. The Installer workflow builds the installer with that
   Firefox inside and attaches it. Output's own updates need only the tag:
   they download the tag's source.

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

## Firefox underneath

`profile/chrome/firefox-tested.txt` holds the newest Firefox major version
Output has been checked on. When the Firefox underneath is newer, Help says so
(Output still runs it: holding back Firefox would hold back its security
fixes). Raise the number once a new Firefox passes a check on a real desktop.

When the system's Firefox (or Output's own build) updates while Output is
open, Output keeps running the old copy. Within half an hour Help and the ⋯
menu offer "Restart for Firefox <version>"; the restart goes through the
launcher, which makes the new copy, and the session comes back.

## The installer

`installer/build.sh` makes `Output-Browser-<version>-x86_64.AppImage`, one
file that installs Output in a window, with the desktop's own dialogs (KDE's
or GNOME's) and no terminal or administrator password. It carries Output's
files and the release's own Firefox package (step 3 above). A release
without that package gets an installer that uses the system's Firefox and
explains how to get it when it's missing; the workflow warns when that
happens.
Publishing a release attaches the installer to it (the Installer workflow),
so the Good Input page can link to the latest release's file. Run again, it
updates an installed Output.

The browser saves downloads without permission to run them, so the page asks
people to allow it once: Properties › Permissions › "Allow executing" on
Plasma; on GNOME, right-click › Properties › "Executable as Program".

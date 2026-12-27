# Releases and updates

Output's own version lives in `VERSION` (for example `0.1.0`). `install.sh`
writes it, with its commit, to `profile/chrome/version.txt`, which Help
shows. A git checkout gives the commit (with `+changes` when its files differ
from it); a download carries it in `profile/commit.txt`, which git fills in
for every archive (`export-subst`), GitHub's source downloads and the
installer included.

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

Each Firefox release with security fixes (about every four weeks) needs a
new build of Output's own Firefox on a release, or people on it keep the old
one. When Output itself hasn't changed, raise the last number of `VERSION`
and release with the new build. The Firefox watch workflow
(`.github/workflows/firefox-watch.yml`) checks Mozilla's latest Firefox every
six hours and opens an issue when the latest release carries an older one.

A new release follows each Firefox security fix within 48 hours of Mozilla's
release: noticed within 6 hours, built and checked on the build computer,
then tagged and published. Installed copies hear of it at their next daily
check.

## How a copy updates

Once a day (Settings › General › "Check for Output updates"), Output asks
GitHub for the latest release. When it is newer than this copy, Help and the
⋯ menu offer "Update to <version>". Nothing downloads until the person
chooses it. Then Output downloads the release, runs its `install.sh` over the
install (same folder, same Firefox it was made with), and restarts. Sign-ins,
history and settings stay. If any step fails, the copy stays as it was.

On the system's Firefox, Firefox itself is not part of this: it updates with
the system. Output's own Firefox (the one the installer carries) gets nothing
from the system, so it updates with Output: the daily check also reads the
release's Firefox package, and when it is newer than this install's, the
update the person asks for brings it too. A newer Firefox of the same major
version (162.0.1 to 162.0.2), or any newer one when Output itself is current,
is fetched quietly, never on a metered connection, and moved in beside the kept
one; Output never restarts for it unasked. Help and the ⋯ menu offer
"Restart for Firefox <version>", and unpressed it goes in at the next start.
A new major Firefox under an older Output waits for
Output's own update, whose line says it brings security fixes. One update runs at a time across all windows, a broken package isn't fetched
again, and a Firefox left aside by a browser that stopped part way is put
back. That makes
each new build of Output's own Firefox, attached to a release, the only way
its security fixes reach people. Help says plainly when this Firefox is more
than six weeks old.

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

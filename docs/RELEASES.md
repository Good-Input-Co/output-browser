# Releases and updates

How an installed copy of Output updates, how the installer works, and how to make
a release.

There are two things to keep up to date: Output, and the Firefox it runs on.

## How Output updates

Once a day, Output asks GitHub for its latest published release. The **Check for
Output updates** switch in Settings > General turns this off.

If the release is newer, the ⋯ menu and Settings > Help offer
"Update to <version>". Nothing downloads until you choose it. Then Output:

1. downloads the release's source
2. runs its `install.sh` over this install, in the same folder and with the same
   Firefox
3. restarts

Sign-ins, history and settings stay. The download is checked by HTTPS only,
because releases aren't signed yet.

This never brings a newer Firefox.

## How Firefox updates

| Install | Where its Firefox comes from | When it gets newer |
| --- | --- | --- |
| Terminal | A copy of the system's Firefox | At Output's next start after the system updates Firefox |
| AppImage | Output's own build, kept beside the install | When a newer AppImage is installed |

An AppImage install stays on the Firefox it came with until then, and Output
doesn't say that a newer one is out.

If the system's Firefox updates while Output is open, Output keeps running the
older copy. Within half an hour, Settings > Help and the ⋯ menu offer a restart.
The restart copies the new Firefox and brings your tabs back.

`profile/chrome/firefox-tested.txt` holds the newest major version of Firefox that
Output has been checked on. On a newer one, Help says so, and Output still runs.
Holding Firefox back would hold back its security fixes. Raise the number once a
new Firefox passes a check on a real desktop.

## The installer

`installer/build.sh` makes `Output-Browser-<version>-x86_64.AppImage`. This one
file installs Output with no terminal and no administrator password.

- It shows its own window. If that can't start, it uses KDE's or GNOME's dialogs.
- It carries Output's files and the release's Firefox package.
- If a release has no Firefox package, its installer uses the system's Firefox. If
  there isn't one, it says how to get it.
- Opened on a computer that already has Output, it updates that install, Firefox
  included.

A downloaded file isn't allowed to run until you say so, so the README explains
how to allow it on Plasma and on GNOME.

## Making a release

1. Raise `VERSION` on `main`: 0.1.0 to 0.1.1 for fixes, 0.2.0 for new parts.
2. Build Output's own Firefox from that commit with
   `bash build/build.sh <firefox-version>`. It takes about an hour and prints the
   package's path. [build/README.md](../build/README.md) says what it needs.
3. Tag the commit `v<version>` and make a **draft** release from the tag. Put the
   package on the draft:

   ```bash
   gh release upload v<version> <package> --repo Good-Input-Co/output-browser
   ```

4. Publish the draft. The Installer workflow builds the AppImage with that Firefox
   inside and attaches it to the release. It warns if the package is missing.

Installed copies see the update once the release is published. They download the
tag's source, so they don't wait for the AppImage.

Use a current Firefox in step 2 for every release. It's the only way AppImage
installs get Firefox's security fixes.

**The aim is a new AppImage within 48 hours of a Firefox security fix**, counted
from when Mozilla publishes it. The aim is new: Firefox 162.0.2 came out on 21
December 2026, before there was a routine for it, and missed the 48 hours.

`install.sh` writes the version to `profile/chrome/version.txt`, with the commit
when it runs from a git checkout. Help shows it.

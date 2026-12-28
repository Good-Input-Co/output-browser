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
2. on an AppImage install, downloads the release's Firefox if it's newer
3. runs the release's `install.sh` over this install, in the same folder
4. restarts

Sign-ins, history and settings stay. The download is checked by HTTPS only,
because releases aren't signed yet.

One update runs at a time, across all windows.

## How Firefox updates

| Install | Where its Firefox comes from | When it gets newer |
| --- | --- | --- |
| Terminal | A copy of the system's Firefox | At Output's next start after the system updates Firefox |
| AppImage | Output's own build, kept beside the install | When a release of Output carries a newer one |

**Terminal install.** If the system's Firefox updates while Output is open, Output
keeps running the older copy. Within half an hour, Settings > Help and the ⋯ menu
offer a restart. The restart copies the new Firefox and brings your tabs back.

**AppImage install.** The daily check also reads which Firefox the latest release
carries.

| The newer Firefox | What Output does |
| --- | --- |
| Output is up to date, or the Firefox has the same major version (162.0.1 to 162.0.2) | Downloads it quietly, never on a metered connection. Help and the ⋯ menu offer "Restart for Firefox <version>" |
| A new major version, and Output has an update too | Brings it with Output's own update, when you choose that |

- Output never restarts for Firefox unless you ask. Otherwise the new one goes in at
  the next start.
- Each download is checked against its sha256. A broken one isn't fetched again.
- If Output stops partway, it puts the old Firefox back at the next start.
- Help warns you when this Firefox is more than six weeks old.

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

A release publishes itself when its pull request is merged into `main`. The merge
is the go-ahead. Nobody tags or publishes by hand.

1. **If the release needs a new Firefox,** build it with
   `bash build/build.sh <firefox-version>`. It takes about an hour.
   [build/README.md](../build/README.md) says what it needs. Put the package on a
   **draft** release, under any tag name. If Firefox stays the same, skip this. The
   package is found on the release that already has it.
2. **Open a pull request into `main`** that:
   - raises `VERSION`: 0.1.0 to 0.1.1 for fixes, 0.2.0 for new parts
   - names the Firefox package in `installer/firefox-release.txt`, as its version
     and sha256
   - adds the release notes, in plain words, as `docs/release-notes/<version>.md`
3. **Merge it.** The Release workflow (`.github/workflows/release.yml`):
   1. waits for every check on the merge to pass
   2. finds the Firefox package and checks its sha256
   3. tags the merge `v<version>`
   4. makes a draft with the notes and the package, and checks the package again
   5. publishes it, and starts the Installer workflow, which attaches the AppImage

The workflow stops at the first thing that isn't right, without publishing. It does
nothing for a version that already has a tag.

**If it stops after tagging,** it leaves the tag and a draft, and says so. Once you
know what went wrong, publish the draft by hand. Or delete both and run the
workflow again on that merge.

**Who merges:**

| The release changes | Who says go |
| --- | --- |
| Any of Output's own files | The product owner |
| Only Firefox, for a security fix: `VERSION`, the package line and the notes | Nobody has to. It's merged once every check passes |

Installed copies see the update at their next daily check. They download the tag's
source, so they don't wait for the AppImage.

### When Firefox has a security fix

Releases are the only way AppImage installs get Firefox's security fixes.

**A new release follows within 48 hours of a Firefox security fix**, counted from
when Mozilla publishes it. `.github/workflows/firefox-watch.yml` compares
Mozilla's latest Firefox with the latest release's every six hours, and opens an
issue when ours is older. If Output itself hasn't changed, raise only the last
number of `VERSION`.

## Which build you have

Help shows the version and the commit it came from. `install.sh` writes both to
`profile/chrome/version.txt`.

- From a git checkout, the commit has `+changes` after it if you changed any files.
- A download carries the commit in `profile/commit.txt`, which git fills in when
  GitHub makes the archive.

# Output's own build of Firefox

`build.sh` makes Firefox from Mozilla's source, under Output's name and marks. The
AppImage carries this build, so it works on a computer with no Firefox that Output
can copy.

## What it needs

- Linux on x86-64, with about 25 GB free in the work folder.
- Plenty of memory. One step alone takes about 8 GB. `OUTPUT_BUILD_JOBS` sets how
  many files compile at once, for a computer with less. By default, two processor
  threads stay free.
- Mozilla's build tools in `~/.mozbuild`, about 5 GB with Rust. Mozilla's setup
  gets them, once, from any unpacked Firefox source:

  ```bash
  ./mach --no-interactive bootstrap --application-choice browser
  ```

  It also adds a line for Rust to your shell's startup files, which `build.sh`
  doesn't need. If system packages are missing, it asks to install them.

## Building

```bash
bash build/build.sh 162.0 /var/tmp/output-build
```

The first value is the Firefox version. The second is the work folder, which you
can leave out. It's `~/.cache/output-browser-build` by default.

The script:

1. downloads the source from Mozilla and checks it against Mozilla's list of
   checksums
2. adds Output's branding and settings
3. builds, packages and prints the package's path

Nothing is installed, and nothing needs `sudo`. If you run it again with the same
folder, it builds only what changed.

The checksum list comes from the same server as the source. It catches a broken
download, not a compromised server.

## Putting Output on it

`install.sh` takes the built program in place of the system's Firefox:

```bash
FIREFOX_DIR=/var/tmp/output-build/firefox-162.0/obj-output/dist/output-browser bash install.sh
```

To try the build apart from an installed Output, add a folder after `install.sh`.

## What it leaves out

- **Google Safe Browsing, unless you give it a key.** Without a key, Google's
  lists of dangerous sites don't update. Put the key in
  `~/.config/output-browser/safebrowsing.key`, or name another file in
  `OUTPUT_SAFEBROWSING_KEYFILE`. The build says whether it found one.
- **Firefox's own updater.** Output's releases bring newer builds instead, so each
  new Firefox needs a new build here. See
  [RELEASES.md](../docs/RELEASES.md#when-firefox-has-a-security-fix).
- **Crash reports.** None are collected.

Widevine, for protected video, isn't in the package. Firefox downloads it when
protected video is on, and `autoconfig/config.js` turns that on.

## What carries Output's name

The window, the menus, the About box, the program (`output-browser`) and the
icons. `branding/output` holds the names and the wordmark. `build.sh` copies the
icons from `icons/hicolor`.

The About box leaves out Firefox's text about its makers and donations. Its links
to terms and privacy are still Firefox's.

### Why some places still say Firefox

The app's base name stays `Firefox`, and its vendor stays `Mozilla`. The Name row
in about:support and the file `application.ini` still say so.

Firefox builds its user agent, the name it gives websites, from the base name.
With `Output` there:

- websites would see `Output/162.0` in place of `Firefox/162.0`
- addons.mozilla.org would show "Download Firefox" where its "Add to Firefox"
  button belongs

Firefox's build has no option for the user agent alone, or for the vendor. Both
would need a change to Firefox's own files.

## Licenses

Files in `branding/output` that carry Mozilla's notice come from Firefox's
unofficial branding and stay under the Mozilla Public License 2.0. Output's marks
come from this repository. The build uses none of Mozilla's official marks.

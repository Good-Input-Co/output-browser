# Output's own build of Firefox

`build.sh` makes Firefox from Mozilla's source under Output's name and marks.
Output's frame then goes on it the way it goes on the system's Firefox.

```bash
bash build/build.sh 162.0 /var/tmp/output-build
```

It downloads the source from Mozilla, checks it against Mozilla's list of
checksums, adds Output's branding and settings, builds, packages, and prints
the package's path. The work folder is optional and defaults to
`~/.cache/output-browser-build`. Nothing is installed and nothing needs
`sudo`. Running it again with the same folder builds only what changed.

The checksum list comes from the same server as the source. It catches a
broken download, not a compromised server.

## What it needs

- Linux on x86-64, with about 25 GB free in the work folder.
- Plenty of memory: one step alone takes about 8 GB. `OUTPUT_BUILD_JOBS` sets how many files compile at
  once, for a computer with less; by default two processor threads stay free.
- Mozilla's build tools in `~/.mozbuild`, about 5 GB with Rust. Mozilla's own
  setup fetches them, once, from any unpacked Firefox source:

  ```bash
  ./mach --no-interactive bootstrap --application-choice browser
  ```

  It also adds a line to the shell's startup files for Rust. `build.sh` works
  without that line. Where system packages are missing, Mozilla's setup asks
  to install them.

## Putting Output on it

`install.sh` takes the built program in place of the system's Firefox:

```bash
FIREFOX_DIR=/var/tmp/output-build/firefox-162.0/obj-output/dist/output-browser bash install.sh
```

Give it a folder after `install.sh` to try the build apart from an installed
Output.

## What carries Output's name

The window, the menus, the About box, the program (`output-browser`) and the
icons. `branding/output` holds the names and the wordmark; `build.sh` copies
the icons in from `icons/hicolor`.

The About box leaves out Firefox's text about its makers and donations. Its
links to terms and privacy are still Firefox's.

The app's base name stays `Firefox`, and its vendor `Mozilla`, so
about:support's Name row and `application.ini` still say so. Firefox builds its
user agent from the base name: with `Output` there, websites see
`Output/162.0` in place of `Firefox/162.0`, and addons.mozilla.org offers
"Download Firefox" where its "Add to Firefox" button belongs. Firefox's build
has no option for the user agent alone or for the vendor; both need a change
to Firefox's own files.

## What it leaves out

- **Google Safe Browsing.** There is no key, so Google's lists of dangerous
  sites don't update.
- **Updates.** Firefox's updater is off and nothing takes its place: each new
  Firefox release needs a new build.
- **Crash reports.** None are collected.

Widevine, for protected video, isn't in the package. Firefox downloads it by
itself when protected video is on, which `autoconfig/config.js` sees to.

## Licences

Files in `branding/output` that carry Mozilla's notice come from Firefox's
unofficial branding and stay under the Mozilla Public License 2.0. Output's
marks come from this repository. The build uses none of Mozilla's official
marks.

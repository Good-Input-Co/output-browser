# Architecture

How Output Browser is put together, what each file does, and where it keeps its
data.

Output is Firefox with its own window. Firefox draws the pages and does all the
browsing. Output's code rearranges and restyles Firefox's window, and adds its
own pages, such as the new tab and Saved sites. Output's code isn't compiled.

`install.sh` does three things:

1. It copies a Firefox into a private folder.
2. It adds a settings file to that copy, which loads Output's code into every
   window.
3. It gives the copy its own profile.

The Firefox it copies depends on the install:

| Install | Firefox | How that Firefox gets newer |
| --- | --- | --- |
| Terminal, `bash install.sh` | The system's | Output copies it again at the next start after the system updates it |
| AppImage | Output's own build, from the file. It's kept in `firefox-own/` | A release of Output brings a newer one, or a newer AppImage replaces it |

`FIREFOX_DIR` names a different Firefox folder for `install.sh` to use. The last
install you run decides which Firefox that Output uses.

## Installing and starting

| Path | What it does |
| --- | --- |
| `install.sh` | Makes the private copy, the profile, the start script, the launcher entry, the icons and the command `~/.local/bin/output-browser-gecko`. Run it again to update; the profile's data stays. `OUTPUT_DEFAULT=yes` or `no` answers its default-browser question |
| `run.sh`, made by the install | Starts Output. `--group NAME URL...` opens sites together as one group |
| `refresh-firefox.sh`, made by the install | Runs at every start. If the Firefox it copies from is newer and Output is closed, it makes the copy again. Then it puts Output's settings files, policy file and window icons on the copy, from the install's `kit/` folder |
| `uninstall.sh` | Removes all of that. It keeps the profile unless you add `--all` |
| `helper/workspace-helper.py` | Started by `run.sh`. It asks KDE's window manager for the workspaces and the current one, over D-Bus, and writes them to `workspace.json`. It follows the browser through a restart, and ends with it |
| `installer/` | The AppImage: `build.sh` makes it, `AppRun` runs the install, and `window/` is what you see |
| `build/` | Makes Output's own Firefox from Mozilla's source. See [build/README.md](../build/README.md) |
| `icons/` | Output's icon in every size |

## Settings, tabs and toolbar

Paths without a folder are in `profile/chrome/`. `output.uc.js` loads the other
scripts into each window.

| Path | What it does |
| --- | --- |
| `autoconfig/` | Firefox's own settings-file mechanism, in the private copy only. `config-prefs.js` turns it on. `config.js` loads `output.uc.js` into each window, sets defaults such as no usage reports to Mozilla, and locks Firefox's AI chatbot and Smart window off |
| `policies/policies.json` | Firefox's policy file, read at every start. See [Defaults and locks](#defaults-and-locks) |
| `profile/user.js` | The profile's own look and behavior settings: dark theme, colors, session saving, no hover cards. |
| `profile/chrome/output.uc.js` | The frame's behavior, in each window: the slim row, the folding tab strip, touch holds and drags, groups (fold, menu, saved groups), pinned tabs, restart tidying, window fitting, and the address results surface. |
| `profile/chrome/userChrome.css` | The frame's look: sizes, colors, the tab row's spacing, groups, pinned tabs, the address bar. |
| `look.css`, `look.js` | Output's colors, and the look chosen in Settings > Appearance: Dark, Light or Glass, and the highlight color |
| `userContent.css` | The PDF viewer's toolbar, and the color of page scrollbars |
| `groups.js` | How a group opens and folds, pinned groups, and each Space's own pinned tabs and groups |
| `tabrow.js` | The two ends of the tab row, the list of open tabs under ⌄, and hiding the row while you scroll |
| `surface.js` | The favorites and Spaces under an empty address field |
| `sheet.js` | The ⋯ menu, with Clear data and Extensions inside it. It also opens Output's pages where Firefox would open its own |
| `siteinfo.js`, `asks.js` | The Permissions row in site information, and the answers when a site asks for your camera, location and so on |
| `dlpill.js` | Download progress at the end of the address. Shuffle shows downloads itself, so it's left out there |
| `logins.js` | Separate sign-ins for each Space after the first, using Firefox's containers |
| `boxes.sys.mjs`, `boxes.js`, `box.*` | Output's dialogs. See [Dialogs](#dialogs) |
| `updates.js` | Checks for a new Output and installs it. On an AppImage install, it fetches newer Firefox builds too. It offers a restart when a newer Firefox is waiting. See [RELEASES.md](RELEASES.md) |
| `rest.sys.mjs`, `obrest-*.sys.mjs` | Saves power: an idle page's animations stop after 20 seconds, and an unused tab sleeps after 60 minutes |
| `obscroll-*.sys.mjs` | Tells the tab row when you scroll or tap the page |
| `obmedia-*.sys.mjs` | Names what's playing for the desktop's media controls, when the site doesn't |
| `tabs-selftest.js` | The tab button's own check, run only by `tests/startup.sh` |
| `firefox-tested.txt` | The newest Firefox version that Output has been checked on |

## Output's pages

These are in `profile/chrome/` too. All but two open at
`chrome://outputbrowser/content/`, an address that `output.uc.js` gives to the
profile's `chrome` folder. Pages there run as part of the browser, so they read
saved sites, history and downloads directly.

| Page | Files | Opens from |
| --- | --- | --- |
| New tab | `newtab.html`, `.js`, `.css` | Every new tab |
| Saved sites | `saved.html`, an ordinary page | The ⋯ menu, `Ctrl+B` |
| History | `history.html`, `.js` | The ⋯ menu, `Ctrl+H` |
| Downloads | `downloads.html`, `.js` | The ⋯ menu, `Ctrl+Shift+Y` |
| Settings | `settings.html`, `.js`, `.css`, and `settings-pages.js` for the longer lists, profiles and Help | The ⋯ menu, a new tab |
| Start page | `start.html`, an ordinary empty page | Requests from other programs arrive here. Opened by itself, it shows the new tab page |

- `pages.js` and `pages.css` are shared by the new tab, History, Downloads and
  Settings.
- `profiles-api.js` makes, lists, changes and opens profiles, for the new tab and
  Settings.
- `organiser.js` is the browser's side of saved sites. It reads and writes
  bookmarks, Spaces, saved groups and workspace links.

### How Saved sites talks to the browser

Saved sites is an ordinary page and can't call the browser's own code:

1. The page puts a request in its own address for a moment, as `#ob=` and some
   JSON.
2. `organiser.js` sees it and does what it asks.
3. `organiser.js` writes what the page should show to `ob-data.js`, beside the
   page.
4. The page reads that file.

`run.sh --group` uses the same method through `start.html`. That's how Shuffle's
Search opens a saved group.

## Dialogs

Output draws three dialogs itself, over the page:

- **Files:** open, save, choose a folder, and website uploads. This replaces
  `@mozilla.org/filepicker;1`.
- **Primary password:** asked when Firefox needs to unlock saved passwords.
- **Closing several tabs.**

Firefox draws every other dialog. It draws these three too if there's no window
to show them in, or if the setting `outputbrowser.boxes.own` is off.

## Defaults and locks

`policies/policies.json` turns off sponsored content, recommendations and
Mozilla's studies, and turns on HTTPS-only. You can change most of that in
Settings. It locks what Output needs to stay as it is:

- the home page
- the hidden bookmarks toolbar
- Firefox View, off
- Firefox's welcome page, off
- the setting that loads `userChrome.css`

On a new profile, Output makes DuckDuckGo the search engine once. A choice you
make later is kept.

On Plasma, Output installs KDE's Plasma Integration extension once, from
addons.mozilla.org, if the system has the part it talks to. It shows downloads on
the desktop. If you remove it, Output doesn't add it again.

## Checks and older names

[TESTING.md](TESTING.md) says when to run each check. GitHub runs them from
`.github/workflows/`.

| Path | What it does |
| --- | --- |
| `tests/install.sh` | Installs over a made-up Firefox, including one that changes while it's copied and a disk that fills up |
| `tests/firefox-fetch.sh` | Checks that an update brings the release's Firefox, over a made-up one |
| `tests/workspace-helper.sh` | Checks that the workspace helper follows a restart, and that only one runs |
| `tests/startup.sh` | Starts Output on a real Firefox with no screen |
| `tests/modules.py` | Checks that a Firefox has every module Output asks for. Without one, a button does nothing |
| `tests/reach.py` | Asks a running Firefox whether every part Output calls by name is there |
| `tests/media-fill.mjs` | Checks what the desktop's media controls are told. `verify.sh` runs it |
| `verify.sh` | Checks every script parses and no public text names a person. Runs on every push. |
| `gecko/install.sh` | Forwards to `install.sh`, for older instructions. |

## Where data lives

The install folder is `~/.local/share/output-browser-gecko` unless you chose
another.

| Data | Where |
| --- | --- |
| Open tabs, windows and groups | Firefox's session store, in the profile |
| Favorites, folders, Shelves and saved groups | Firefox bookmarks, so they sync with a Mozilla account. The first Space's Favorites are the bookmarks toolbar folder |
| The list of Spaces, their colors, the current Space, and each Space's pinned tabs | Profile preferences `outputbrowser.spaces.*`. These don't sync as bookmarks do |
| Which bookmark folders are saved groups, and their colors | Profile preferences `outputbrowser.stacks*`. The older name is kept so saved data stays readable |
| Spaces and their workspace links, shared with Shuffle Settings | `~/.config/outputbrowserrc`. The first profile uses this one. Any other profile keeps an `outputbrowserrc` in its own folder |
| Saved sites for Shuffle's Search | `saved-sites.json` and `site-icons/` in the install folder. First profile only |
| The first profile | `profile/` in the install folder |
| Other profiles, and the list of all of them | `profiles/` and `profiles.json` in the install folder |
| The private copy of Firefox | `firefox/` in the install folder |
| The AppImage's Firefox | `firefox-own/` in the install folder |
| The desktop's workspaces, while the browser runs | `workspace.json` in the install folder |
| The log | `run.log` in the install folder |

`outputbrowserrc` holds:

- `[Spaces]`: `Order=`
- `[Space <id>]`: `Name=`, `Colour=`
- `[Workspaces]`: `<workspace id>=<space id>`

### What the log says

- No line Output writes names a page, a site, a file, a group or a Space.
- What websites write to their console is left out.
- Only its owner can read it.
- Clear data empties it, and so does an install.
- Past 5 MB, the next start begins a new log and keeps one older copy as
  `run.log.old`.

## On the desktop

Output's windows are named `output-browser-gecko`, never `firefox`. That's how
the dock, Shuffle's cards and its media controls tell Output from an ordinary
Firefox.

- **On KDE Plasma**, a Space can follow a workspace. This needs only Plasma's
  window manager.
- **With Shuffle**, Output also shows the setting for that, puts saved sites in
  Search and can pop a tab out as a card. Shuffle adds a page to its own Settings.
  Output looks for `/usr/share/kadunce` or `/usr/local/share/kadunce` to know
  that Shuffle is there.
- **Without either**, the browser works the same and those parts are left out.

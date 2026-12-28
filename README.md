<p align="center">
  <img src="assets/readme/hero-1226.jpg" alt="Output Browser showing a photo-filled page under its one slim row" width="100%">
</p>

<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/name-dark.png"><img src="assets/readme/name-light.png" alt="Output Browser" width="490"></picture></h1>

A calm web browser for Linux, built on Firefox. Websites, extensions and Firefox
sync work as they do there. Output puts everything in one slim row and folds the
tabs away until you want them, so the page gets the screen. Made for touch, and
it works with a mouse and keyboard too.

<p>
  <a href="#install"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-install-dark.png"><img src="assets/readme/pill-install-light.png" alt="Install" width="88"></picture></a>
  <a href="#controls"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-controls-dark.png"><img src="assets/readme/pill-controls-light.png" alt="Controls" width="106"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-docs-dark.png"><img src="assets/readme/pill-docs-light.png" alt="Docs" width="80"></picture></a>
  <a href="https://shuffleplasma.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-shuffle-dark.png"><img src="assets/readme/pill-shuffle-light.png" alt="Shuffle for Plasma" width="189"></picture></a>
</p>

Free and open source, for 64-bit PCs with KDE Plasma, GNOME or another Linux
desktop. Works on its own; part of Shuffle for Plasma.

## What you get

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/features/groups-1225.jpg" alt="A blue tab group open and an orange one folded in Output Browser's tab strip"><br><b>Groups</b><br>Tabs that belong together fold into one: the page you were last on, with the group's color behind it and how many tabs it holds. Tap it to open the group, and tap anywhere else to fold it. You can save a group to a Shelf and open it again later.</td>
    <td width="50%" valign="top"><b>One slim row</b><br>Back, forward, reload, the address, the star, the tab button with its count and the menu. The tab strip folds down from the tab button, which is Output's own icon.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/features/library-1225.jpg" alt="Saved sites: Favorites in a row and Shelves below"><br><b>Saved sites</b><br>Favorites in one row, then Shelves for what you're keeping: a trip, a recipe, a project. Search finds any of them.</td>
    <td width="50%" valign="top"><img src="assets/readme/features/spaces-1225.jpg" alt="The Space menu over Saved sites, listing Everyday, Work and Family"><br><b>Spaces</b><br>One for work, one for home. Each Space keeps its own favorites, shelves and pinned tabs, and you can be signed in to a site differently in each.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/features/start-page-1226.jpg" alt="A new tab with a greeting, a search field and five favorites"><br><b>Nothing pushed at you</b><br>A new tab shows search, your favorites and your shelves. No news feed, sponsored sites or AI chat panel. Usage reports to Mozilla are off unless you turn them on.</td>
    <td width="50%" valign="top"><b>Everything Firefox has</b><br>Extensions, sync, saved passwords, tracking protection, the PDF viewer, translation and picture-in-picture.<br><br><b>Your Firefox stays as it is</b><br>Output keeps its own copy of Firefox and its own profile. The Firefox you already have, and its bookmarks and passwords, aren't touched.</td>
  </tr>
</table>

What it doesn't do yet is in [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Controls

Firefox's keyboard shortcuts work too.

| To | Do |
| --- | --- |
| Show or hide the tabs | Tap Output's icon at the left of the row, or press `Ctrl+Shift+Space`. While the tabs are hidden, the icon shows how many are open |
| Move a tab | Hold it for a moment, then drag. With a mouse, drag |
| A tab's menu | Hold a tab and lift, or right-click it |
| Open or fold a group | Tap it to open it, or rest the mouse on it; tap anywhere else to fold it |
| A group's menu (rename, color, smaller tabs, save) | Hold the folded group, or right-click it |
| Put a tab in a group | The tab's menu > Add tab to group |
| Find an open tab | The ⌄ at the left of the tabs |
| Mute a tab | Tap its speaker. If the tab is pinned, open it first, then tap it |
| Add the page to your favorites | The ⋯ menu > the star, or `Ctrl+D` |
| See everything you've saved | The ⋯ menu > Saved sites |
| Switch Space | The Space button at the top of a new tab or of Saved sites |
| Add or rename a Space | The Space button in Saved sites |

## Install

There are two ways to install Output. They differ in which Firefox it runs on.

| | AppImage | Terminal |
| --- | --- | --- |
| **You need** | Nothing else | Firefox from your distribution's own package |
| **It runs on** | Output's own build of Firefox, which comes in the file | A private copy of your system's Firefox |
| **A newer Firefox arrives** | Output downloads it and offers a restart | When your system updates Firefox and you restart Output |
| **A newer Output arrives** | Output offers it in the ⋯ menu | Output offers it in the ⋯ menu |

Neither needs an administrator password for Output, and neither changes the
Firefox you already have.

**AppImage, without a terminal:**

1. Download `Output-Browser-<version>-x86_64.AppImage` from the
   [latest release](https://github.com/Good-Input-Co/output-browser/releases/latest).
2. Allow it to run. On Plasma, right-click it, then Properties > Permissions >
   "Allow executing file as program". On GNOME, right-click it, then
   Properties > "Executable as Program".
3. Open it and choose **Install**. When it's done, choose **Open Output**.

**Quick start from a terminal,** for Arch Linux or CachyOS:

```bash
sudo pacman -Syu --needed firefox git python
git clone https://github.com/Good-Input-Co/output-browser.git
cd output-browser && bash install.sh
```

The first line asks for your password, to bring the computer up to date and add
what's missing. If it updated the kernel, restart the computer. Then open
**Output Browser** from your application launcher.

<details>
<summary>Step by step, from a terminal</summary>

### 1. What you need

- A 64-bit PC with Linux and any desktop.
- The current Firefox, from your distribution's own package. A Snap or Flatpak
  Firefox can't be used, and the older ESR version isn't supported yet. If that's
  what you have, use the AppImage.
- `git`, to download Output, and Python 3, which some of its desktop features
  use.

| Distribution | Command |
| --- | --- |
| Arch Linux, CachyOS | `sudo pacman -Syu --needed firefox git python` |
| Fedora | `sudo dnf install firefox git python3` |
| openSUSE Tumbleweed | `sudo zypper install MozillaFirefox git python3` |
| Linux Mint | `sudo apt install firefox git python3` |

### 2. Download

This puts the code in a folder called `output-browser` in your home folder.

```bash
cd ~
git clone https://github.com/Good-Input-Co/output-browser.git
cd output-browser
```

### 3. Install

```bash
bash install.sh
```

It copies your system's Firefox and gives Output its own profile, both in
`~/.local/share/output-browser-gecko`. It ends with a line that starts with
**Ready**. Output is in your application launcher as **Output Browser**.

The first time, it asks whether to make Output your default browser, so links
from other apps open in it. It asks once; uninstalling gives the default back.

To install somewhere else, name a folder: `bash install.sh ~/Apps`. If that
folder already holds other things, Output makes its own folder inside it.

### 4. Bring your things over

In Output, open Settings > General > **Import browser data** to copy bookmarks,
passwords and history from another browser. Or sign in to your Mozilla account
under Settings > Profiles and sync.

On Plasma, Output also adds KDE's Plasma Integration extension once, if your
system has the part that works with it. It shows your downloads on the desktop.
If you remove it, Output doesn't add it again.

### 5. Update

Output checks for a newer version once a day and offers it in the ⋯ menu and in
Settings > Help. Nothing downloads until you choose it. To update by hand
instead:

```bash
cd ~/output-browser
git pull
bash install.sh
```

Then quit and reopen Output. Your tabs, sign-ins, bookmarks and extensions stay.

Firefox updates with your system. Output copies the new version the next time it
starts, and offers a restart if it's open.

### 6. Uninstall

Open Settings > Help > **Uninstall Output**, or run one of these from the
`output-browser` folder:

```bash
bash uninstall.sh          # keeps your profile: sign-ins, bookmarks and history
bash uninstall.sh --all    # removes that too
```

If you installed into another folder, add it at the end:
`bash uninstall.sh ~/Apps`.

</details>

<details>
<summary>Updating an AppImage install</summary>

There are two parts to keep up to date:

- **Output.** It offers new versions in the ⋯ menu and in Settings > Help.
- **Firefox.** Small fixes download in the background, but never on a metered
  connection. Output then offers **Restart for Firefox**. It never restarts by
  itself, and if you don't restart, the fix goes in the next time you open Output.
  A new major version can come with Output's own update. We aim to publish a release
  within 48 hours of a Firefox security fix.

Your tabs, sign-ins, history and settings stay.

Settings > Help shows the Firefox version you have.

To uninstall, open Settings > Help > **Uninstall Output**.

</details>

## For developers

<details>
<summary>Working in this repository</summary>

Start with [AGENTS.md](AGENTS.md), the rules for working here, and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), which says what each file does.
[docs/README.md](docs/README.md) lists every other page. Run `bash verify.sh`
before you propose a change. It needs `git`, `node` and `python3`, and no
browser. Send changes as a pull request to `main`.

| Folder | What is in it |
| --- | --- |
| `profile/chrome/` | Output's window, tabs, menus and pages |
| `profile/user.js`, `autoconfig/`, `policies/` | The Firefox settings Output changes |
| `helper/` | The script that tells Output which Plasma workspace you're on |
| `installer/` | The AppImage and its window |
| `build/` | Output's own build of Firefox |
| `tests/` | The automated checks |
| `icons/` | Output's icons |

</details>

## Part of Shuffle

Output is a complete browser on any desktop. On KDE Plasma, a Space can also
belong to a workspace (one of Plasma's virtual desktops): move to that workspace
and Output shows its Space. The setting is called **Space follows Workspace**,
and you link the two from the Space button in Saved sites.

[Shuffle for Plasma](https://shuffleplasma.com) is a desktop for any PC, especially
tablets. It offers Output as an optional app. There:

- each browser window is a card you can flip through
- the music or video it's playing has controls on the desktop
- your saved sites and groups turn up in Search
- Shuffle Settings > Workspace > Browser links Spaces and workspaces

<p align="center">
<a href="https://github.com/Good-Input-Co/kadunce"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-kadunce-dark.png"><img src="assets/readme/dock-kadunce-light.png" alt="Kadunce" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/tettegouche"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-tettegouche-dark.png"><img src="assets/readme/dock-tettegouche-light.png" alt="Tettegouche" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/temperance"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-temperance-dark.png"><img src="assets/readme/dock-temperance-light.png" alt="Temperance" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/gooseberry"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-gooseberry-dark.png"><img src="assets/readme/dock-gooseberry-light.png" alt="Gooseberry" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/split-rock"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-split-rock-dark.png"><img src="assets/readme/dock-split-rock-light.png" alt="Split Rock" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/shuffle-keyboard"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-shuffle-keyboard-dark.png"><img src="assets/readme/dock-shuffle-keyboard-light.png" alt="Shuffle Keyboard" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/output-browser"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-output-dark.png"><img src="assets/readme/dock-output-light.png" alt="Output Browser" width="112"></picture></a>
</p>

## Help and bugs

In Output, open Settings > Help > **Report a problem**. It copies your Output and
Firefox versions, your system and the names of your extensions, then opens a new
report here for you to paste them into. Say what you did, what happened, your
desktop, and whether you used the AppImage or the terminal.

If Output won't open, report it in this repository's [Issues](../../issues).

## License

Output Browser is licensed under GPL-2.0-or-later. See [LICENSE](LICENSE).
Firefox has its own license, the MPL-2.0. Output Browser is not made or endorsed
by Mozilla.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/good-input-white.png"><img src="assets/readme/good-input-ink.png" alt="Good Input" width="140"></picture><br><i>Good software starts with good input.</i></p>

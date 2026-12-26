<p align="center">
  <img src="assets/readme/hero-1225.jpg" alt="Output Browser showing a photo-filled page under its one slim row" width="100%">
</p>

<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/name-dark.png"><img src="assets/readme/name-light.png" alt="Output Browser" width="490"></picture></h1>

A calm web browser for Linux. It is Firefox underneath, so sites, extensions,
sync and security fixes come from Mozilla. On top sits a smaller frame of its
own: one slim row, a tab strip that folds away, and a start page that keeps your
saved sites in order.

<p>
  <a href="#install"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-install-dark.png"><img src="assets/readme/pill-install-light.png" alt="Install" width="88"></picture></a>
  <a href="#controls"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-controls-dark.png"><img src="assets/readme/pill-controls-light.png" alt="Controls" width="106"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-docs-dark.png"><img src="assets/readme/pill-docs-light.png" alt="Docs" width="80"></picture></a>
  <a href="https://shuffleplasma.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-shuffle-dark.png"><img src="assets/readme/pill-shuffle-light.png" alt="Shuffle for Plasma" width="189"></picture></a>
</p>

For any Linux desktop with your distribution's Firefox. Free and open source.

## What you get

<table>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/features/groups-1225.jpg" alt="A blue tab group open and an orange one folded in Output Browser's tab strip"><br><b>Groups</b><br>Tabs that belong together fold into one piece: the page you were last on, the group's colour behind it and how many tabs it holds. Tap it to open them, tap anywhere else to fold them; a group can be saved to a Shelf and opened again later.</td>
    <td width="50%" valign="top"><b>One slim row</b><br>Back, forward, reload, the address, the star, the tab button with its count and the menu. The tab strip folds down from the tab button, which is Output's own icon.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="assets/readme/features/library-1225.jpg" alt="Saved sites: Favorites in a row and Shelves below"><br><b>A start page that is your library</b><br>Favorites in one row, then Shelves holding groups and folders. Find a saved site searches all of it.</td>
    <td width="50%" valign="top"><img src="assets/readme/features/spaces-1225.jpg" alt="The Space menu over Saved sites, listing Everyday, Work and Family"><br><b>Spaces</b><br>Each Space keeps its own Favorites and Shelves.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><b>Nothing pushed at you</b><br>No news feed, no sponsored tiles, no assistant panel.</td>
    <td width="50%" valign="top"><b>Everything Firefox has</b><br>Extensions, sync, the password manager, tracking protection, the PDF viewer, translation and picture-in-picture.</td>
  </tr>
</table>

On the [Shuffle](https://shuffleplasma.com) desktop, also:

- each browser window is a Card, and its media shows in the media island;
- **Space follows Workspace**: give a Space to a Workspace (in the browser's
  Space list, or Shuffle Settings > Workspace > Browser) and the browser shows
  that Space whenever you're on that Workspace;
- saved sites and groups appear in Shuffle Search.

## Controls

| To | Do |
| --- | --- |
| Show or hide the tab strip | Tap the tab button, Output's icon (with the tabs away it shows how many are open) |
| Move a tab | Hold it for a moment, then drag; with a mouse, drag |
| A tab's menu | Hold a tab and lift, or right-click it |
| Open or fold a group | Tap it to open it, or rest the mouse on it; tap anywhere else to fold it |
| A group's menu (rename, colour, smaller tabs, save) | Hold the folded group, or right-click it |
| Put a tab in a group | The tab's menu > Add tab to group |
| Mute a tab | The tab's menu > Mute tab |
| Switch Space | The Space pill at the top of the start page |

Firefox's own keyboard shortcuts all work.

## Install

**Without a terminal:** download the installer, `Output-Browser-<version>-x86_64.AppImage`,
from the [latest release](https://github.com/Good-Input-Co/output-browser/releases/latest),
allow it to run once (Plasma: Properties > Permissions > "Allow executing file as program";
GNOME: Properties > "Executable as Program"), and open it. It asks before it installs and
opens Output when it's done.

**Quick start** from a terminal, with your distribution's Firefox installed:

```bash
git clone https://github.com/Good-Input-Co/output-browser.git
cd output-browser && bash install.sh
```

Output Browser is then in your app launcher. Every step, explained, is below.

<details>
<summary>Step by step</summary>

### 1. What you need

- Linux on a 64-bit PC.
- Firefox from your distribution's own package, at the current release
  (Arch, CachyOS, Fedora, openSUSE Tumbleweed, Linux Mint). A Snap or Flatpak
  Firefox, or an older ESR one, is not supported yet.
- Any desktop: KDE Plasma, GNOME and others. Space follows Workspace,
  saved sites in Search and pop-out cards come with Shuffle.

### 2. Download

```
git clone https://github.com/Good-Input-Co/output-browser.git
cd output-browser
```

### 3. Install

```
bash install.sh
```

Nothing of your own Firefox changes: Output keeps a private copy of it and a
profile of its own in `~/.local/share/output-browser-gecko`. It appears in your
app launcher as **Output Browser**.

Another folder can be given: `bash install.sh ~/Apps`. If it already holds other
things, Output goes in a folder of its own inside it.

The first time, it asks whether to make Output your default browser, so links
from other apps open in it. It asks once; uninstalling gives the default back.

### 4. Update

```
git pull
bash install.sh
```

Then quit and reopen the browser. Your tabs, sign-ins, bookmarks and
extensions are kept. Installed from a release, Output checks for its own
updates once a day and offers them in Help and the ⋯ menu; it asks first.

Firefox updates need nothing from you: when your system's Firefox updates,
Output takes the same version at its next start, and offers a restart when one
is waiting.

### 5. Uninstall

Settings > Help > Uninstall Output, or:

```
bash uninstall.sh          # keeps your profile
bash uninstall.sh --all    # removes the profile too
```

</details>

## For developers

How the pieces fit together is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md);
[docs/README.md](docs/README.md) lists every document. Run `bash verify.sh`
before an install: it checks every script parses. It needs `node` and
`python3`.

## Part of the Good Input family

Output Browser never needs Shuffle. Shuffle installs it as its web browser and
adds the desktop side of Space follows Workspace to its Settings; without
Shuffle, those parts simply aren't there.

<p align="center">
<a href="https://github.com/Good-Input-Co/kadunce"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-kadunce-dark.png"><img src="assets/readme/dock-kadunce-light.png" alt="Kadunce" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/tettegouche"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-tettegouche-dark.png"><img src="assets/readme/dock-tettegouche-light.png" alt="Tettegouche" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/temperance"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-temperance-dark.png"><img src="assets/readme/dock-temperance-light.png" alt="Temperance" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/gooseberry"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-gooseberry-dark.png"><img src="assets/readme/dock-gooseberry-light.png" alt="Gooseberry" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/split-rock"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-split-rock-dark.png"><img src="assets/readme/dock-split-rock-light.png" alt="Split Rock" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/shuffle-keyboard"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-shuffle-keyboard-dark.png"><img src="assets/readme/dock-shuffle-keyboard-light.png" alt="Shuffle Keyboard" width="112"></picture></a> <a href="https://github.com/Good-Input-Co/output-browser"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/dock-output-dark.png"><img src="assets/readme/dock-output-light.png" alt="Output Browser" width="112"></picture></a>
</p>

## Help and bugs

Report a bug in this repository's [Issues](../../issues).

## Licence

GPL-2.0-or-later; see `LICENSE`. Firefox carries its own licence (MPL-2.0).
Output Browser is not made or endorsed by Mozilla.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/good-input-white.png"><img src="assets/readme/good-input-ink.png" alt="Good Input" width="140"></picture><br><i>Good software starts with good input.</i></p>

<p align="center">
  <img src="assets/readme/banner.webp" alt="Output Browser. One slim row of controls above a page." width="100%">
</p>

Output is a calm web browser for Linux, built on Firefox. It puts everything in one slim
row and folds the tabs away until you want them, so the page gets the screen. Websites,
extensions and Firefox sync work as they do in Firefox.

<p>
  <a href="#install"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-install-dark.png"><img src="assets/readme/pill-install-light.png" alt="Install" width="88"></picture></a>
  <a href="#one-slim-row"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-controls-dark.png"><img src="assets/readme/pill-controls-light.png" alt="Controls" width="106"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-docs-dark.png"><img src="assets/readme/pill-docs-light.png" alt="Docs" width="80"></picture></a>
  <a href="https://shuffleplasma.com"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/pill-shuffle-dark.png"><img src="assets/readme/pill-shuffle-light.png" alt="Shuffle for Plasma" width="189"></picture></a>
</p>

Free and open source, for 64-bit PCs with KDE Plasma, GNOME or another Linux desktop. You
don't need a touchscreen.

## One slim row

Back, forward, reload, the address, the tabs button and the menu are all in one
row. The tabs button is Output's own icon, and shows how many tabs are open. Tap it, and
the tabs fold down.

<img src="assets/readme/features/row.webp" alt="An online magazine in Output. One row has the tabs button, which says 9, the address and the menu." width="100%">

| To | Touch or mouse | Keys |
| --- | --- | --- |
| Show or hide the tabs | Tap or click Output's icon, at the left of the row | `Ctrl+Shift+Space` |
| Move a tab | Hold it for a moment, then drag. With a mouse, drag | |
| Open a tab's menu | Hold the tab and lift, or right-click it | |
| Find an open tab | Tap or click the ⌄ at the left of the tabs | |

Firefox's own keyboard shortcuts work too.

## Groups

Tabs that belong together fold into one, with the group's color and the number of tabs in
it. You can save a group to a Shelf and open it again later.

<img src="assets/readme/features/groups.webp" alt="The tabs folded down over a web page about a cabin. One group is open with four tabs, and another is folded with a 2 on it." width="100%">

| To | Touch or mouse |
| --- | --- |
| Put a tab in a group | Open the tab's menu, then **Add Tab to Group** |
| Open or fold a group | Tap it to open it, and tap anywhere else to fold it |
| Rename or color a group | Hold the folded group, or right-click it |
| Save a group to a Shelf | Open the menu of a tab in it, then **Save group to** |

## Saved sites

Your favorites are in one row. Below them, Shelves hold what you're keeping for a while: a
trip, a recipe, a project.

<img src="assets/readme/features/saved.webp" alt="Saved sites: six favorites in a row, and three shelves named Cabin trip, Soup season and Movie night." width="100%">

| To | Touch or mouse | Keys |
| --- | --- | --- |
| Add the page to your favorites | Open the ⋯ menu, then the star | `Ctrl+D` |
| See everything you've saved | Open the ⋯ menu, then **Saved sites** | |

## Spaces

Use one Space for work and one for home. Each keeps its own favorites, shelves and pinned
tabs, and you can be signed in to a site differently in each.

<img src="assets/readme/features/spaces.webp" alt="The Space menu on a new tab, with Travel, Studio and Home." width="100%">

| To | Touch or mouse |
| --- | --- |
| Switch Space | Tap or click the Space button at the top of a new tab or of **Saved sites** |
| Add a Space | Open that same menu, then **+ New space** |
| Rename a Space | Open it from **Saved sites**, then **Rename this Space** |

## A quiet new tab

A new tab shows search, your favorites and your shelves. It has no news feed, sponsored
sites or AI chat panel. Usage reports to Mozilla are off unless you turn them on.

<img src="assets/readme/features/new-tab.webp" alt="A new tab: a greeting, a search field and six favorites, with the shelves below." width="100%">

## Everything Firefox has

Extensions, sync, saved passwords, tracking protection, the PDF viewer, translation and
picture-in-picture all work.

Output keeps its own copy of Firefox and its own profile. The Firefox you already have,
with its bookmarks and passwords, isn't touched.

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

Output is a complete browser on any desktop. On KDE Plasma, a Space can also belong to a
workspace, which is one of Plasma's virtual desktops. Move to that workspace, and Output
shows its Space. You link the two from the Space button in **Saved sites**.

[Shuffle for Plasma](https://shuffleplasma.com), a desktop for any PC, especially tablets,
offers Output as an optional app. There, each browser window is a card you can flip through,
what it's playing has controls on the desktop, and your saved sites and groups turn up in
Search. These are Shuffle's other parts:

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

## Photo credits

The websites in the pictures are made up. The cabin photo is by
[Lisa Hupp, U.S. Fish and Wildlife Service](https://commons.wikimedia.org/wiki/File:Dolly_Varden_Public_Use_Cabin_in_the_snow_(51080238666).jpg),
and the ship is on [a postcard from 1905](https://commons.wikimedia.org/wiki/File:Mataafa_postcard.jpg).
Both are in the public domain.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/good-input-white.png"><img src="assets/readme/good-input-ink.png" alt="Good Input" width="140"></picture><br><i>Good software starts with good input.</i></p>

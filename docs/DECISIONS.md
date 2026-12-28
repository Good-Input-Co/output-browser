# Decisions

Why Output works the way it does, and what we tried or turned down. Look here
before you propose a different approach. [TERMINOLOGY.md](TERMINOLOGY.md) explains
the names, such as Space and Shelf.

## Firefox underneath, not Chromium

Output is built on Firefox.

**Why:**

- Firefox lets Output rearrange its window without rebuilding the browser.
- Extensions, sync and the password manager keep working.
- Security fixes come from Mozilla.

**We tried** Chromium first, through the Chromium Embedded Framework (CEF). Each
Chromium release needed about 100 GB of disk and several hours to build.

## A private copy of Firefox

Output runs on its own copy of a Firefox and never changes the one you use.

- **The terminal install** copies the system's Firefox. At each start, Output
  copies it again if the system has a newer one. You get a security fix with the
  first restart after your system does.
- **The AppImage** brings a Firefox built under Output's name, so the computer
  needs no Firefox. Output's releases bring newer ones. A small fix downloads
  quietly, and Output restarts for it only when you ask.

**Why:** Mozilla's trademark rules don't allow a changed Firefox to be handed out
under its name. A copy made on your own computer hands nothing out, and a build
under Output's name is allowed.

## One slim row, and tabs that fold away

The tabs are hidden until you tap Output's icon.

**Why:** the page gets the height, and the tabs are one tap away.

## Output's icon is the tab button

Output's icon sits in the window's top corner, the size and place that desktop
title bars give an app's icon. It shows and hides the tabs:

- While the tabs are hidden, its white front covers the icon and shows how many
  are open.
- When they appear, the front slides aside, the icon's rose edges show, and the
  number goes.

**Why:** the number makes the icon look like a button, for touch as well as a
mouse, and tells you what's hidden.

The first window you ever open starts with its tabs showing, so you see the whole
icon first.

## No tab joins its page

Every tab is a separate rounded piece. The open tab takes the color of the top of
its page, unless you turn that off in Settings.

**We tried** tabs that join the page below them. The shape broke at the edges of
groups and with pinned tabs.

## Groups fold to one piece

A folded group is one tab. It shows the page you were last on in that group, with the
group's color as two edges behind it, and how many tabs it holds.

- Only the color marks the group in the tab row. Its name shows in its menu and on
  Shelves.
- A tap opens the group in place. A tap anywhere else folds it.
- A pinned tab that you add to a group is unpinned and joins it.

## One gap everywhere in the tab row

Everything in the tab row sits 6 px from the next: pinned tabs, folded groups, tabs in a
group, other tabs and the tab you're on. Each keeps its gap after it. A tab inside a
group keeps it before.

Two gaps are different:

- 4 px between the tabs of an open group
- 15 px after the last pinned tab or group, with a thin line in it

## Sound on a pin-sized tab

A pin-sized tab that makes sound shows a speaker in place of its icon, at the
same size. The first tap opens the tab. On a pinned tab, the next tap mutes it or
turns the sound back on. **Mute tab** is in the tab's menu too. On a full tab, the
speaker is the mute button.

## Spaces are independent, and following a workspace is a choice

- A Space belongs to one workspace at most, and a workspace to one Space. If you
  give a Space to another workspace, it moves.
- Output changes Space only when the workspace changes. A Space you pick by hand
  stays until then.
- When you go to a workspace with no Space, the Space you were in stays.

## The browser works without Shuffle

Every browsing feature works without Shuffle, the desktop that offers Output as
an app. Shuffle adds cards, media controls, Search and a page in its Settings.
Without it, those parts are left out.

## Long lists get a search field

Spaces and workspaces are chosen from rows with a search field, never from a row
of buttons.

**Why:** 25 workspaces and 25 Spaces are as easy to read as 4.

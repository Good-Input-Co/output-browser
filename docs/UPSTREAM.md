# What Output needs from Firefox

Output changes Firefox's window from the outside, so a new Firefox can move or
rename a part that Output uses. This page lists those parts, what you see when
one breaks, and what Mozilla's trademarks allow.

Check each new Firefox release with Output before you rely on it. When Output
can't find a part, `output.uc.js` says so in the log. The newest Firefox that has
been checked is in `profile/chrome/firefox-tested.txt`.

## The tab button

The tab button (`#ob-tabs`) shows and hides the tabs, so a break here is the
most serious.

| Part of Firefox | What you see if it moves |
| --- | --- |
| `#nav-bar`, `#nav-bar-customization-target`, `#urlbar-container` | No tab button; the tabs stay showing |
| `#navigator-toolbox`, `#TabsToolbar`, `#titlebar` | Firefox's own tab row, always showing |
| `gBrowser.tabs` and a tab's `hidden` and `closing` | The button with no number |
| `TabOpen`, `TabClose`, `TabShow`, `TabHide` on `gBrowser.tabContainer` | A number that stops changing |
| `#tabbrowser-tabbox` | The tabs over the page's top edge, or a page that doesn't move for them |
| `toolbartabstop` | A button the Tab key can't reach |
| `general.config.filename`, `browser-delayed-startup-finished` | Firefox's own tab row, always showing, and Output's row unfinished |

Output hides the tabs only in a window where its script has started and the
button can be pressed. Otherwise they stay showing. `Ctrl+Shift+Space` and the
**Tab row** setting bring them out without the button.

`tests/startup.sh` presses the button on the current Firefox and on the beta,
daily and on every change.

## Other parts

- The tab row and the `tab-group` element
- The tab group editor
- How far the address bar's open results reach past the field
  (`--urlbar-background-overhang-open`)
- The session store (`window.SessionStore`)
- The bookmarks service
- The settings file (`general.config.filename`)

`tests/modules.py` and `tests/reach.py` check for the modules and names that
Output calls.

## Mozilla's trademarks

Mozilla's trademark policy doesn't allow a changed Firefox to be handed out under
its name. Output gets its Firefox in two ways:

- **The terminal install** copies the Firefox already on the computer. Nothing is
  handed out.
- **The AppImage** carries Output's own build. It must have no Mozilla branding,
  or be renamed. `build/` makes it under Output's name, with Firefox's own files
  unchanged. [build/README.md](../build/README.md) says what it needs and what it
  leaves out.

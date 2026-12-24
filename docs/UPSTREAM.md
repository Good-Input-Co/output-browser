# Upstream

## Firefox

The frame is written against the current Firefox release (161). Each new
release is checked against the frame before it is installed: Firefox can
rename or move a window part the frame restyles, and `output.uc.js` logs when
it can't find one.

Parts of Firefox the frame relies on: the tab strip and `tab-group` element,
the tab group editor, the address bar's open-results overhang
(`--urlbar-background-overhang-open`), the session store
(`window.SessionStore`), the bookmarks service, and the settings-file
mechanism (`general.config.filename`).

The tab button (`#ob-tabs`) leans on these, and when one moves:

| Part of Firefox | What a person sees if it moves |
| --- | --- |
| `#nav-bar`, `#nav-bar-customization-target`, `#urlbar-container` | No tab button; the tabs stay out |
| `#navigator-toolbox`, `#TabsToolbar`, `#titlebar` | Firefox's own tab row, always showing |
| `gBrowser.tabs` and a tab's `hidden` and `closing` | The button with no number |
| `TabOpen`, `TabClose`, `TabShow`, `TabHide` on `gBrowser.tabContainer` | A number that stops changing |
| `#tabbrowser-tabbox` | The tabs over the page's top edge, or a page that doesn't move for them |
| `toolbartabstop` | A button the Tab key can't reach |
| `general.config.filename`, `browser-delayed-startup-finished` | Firefox's own tab row, always showing, and Output's row unfinished |

The tab row is put away only in a window where Output's script has started and
its button can be pressed; otherwise the tabs stay out. Ctrl+Shift+Space and
Settings' "Tab row" bring them out without the button. `tests/startup.sh` uses
the button on the current Firefox and on the beta, daily and on every change.

## Mozilla's trademarks

Output Browser uses the computer's own Firefox and never hands out a changed
copy of it. A build of Firefox shipped with Output must be unbranded or
renamed, under Mozilla's trademark policy.

`build/` makes such a build, under Output's name and with Firefox's own files
unchanged. [build/README.md](../build/README.md) says what it needs and what
it leaves out.

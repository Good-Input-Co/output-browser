# Limitations

What Output doesn't do yet, or does imperfectly.

Output runs on your system's Firefox if you installed it from a terminal, and on
its own Firefox build if you used the AppImage. The rows about the system's
Firefox and the distribution's package are for the terminal install only.

| Limitation | Effect |
| --- | --- |
| The private Firefox copy follows the system's Firefox at the browser's next start | A Firefox update installed while Output is open waits for a restart; Help and the ⋯ menu offer one |
| Needs Firefox from the distribution's package | Ubuntu (Snap Firefox) and Debian stable (ESR) need Mozilla's own package, or the AppImage |
| An AppImage install gets Firefox's fixes only from Output's releases | We aim to publish one within 48 hours of a Firefox security fix. Settings > Help warns you when your Firefox is more than six weeks old |
| Output's code is loaded into Firefox's window | A new Firefox can move a part that Output uses. Settings > Help says when your Firefox is newer than the one Output was last checked on |
| Releases aren't signed | The AppImage and updates are protected by HTTPS only |
| Saved sites in Search and pop-out cards need Shuffle | Without Shuffle, they're left out of Settings and the menus |
| Without Shuffle, there's no switch for Space follows Workspace | On KDE Plasma it still works for a Space you've linked. To stop it, set **This Space goes with** to Off in Saved sites |
| Firefox's translation panel keeps Firefox's look | It works, but doesn't match the rest of Output |
| Tested on 64-bit PCs, on Arch Linux and CachyOS with Plasma and on Fedora with GNOME | ARM computers are untested |

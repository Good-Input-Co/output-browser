# Limitations

| Limitation | Effect |
| --- | --- |
| The private Firefox copy follows the system's Firefox at the browser's next start | A Firefox update installed while Output is open waits for a restart; Help and the ⋯ menu offer one |
| A person's own install and the system package share one folder | The person's own install wins: it stays as it is and updates itself until it is uninstalled, then the package sets up its copy around the same profile |
| Removing the system package leaves each person's copy and profile | `bash ~/.local/share/output-browser-gecko/uninstall.sh --all` removes them |
| Needs Firefox from the distribution's package (until Output's own Firefox build ships) | Ubuntu (Snap Firefox) and Debian stable (ESR) need Mozilla's own package |
| The frame is code loaded into Firefox's window | A new Firefox can move a part the frame relies on; Help notes a Firefox newer than the one Output was last checked on (`profile/chrome/firefox-tested.txt`) |
| Output's own updates come from GitHub releases | No release has been published yet; until then updates come from `git pull` and `install.sh` |
| The installer and updates are checked by HTTPS only | Releases aren't signed yet |
| Output's own Firefox build (not yet shipped) has no updater of its own | Each Firefox release needs a new build and a new installer |
| Space follows Workspace, saved sites in Search and pop-out cards need Shuffle | Without Shuffle these are left out of Settings and the menus |
| A few Firefox panels keep Firefox's look | Site information, permission bubbles, the translation bar, find in page and the PDF toolbar |
| Tested on 64-bit PCs (Arch/CachyOS with Plasma, Fedora with GNOME) | ARM machines untested |

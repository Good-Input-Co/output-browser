# Testing

How to check a change, first with scripts and then on a real desktop.

## The scripts

| Command | What it checks | Needs | GitHub runs it |
| --- | --- | --- | --- |
| `bash verify.sh` | The files, without starting anything | `git`, `node`, `python3` | On every push and pull request |
| `bash tests/install.sh` | Installing, updating and uninstalling, over a made-up Firefox | `node` | On every push and pull request |
| `bash tests/startup.sh <Firefox folder>` | Output starting with no screen | A Firefox folder, `python3` | On every push and pull request, and daily, on the current Firefox and the beta |

Run `verify.sh` before every push. Run the other two when you change the
installer or anything in `profile/`, `autoconfig/` or `policies/`.

`verify.sh` checks that:

- every script parses
- no log line could name a page, site, file, group or Space
- no public text has some known ways of naming a person, or a link to a private
  design page
- `VERSION` looks like `0.1.2`
- `tests/media-fill.mjs` passes. It takes the media reader through a Netflix
  visit on a stand-in page and reads what the desktop is told:
  - the home page's trailer, and the preview under the pointer, have no name
  - a show has its name and episode
  - going back to the home page takes the name away

`tests/startup.sh` installs Output into a throwaway home folder. It checks that
every part starts, that the tab button works, and that a private page leaves
nothing behind in the install folder. It also runs:

- `tests/modules.py`, which checks that this Firefox has every module Output
  asks for
- `tests/reach.py`, which checks that every part of Firefox that Output calls by
  name is still there

## On a real desktop

Check anything a person sees by hand, on a running desktop and on the screen
sizes Output is used on. Use throwaway tabs, groups and Spaces, never a person's
own.

- **How it looks:** take a screenshot. Measure the edges of each piece in device
  pixels, and compare them with [DECISIONS.md](DECISIONS.md) and
  [LOOK.md](LOOK.md).
- **How it behaves:** write down the steps, what should happen, and the line
  `run.log` should show. Output logs what it does, such as opening a group or
  closing a spare start tab.

A change is finished when its checks pass on a real desktop.

### Saving power on an idle page

When you leave Output alone, it stops the page's animations to save power. To
check this on a 120 Hz screen, count how often the screen updates:

1. Cover the screen with Output's window and open a GitHub repository page.
2. Leave it for 35 seconds. Resting starts at 20 seconds, so count from there.
3. Expect 5 updates a second or fewer, and `held N page animation(s): …` in
   `run.log`.
4. Move the mouse. Expect more than 100 updates a second within a second, and
   `let go N` in the log.

A paused video stays at 1 to 3 updates a second.

## What not to do

- Never move windows with window-manager scripts during a test. It can crash the
  window manager.
- Never touch `~/.local/share/output-browser`. An earlier version of Output kept
  its data there.

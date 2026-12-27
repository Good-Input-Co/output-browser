#!/usr/bin/env python3
# Tells the browser which Workspace the desktop is on, for "Space follows
# Workspace": the desktop's Workspaces (KWin's virtual desktops) and the
# current one go to a small file the browser reads, each time they change.
#   workspace-helper.py OUT.json BROWSER_PID [PROFILE]
# One runs at a time; it ends with the browser. A browser that restarts
# itself (Help > Restart Output) comes back as a new process, which takes
# the profile's lock: the helper follows it there. A helper started while an
# older one is still finishing waits for it, rather than leaving no helper,
# and leaves as soon as that one serves the same browser (a link opened from
# another app starts the launcher, and so a helper, for a browser already
# served).
import fcntl, json, os, re, shlex, subprocess, sys, threading, time

OUT, PID = sys.argv[1], int(sys.argv[2])
PROF = sys.argv[3] if len(sys.argv) > 3 else ""
# The browser's own files: a process counts as Output's only if it runs them.
FILES = os.path.join(os.path.dirname(os.path.abspath(OUT)), "firefox") + "/"
# How long a closed browser may take to come back from a restart.
GRACE = float(os.environ.get("OB_WORKSPACE_GRACE", "20"))
NAME = "org.kde.KWin"
PATH = "/VirtualDesktopManager"
FACE = "org.kde.KWin.VirtualDesktopManager"


def alive(pid):
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def successor():
    """The browser now holding the profile, if it isn't the one we were given."""
    if not PROF:
        return None
    try:
        pid = int(os.readlink(os.path.join(PROF, "lock")).rsplit("+", 1)[1])
        with open("/proc/%d/cmdline" % pid, "rb") as f:
            cmd = f.read().replace(b"\0", b" ").decode("utf-8", "replace")
    except (OSError, ValueError, IndexError):
        return None
    return pid if pid != PID and FILES in cmd else None


# Which browser the helper holding the lock serves, for a helper waiting.
SERVED = OUT + ".served"
holding = False


def serve():
    tmp = SERVED + ".tmp"
    with open(tmp, "w") as f:
        f.write(str(PID))
    os.replace(tmp, SERVED)


def served():
    try:
        with open(SERVED) as f:
            return int(f.read().strip())
    except (OSError, ValueError):
        return None


def follow():
    """The browser's process, the restarted one after a restart; None once closed."""
    global PID
    if alive(PID):
        return PID
    until = time.time() + GRACE
    while True:
        n = successor()
        if n:
            PID = n
            if holding:
                serve()
                print("[output-browser] workspace: following the restarted browser", flush=True)
            return PID
        if time.time() > until:
            return None
        time.sleep(0.5)


lock = open(OUT + ".lock", "w")
while True:
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        holding = True
        serve()
        break
    except OSError:
        # Nothing to serve, or the helper holding the lock already serves it.
        if follow() is None or served() == PID:
            sys.exit(0)
        time.sleep(2)


def prop(name):
    """A property of KWin's desktops, through busctl (part of systemd)."""
    r = subprocess.run(["busctl", "--user", "--json=short", "get-property", NAME, PATH, FACE, name],
                       capture_output=True, text=True, timeout=3)
    if r.returncode == 0 and r.stdout.strip():
        return json.loads(r.stdout)["data"]
    # Older busctl: plain text, as `s "id"` or `a(uss) 2 0 "id" "name" 1 ...`.
    r = subprocess.run(["busctl", "--user", "get-property", NAME, PATH, FACE, name],
                       capture_output=True, text=True, timeout=3)
    words = shlex.split(r.stdout)
    if not words:
        raise RuntimeError("no answer")
    if words[0] == "s":
        return words[1]
    n, rest, out = int(words[1]), words[2:], []
    for i in range(n):
        out.append([int(rest[3 * i]), rest[3 * i + 1], rest[3 * i + 2]])
    return out


last = None


def write(why):
    global last
    try:
        cur, desks = prop("current"), prop("desktops")
    except Exception as e:  # KWin not answering: leave the last word standing
        print("[output-browser] workspace: KWin didn't answer (%s): %s" % (why, e), flush=True)
        return
    doc = {"current": cur, "desktops": [{"id": d[1], "name": d[2], "n": int(d[0]) + 1} for d in desks]}
    text = json.dumps(doc, ensure_ascii=False)
    if text == last:
        return
    last = text
    tmp = OUT + ".tmp"
    with open(tmp, "w") as f:
        f.write(text)
    os.replace(tmp, OUT)


def watchdog(mon):
    while True:
        time.sleep(1)
        if follow() is None:
            mon.terminate()
            os._exit(0)


write("start")
mon = subprocess.Popen(["dbus-monitor", "--session", "type='signal',interface='%s'" % FACE],
                       stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
threading.Thread(target=watchdog, args=(mon,), daemon=True).start()
for line in mon.stdout:
    if re.search(r"member=(currentChanged|desktopCreated|desktopRemoved|desktopDataChanged|countChanged)", line):
        write("changed")

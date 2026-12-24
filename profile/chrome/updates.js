// Output Browser: updates for Output itself (its frame, pages and settings).
// Firefox updates reach Output with the system's Firefox (or Output's own
// build); this is for the rest. Once a day Output asks GitHub for its latest
// release. When one is newer than this copy, the ⋯ menu and the Help page
// offer it. Updating downloads that release, runs its installer over this
// install (sign-ins, history and settings are kept), and restarts Output.
// Nothing is downloaded or changed until the person asks.
(function () {
  "use strict";
  if (window.obUpdates) return;
  const log = m => console.log("[output-browser] updates: " + m);
  const P = Services.prefs;
  const REPO = "Good-Input-Co/output-browser";
  const CHECK = "outputbrowser.updates.check", LAST = "outputbrowser.updates.last", AVAIL = "outputbrowser.updates.available";
  const DAY = 24 * 60 * 60;

  // The install's folder: the private Firefox copy sits in <folder>/firefox.
  const kit = () => Services.dirsvc.get("GreD", Ci.nsIFile).parent.path;
  function readText(path) {
    try {
      const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      f.initWithPath(path);
      if (!f.exists()) return "";
      const s = Cc["@mozilla.org/network/file-input-stream;1"].createInstance(Ci.nsIFileInputStream);
      s.init(f, -1, 0, 0);
      const t = Cc["@mozilla.org/scriptableinputstream;1"].createInstance(Ci.nsIScriptableInputStream);
      t.init(s);
      const v = t.read(t.available());
      s.close();
      return v;
    } catch (e) { return ""; }
  }
  // "0.1.0 (abc1234)" in version.txt; the version is the first word.
  const mine = () => {
    try {
      const f = Services.dirsvc.get("UChrm", Ci.nsIFile); f.append("version.txt");
      const w = readText(f.path).trim().split(/\s+/)[0] || "";
      return /^\d+\.\d+\.\d+$/.test(w) ? w : "";
    } catch (e) { return ""; }
  };
  const parts = v => String(v).replace(/^v/, "").split(/[.-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
  function newer(a, b) {
    const x = parts(a), y = parts(b);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
    return false;
  }
  let latest = null; // { v, tarball, page }
  const listeners = new Set();
  const tell = () => { for (const f of listeners) { try { f(latest); } catch (e) {} } };

  // A system package's copy: the system brings new versions, so nothing is
  // asked or offered here.
  const SYSTEM = P.getBoolPref("outputbrowser.system", false);

  async function check(why) {
    if (SYSTEM) return null;
    const have = mine();
    if (!have) { log("no version on this copy (" + why + "), so no check"); return null; }
    try {
      const r = await fetch("https://api.github.com/repos/" + REPO + "/releases/latest",
        { headers: { Accept: "application/vnd.github+json" }, credentials: "omit", cache: "no-store" });
      P.setIntPref(LAST, Math.floor(Date.now() / 1000));
      if (r.status === 404) { log("no releases yet (" + why + ")"); latest = null; P.clearUserPref(AVAIL); tell(); return null; }
      if (!r.ok) { log("check failed: " + r.status); return latest; }
      const j = await r.json();
      const tag = String(j.tag_name || "").replace(/^v/, "");
      if (tag && newer(tag, have) && j.tarball_url) {
        latest = { v: tag, tarball: j.tarball_url, page: j.html_url || "" };
        P.setStringPref(AVAIL, tag);
        log("Output " + tag + " is out; this is " + have + " (" + why + ")");
      } else {
        latest = null;
        P.clearUserPref(AVAIL);
        log("up to date at " + have + " (" + why + ")");
      }
    } catch (e) { log("check: " + e); }
    tell();
    return latest;
  }

  function run(args, name) {
    return new Promise(resolve => {
      const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
      f.initWithPath("/usr/bin/env");
      const p = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
      p.init(f);
      p.runAsync(args, args.length, { observe(s, topic) {
        const ok = topic === "process-finished" && p.exitValue === 0;
        log(name + (ok ? " done" : " failed (" + topic + " " + p.exitValue + ")"));
        resolve(ok);
      } });
    });
  }
  let busy = false;
  // Download, unpack, install over this copy, restart. Returns false and
  // leaves this copy as it was if any step fails.
  async function apply() {
    if (busy || !latest) return false;
    busy = true;
    const dir = PathUtils.join(kit(), "update"), tgz = PathUtils.join(dir, "output-" + latest.v + ".tar.gz"), src = PathUtils.join(dir, "output-" + latest.v);
    try {
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
      await IOUtils.makeDirectory(src, { createAncestors: true });
      const r = await fetch(latest.tarball, { credentials: "omit", cache: "no-store" });
      if (!r.ok) throw new Error("download " + r.status);
      await IOUtils.write(tgz, new Uint8Array(await r.arrayBuffer()));
      log("downloaded " + latest.v);
      if (!(await run(["tar", "-xzf", tgz, "-C", src, "--strip-components=1"], "unpack"))) throw new Error("unpack");
      if (!(await IOUtils.exists(PathUtils.join(src, "install.sh")))) throw new Error("no installer in the release");
      // The same Firefox this install was made with (the system's, or Output's own build).
      const from = (readText(PathUtils.join(kit(), "refresh-firefox.sh")).match(/^SRC="([^"]+)"/m) || [])[1];
      const env = ["OUTPUT_DEFAULT=no"]; if (from) env.push("FIREFOX_DIR=" + from);
      if (!(await run([...env, "bash", PathUtils.join(src, "install.sh"), kit()], "install of " + latest.v))) throw new Error("install");
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
      // A second profile keeps its own copy of the frame, which the launcher
      // refreshes; a restart skips the launcher, so it is refreshed here.
      const own = PathUtils.join(kit(), "profile");
      if (PathUtils.profileDir !== own) {
        const from = PathUtils.join(own, "chrome"), to = PathUtils.join(PathUtils.profileDir, "chrome");
        for (const f of await IOUtils.getChildren(from)) if (!f.endsWith("/ob-data.js")) await IOUtils.copy(f, to, { recursive: true });
      }
      // The frame's scripts are kept ready-made between starts; the next
      // start must use the new ones.
      try { Services.appinfo.invalidateCachesOnRestart(); } catch (e) {}
      log("installed " + latest.v + "; restarting");
      Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart);
      return true;
    } catch (e) {
      log("update to " + latest?.v + " stopped: " + e);
      busy = false;
      return false;
    }
  }

  // ---- Firefox underneath. The launcher brings the system's newer Firefox
  // (or a newer own build) into Output's copy at each start; while Output
  // stays open it keeps running the old one. When a newer one waits, Output
  // says so and offers a restart, which goes through the launcher so the copy
  // is made and the session comes back.
  const fromDir = () => (readText(PathUtils.join(kit(), "refresh-firefox.sh")).match(/^SRC="([^"]+)"/m) || [])[1] || "";
  let firefoxWaiting = null;
  function watchFirefox(why) {
    const src = fromDir();
    if (!src) return;
    const v = (readText(PathUtils.join(src, "application.ini")).match(/^Version=(.+)$/m) || [])[1]?.trim() || "";
    const now = Services.appinfo.version;
    const next = v && v !== now && newer(v, now) ? v : null;
    if (next !== firefoxWaiting) {
      firefoxWaiting = next;
      log(next ? "Firefox " + next + " is waiting; this window runs " + now + " (" + why + ")" : "Firefox is current at " + now);
      tell();
    }
  }
  function restartForFirefox() {
    // The session comes back after the launcher's start, as after any restart.
    P.setBoolPref("browser.sessionstore.resume_session_once", true);
    const k = kit();
    // This profile's window comes back once it has closed. Another profile's
    // open window would keep pgrep finding Output, so that wait is a short
    // one: it is only for this window's last helpers to go. A window that
    // stays open after all (a page asked to stay) gets no second one.
    const script = 'n=0; while kill -0 "$2" 2>/dev/null; do n=$((n+1)); [ $n -gt 240 ] && exit; sleep 0.5; done; ' +
      'n=0; while [ $n -lt 20 ] && pgrep -f "$1/firefox/" >/dev/null 2>&1; do n=$((n+1)); sleep 0.5; done; exec "$1/run.sh"';
    const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
    f.initWithPath("/usr/bin/env");
    const p = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
    p.init(f);
    const args = ["setsid", "-f", "bash", "-c", script, "output-restart", k, String(Services.appinfo.processID)];
    p.runAsync(args, args.length);
    log("restarting through the launcher for Firefox " + firefoxWaiting);
    Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
  }
  setTimeout(() => watchFirefox("start"), 15000);
  setInterval(() => watchFirefox("every 30 minutes"), 30 * 60 * 1000);

  window.obUpdates = {
    get firefox() { return firefoxWaiting; },
    restartForFirefox,
    version: mine,
    get latest() { return latest; },
    check: () => check("asked"),
    apply,
    watch(f) { listeners.add(f); f(latest); return () => listeners.delete(f); },
  };
  // A known update from an earlier check shows straight away; the check
  // itself runs once a day, a little after start.
  const known = SYSTEM ? "" : P.getStringPref(AVAIL, "");
  // (A test can name its own download with outputbrowser.updates.testTarball.)
  if (known && newer(known, mine())) latest = { v: known, tarball: P.getStringPref("outputbrowser.updates.testTarball", "") || "https://api.github.com/repos/" + REPO + "/tarball/v" + known, page: "" };
  else if (known) P.clearUserPref(AVAIL);
  const due = () => P.getBoolPref(CHECK, true) && Date.now() / 1000 - P.getIntPref(LAST, 0) > DAY;
  setTimeout(() => { if (due()) check("daily"); }, 20000);
  setInterval(() => { if (due()) check("daily"); }, 6 * 60 * 60 * 1000);
})();

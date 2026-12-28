// Output Browser: updates for Output itself (its frame, pages and settings),
// and for Output's own Firefox when it runs on one. On the system's Firefox,
// Firefox updates come with the system. Output's own Firefox (the one the
// installer carries) comes only from Output's releases: each release carries
// one, and an update brings it in when it is newer. Once a day Output asks GitHub for its latest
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
  const AVAIL_FF = "outputbrowser.updates.availableFirefox";
  const TEST_RELEASE = (() => {
    const u = P.getStringPref("outputbrowser.updates.testRelease", "");
    return /^http:\/\/(127\.0\.0\.1|localhost):\d+\//.test(u) ? u : "";
  })();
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
  // Output's own Firefox, when this install runs on one: the installer keeps
  // it in <folder>/firefox-own, and the launcher copies it from there.
  const fromDir = () => (readText(PathUtils.join(kit(), "refresh-firefox.sh")).match(/^SRC="([^"]+)"/m) || [])[1] || "";
  const iniVersion = dir => (readText(PathUtils.join(dir, "application.ini")).match(/^Version=(.+)$/m) || [])[1]?.trim() || "";
  const ownFirefox = () => { const d = fromDir(); return d && d === PathUtils.join(kit(), "firefox-own") ? d : ""; };
  // A Firefox package on a release: output-browser-<version>.<locale>.linux-x86_64.tar.xz.
  function firefoxAsset(j) {
    for (const a of j.assets || []) {
      const m = /^output-browser-(\d+(?:\.\d+){0,2})\..*linux-x86_64\.tar\.xz$/.exec(a.name || "");
      if (m && a.browser_download_url) return { v: m[1], url: a.browser_download_url };
    }
    return null;
  }
  // How old Output's own Firefox is, in days, from its build date. Firefox
  // ships security fixes about every four weeks, so past six weeks without a
  // newer one, Output says that this Firefox may be missing them.
  const STALE_DAYS = 42;
  function ownAge() {
    if (!ownFirefox()) return 0;
    const m = /^(\d{4})(\d{2})(\d{2})/.exec(Services.appinfo.appBuildID || "");
    if (!m) return 0;
    return Math.floor((Date.now() - Date.UTC(+m[1], +m[2] - 1, +m[3])) / 864e5);
  }
  let latest = null; // { v, tarball, page, firefox: { v, url } | null, label }
  const listeners = new Set();
  const tell = () => { for (const f of listeners) { try { f(latest); } catch (e) {} } };

  async function check(why) {
    const have = mine();
    if (!have) { log("no version on this copy (" + why + "), so no check"); return null; }
    try {
      const r = await fetch(TEST_RELEASE || "https://api.github.com/repos/" + REPO + "/releases/latest",
        { headers: { Accept: "application/vnd.github+json" }, credentials: "omit", cache: "no-store" });
      P.setIntPref(LAST, Math.floor(Date.now() / 1000));
      if (r.status === 404) { log("no releases yet (" + why + ")"); latest = null; P.clearUserPref(AVAIL); tell(); return null; }
      if (!r.ok) { log("check failed: " + r.status); return latest; }
      const j = await r.json();
      const tag = String(j.tag_name || "").replace(/^v/, "");
      // On Output's own Firefox, a release whose Firefox is newer is an
      // update too, even when Output's own version is the same.
      const own = ownFirefox(), ff = own ? firefoxAsset(j) : null;
      const ffNew = fromRelease(ff) && P.getStringPref(TRIED, "") !== ff.url && newer(ff.v, iniVersion(own) || Services.appinfo.version) ? ff : null;
      if (tag && j.tarball_url && (newer(tag, have) || ffNew)) {
        latest = { v: tag, tarball: j.tarball_url, page: j.html_url || "", firefox: ffNew,
          label: newer(tag, have) ? "Update to " + tag : "Update Firefox to " + ffNew.v };
        P.setStringPref(AVAIL, tag);
        if (ffNew) P.setStringPref(AVAIL_FF, JSON.stringify(ffNew)); else P.clearUserPref(AVAIL_FF);
        log((newer(tag, have) ? "Output " + tag + " is out; this is " + have : "Output " + tag + " carries Firefox " + ffNew.v) +
          (ffNew && newer(tag, have) ? ", with Firefox " + ffNew.v : "") + " (" + why + ")");
      } else {
        latest = null;
        P.clearUserPref(AVAIL); P.clearUserPref(AVAIL_FF);
        log("up to date at " + have + " (" + why + ")");
      }
    } catch (e) { log("check: " + e); }
    tell();
    if (latest?.firefox) fetchFirefox(why);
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
  // One update at a time for all of Output's windows: each window runs this
  // file, so the mark is a pref, with the time it was set (a mark older than
  // half an hour is from a browser that stopped part way).
  const BUSY = "outputbrowser.updates.busy";
  const lock = () => {
    const now = Math.floor(Date.now() / 1000);
    if (now - P.getIntPref(BUSY, 0) < 1800) return false;
    P.setIntPref(BUSY, now);
    return true;
  };
  const unlock = () => P.clearUserPref(BUSY);
  // Only Output's own release downloads count as a Firefox to bring in.
  // A test can stand in its own release (outputbrowser.updates.testRelease,
  // the address of a release's JSON on this computer, such as
  // http://127.0.0.1:8765/release.json); its packages may then come from the
  // same place.
  const RELEASES = TEST_RELEASE ? new URL(TEST_RELEASE).origin + "/" : "https://github.com/" + REPO + "/releases/download/";
  const fromRelease = ff => !!ff && typeof ff.url === "string" && ff.url.startsWith(RELEASES) && /^\d+(\.\d+){0,2}$/.test(ff.v || "");
  // A package that turned out mislabelled or broken isn't fetched again.
  const TRIED = "outputbrowser.updates.triedFirefox";

  // If the browser stopped between moving the old Firefox aside and moving
  // the new one in, the old one goes back, so the launcher has one to copy.
  async function mendFirefox() {
    const d = PathUtils.join(kit(), "firefox-own");
    if (!(await IOUtils.exists(d)) && (await IOUtils.exists(d + ".old"))) {
      await IOUtils.move(d + ".old", d);
      log("put the kept Firefox back after an update that stopped part way");
    }
  }
  // Downloads the release's Firefox into the work folder and checks it is
  // whole: it says the version it is named for and holds the program.
  async function stageFirefox(dir, ff) {
    if (!fromRelease(ff)) throw new Error("the Firefox isn't from Output's releases");
    const fdir = PathUtils.join(dir, "firefox"), pkg = PathUtils.join(dir, "firefox.tar.xz");
    const fr = await fetch(ff.url, { credentials: "omit", cache: "no-store" });
    if (!fr.ok) throw new Error("Firefox download " + fr.status);
    await IOUtils.write(pkg, new Uint8Array(await fr.arrayBuffer()));
    log("downloaded Firefox " + ff.v);
    await IOUtils.makeDirectory(fdir, { createAncestors: true });
    // A failed unpack (a full disk, say) is tried again later; a package that
    // unpacked but isn't what it is named for is not.
    if (!(await run(["tar", "-xJf", pkg, "-C", fdir, "--strip-components=1"], "unpack Firefox"))) throw new Error("unpack Firefox");
    if (iniVersion(fdir) !== ff.v || !(await IOUtils.exists(PathUtils.join(fdir, "output-browser")))) {
      P.setStringPref(TRIED, ff.url);
      throw new Error("the release's Firefox isn't what it is named for");
    }
    await IOUtils.remove(pkg, { ignoreAbsent: true });
    return fdir;
  }
  // Moves a checked Firefox in place of the kept one. The launcher copies it
  // in at the next start; the window running now keeps the old one.
  async function swapFirefox(fdir) {
    const d = ownFirefox();
    await mendFirefox();
    await IOUtils.remove(d + ".old", { recursive: true, ignoreAbsent: true });
    await IOUtils.move(d, d + ".old");
    try { await IOUtils.move(fdir, d); }
    catch (e) { await IOUtils.move(d + ".old", d); throw e; }
    await IOUtils.remove(d + ".old", { recursive: true, ignoreAbsent: true });
    log("Firefox " + iniVersion(d) + " is in place for the next start");
  }

  // Download, unpack, install over this copy, restart. Returns false and
  // leaves this copy as it was if any step fails. The person asked for it,
  // so it restarts at once.
  async function apply() {
    if (!latest) return false;
    // null: another window's update, or the quiet Firefox fetch, is running.
    if (!lock()) return null;
    const dir = PathUtils.join(kit(), ".output-update"), tgz = PathUtils.join(dir, "output-" + latest.v + ".tar.gz"), src = PathUtils.join(dir, "output-" + latest.v);
    try {
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
      await IOUtils.makeDirectory(src, { createAncestors: true });
      // On Output's own Firefox the release's Firefox comes too. It is
      // checked first and moved in only after the install worked.
      const staged = ownFirefox() && latest.firefox && P.getStringPref(TRIED, "") !== latest.firefox.url
        && newer(latest.firefox.v, iniVersion(ownFirefox())) ? await stageFirefox(dir, latest.firefox) : null;
      const r = await fetch(latest.tarball, { credentials: "omit", cache: "no-store" });
      if (!r.ok) throw new Error("download " + r.status);
      await IOUtils.write(tgz, new Uint8Array(await r.arrayBuffer()));
      log("downloaded " + latest.v);
      if (!(await run(["tar", "-xzf", tgz, "-C", src, "--strip-components=1"], "unpack"))) throw new Error("unpack");
      if (!(await IOUtils.exists(PathUtils.join(src, "install.sh")))) throw new Error("no installer in the release");
      // The same Firefox this install was made with (the system's, or Output's own build).
      const from = fromDir();
      const env = ["OUTPUT_DEFAULT=no"]; if (from) env.push("FIREFOX_DIR=" + from);
      // The Firefox is brought here (staged above), so the installer doesn't
      // fetch it a second time.
      if (staged) env.push("OUTPUT_FIREFOX_FETCH=no");
      if (!(await run([...env, "bash", PathUtils.join(src, "install.sh"), kit()], "install of " + latest.v))) throw new Error("install");
      if (staged) await swapFirefox(staged);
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
      P.clearUserPref(AVAIL); P.clearUserPref(AVAIL_FF);
      log("installed " + latest.v + "; restarting");
      unlock();
      // A new Firefox, brought now or fetched earlier, goes in through the launcher.
      const waiting = staged ? latest.firefox.v : (fromDir() && newer(iniVersion(fromDir()), Services.appinfo.version) ? iniVersion(fromDir()) : "");
      if (waiting) { firefoxWaiting = waiting; restartForFirefox(); }
      else Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit | Ci.nsIAppStartup.eRestart);
      return true;
    } catch (e) {
      log("update to " + latest?.v + " stopped: " + e);
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true }).catch(() => {});
      unlock();
      return false;
    }
  }

  // A newer Firefox for Output's own Firefox, from Output's latest release:
  // always when Output itself is current, and within the same major Firefox
  // when Output is behind (a newer Output stays on offer). It carries
  // security fixes, so it comes without a question: quietly, never on a
  // metered connection, and never with a restart. Help and the ⋯ menu then
  // offer "Restart for Firefox <version>"; unpressed, it goes in at the
  // next ordinary start.
  function metered() {
    // NetworkManager's own answer: 1 is metered, 3 is guessed metered.
    return run(["sh", "-c", "busctl --system get-property org.freedesktop.NetworkManager /org/freedesktop/NetworkManager org.freedesktop.NetworkManager Metered 2>/dev/null | grep -Eq 'u (1|3)$'"], "is the connection metered");
  }
  async function fetchFirefox(why) {
    const ff = latest?.firefox;
    if (!ff || !ownFirefox() || P.getStringPref(TRIED, "") === ff.url) return;
    if (!fromRelease(ff) || !newer(ff.v, iniVersion(ownFirefox()))) return;
    // Under an older Output only a fix of the same Firefox comes this way
    // (162.0.1 to 162.0.2): a new major Firefox may need the newer Output's
    // frame, so it comes with Output's update, which says it brings fixes.
    if (newer(latest.v, mine()) && parseInt(ff.v, 10) !== parseInt(iniVersion(ownFirefox()), 10)) return;
    if (await metered()) { log("Firefox " + ff.v + " waits: the connection is metered (" + why + ")"); return; }
    if (!lock()) return;
    const dir = PathUtils.join(kit(), ".output-firefox-update");
    try {
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
      await IOUtils.makeDirectory(dir, { createAncestors: true });
      await swapFirefox(await stageFirefox(dir, ff));
      // A newer Output stays on offer; only its Firefox part is done.
      P.clearUserPref(AVAIL_FF);
      if (latest?.firefox === ff) latest.firefox = null;
      if (latest && !newer(latest.v, mine())) { latest = null; P.clearUserPref(AVAIL); }
      else if (latest) latest.label = "Update to " + latest.v;
      tell();
      watchFirefox("Firefox " + ff.v + " fetched");
    } catch (e) {
      log("Firefox " + ff.v + " stopped: " + e);
    } finally {
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true }).catch(() => {});
      unlock();
    }
  }

  // ---- Firefox underneath. The launcher brings the system's newer Firefox
  // (or a newer own build) into Output's copy at each start; while Output
  // stays open it keeps running the old one. When a newer one waits, Output
  // says so and offers a restart, which goes through the launcher so the copy
  // is made and the session comes back.
  let firefoxWaiting = null;
  function watchFirefox(why) {
    const src = fromDir();
    if (!src) return;
    const v = (readText(PathUtils.join(src, "application.ini")).match(/^Version=(.+)$/m) || [])[1]?.trim() || "";
    const now = Services.appinfo.version;
    // A restart for this Firefox that came back still on the old one (a copy
    // that couldn't be made, or a Firefox whose own word differs from its
    // label) isn't offered again: offering it would only repeat.
    const tried = P.getStringPref("outputbrowser.updates.restartedFor", "");
    let next = v && v !== now && newer(v, now) ? v : null;
    if (next && tried === next + ">" + now) {
      if (firefoxWaiting !== null || why === "start") log("Firefox " + next + " didn't come in on the last restart; not offering it again until it changes");
      next = null;
    }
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
    P.setStringPref("outputbrowser.updates.restartedFor", firefoxWaiting + ">" + Services.appinfo.version);
    log("restarting through the launcher for Firefox " + firefoxWaiting);
    Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
  }
  setTimeout(() => watchFirefox("start"), 15000);
  setInterval(() => watchFirefox("every 30 minutes"), 30 * 60 * 1000);

  window.obUpdates = {
    get firefox() { return firefoxWaiting; },
    // Output's own Firefox: whether this install runs on it, and its age in
    // days once it may be missing security fixes (0 while it is recent).
    get ownFirefox() { return !!ownFirefox(); },
    get staleDays() { const d = ownAge(); return d > STALE_DAYS ? d : 0; },
    restartForFirefox,
    version: mine,
    get latest() { return latest; },
    check: () => check("asked"),
    apply,
    watch(f) { listeners.add(f); f(latest); return () => listeners.delete(f); },
  };
  // A known update from an earlier check shows straight away; the check
  // itself runs once a day, a little after start.
  const known = P.getStringPref(AVAIL, "");
  // The first start after an update to this version, on Output's own
  // Firefox: an updater from before 0.1.3 brought Output but not Firefox, so
  // a check runs at once, and a newer Firefox comes as fetchFirefox says.
  // Only the first window does it (the pref is cleared at once).
  mendFirefox().catch(() => {});
  if (known && known === mine() && ownFirefox()) {
    P.clearUserPref(AVAIL); P.clearUserPref(AVAIL_FF);
    log("finishing the update to " + known + ": looking for its Firefox");
    setTimeout(() => check("finishing an update"), 8000);
  }
  // (A test can name its own download with outputbrowser.updates.testTarball.)
  let knownFF = null;
  try { knownFF = JSON.parse(P.getStringPref(AVAIL_FF, "null")); } catch (e) {}
  if (knownFF && !(fromRelease(knownFF) && ownFirefox() && newer(knownFF.v, iniVersion(ownFirefox())))) knownFF = null;
  if (known && (newer(known, mine()) || knownFF))
    latest = { v: known, tarball: P.getStringPref("outputbrowser.updates.testTarball", "") || "https://api.github.com/repos/" + REPO + "/tarball/v" + known, page: "", firefox: knownFF,
      label: newer(known, mine()) ? "Update to " + known : "Update Firefox to " + knownFF.v };
  else if (known) { P.clearUserPref(AVAIL); P.clearUserPref(AVAIL_FF); }
  if (latest?.firefox) setTimeout(() => fetchFirefox("known from an earlier check"), 30000);
  const due = () => P.getBoolPref(CHECK, true) && Date.now() / 1000 - P.getIntPref(LAST, 0) > DAY;
  setTimeout(() => { if (due()) check("daily"); }, 20000);
  setInterval(() => { if (due()) check("daily"); }, 6 * 60 * 60 * 1000);
})();

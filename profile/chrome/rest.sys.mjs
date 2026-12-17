// Rest: Output's power saving, shared by every window.
//
// 1. Rest while idle. When no one has used Output for IDLE_MS, and nothing
//    is playing and no window is full screen, the pages on show hold their
//    animations (OBRest actor): time-based ones pause, and scroll-tied ones,
//    which in Firefox 162 repaint every frame even when nothing moves
//    (GitHub's tab bars), are parked. Firefox's own frame cap
//    (gfx.display.max-frame-rate) is also set to REST_FPS; how much that cap
//    saves on a Wayland screen hasn't been measured. The first touch, key,
//    wheel or pointer move lets go of both. A cap the person set themselves
//    is never touched.
// 2. Sleeping tabs. A tab nobody has looked at for the chosen time is put to
//    sleep (its page is unloaded; it reloads when opened, like Firefox's own
//    low-memory unloading). Pinned tabs, the tab on show, tabs playing sound
//    or sharing the camera, microphone or screen are never put to sleep.
const CAP = "gfx.display.max-frame-rate";
const OURS = "outputbrowser.rest.capped";   // set while the cap is Output's own
const IDLE_MS = 20000, REST_FPS = 30, TICK_MS = 5000;
const log = m => console.log("[output-browser] rest: " + m);
let last = Date.now(), timer = null, sleepTick = 0;

const on = () => Services.prefs.getBoolPref("outputbrowser.rest.idle", true);
const sleepAfter = () => Services.prefs.getIntPref("outputbrowser.rest.sleepMinutes", 60);
const windows = () => [...Services.wm.getEnumerator("navigator:browser")].filter(w => !w.closed && w.gBrowser);

function busy() {
  for (const w of windows()) {
    if (w.fullScreen || w.document.fullscreenElement) return "full screen";
    for (const t of w.gBrowser.tabs) {
      if (t.hasAttribute("soundplaying")) return "playing";
      if (t.hasAttribute("sharing")) return "sharing";
    }
  }
  return "";
}

// The page on show in each window, frames included, holds its animations
// while resting (obrest-child.sys.mjs).
let holderWarned = false, selfTest = false;
async function holdPages(hold) {
  const asks = [];
  for (const w of windows()) {
    const top = w.gBrowser.selectedBrowser?.browsingContext;
    if (!top) continue;
    for (const bc of top.getAllBrowsingContextsInSubtree()) {
      const wg = bc.currentWindowGlobal;
      if (!wg) continue;
      // Pages Firefox draws itself (about:, the PDF viewer) have no holder.
      let actor; try { actor = wg.getActor("OBRest"); } catch (e) { continue; }
      // Every frame is asked at once; one that doesn't answer within a
      // second and a half is counted as silent rather than holding the rest.
      asks.push(Promise.race([
        actor.sendQuery(hold ? "OBRest:hold" : "OBRest:free"),
        new Promise(r => lazyTimer(() => r({ silent: true }), 1500)),
      ]));
    }
  }
  let n = 0, silent = 0; const seen = [];
  for (const r of await Promise.allSettled(asks)) {
    if (r.status === "rejected") {
      // A page closing (or Firefox quitting) while asked is not a fault.
      if (r.reason?.name !== "AbortError" && !holderWarned) { holderWarned = true; log("rest holder: " + r.reason); }
      continue;
    }
    if (r.value?.silent) { silent++; continue; }
    n += r.value?.n || 0;
    if (r.value?.seen) seen.push(r.value.seen);
  }
  return { n, silent, seen: seen.join("; ") };
}
function lazyTimer(fn, ms) {
  const t = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
  t.initWithCallback({ notify: fn }, ms, Ci.nsITimer.TYPE_ONE_SHOT);
}
async function holdAndLog(hold, quiet) {
  const r = await holdPages(hold);
  if (quiet && !r.n) return;
  const tail = r.silent ? " (" + r.silent + " frame(s) didn't answer)" : "";
  log((hold ? "held " + r.n + " page animation(s): " + (r.seen || "no page") : "let go " + r.n) + tail);
}

function capped() { return Services.prefs.getBoolPref(OURS, false); }
function setCap(want) {
  if (want === capped()) return;
  if (want) {
    // The person's own cap wins.
    if (Services.prefs.prefHasUserValue(CAP)) return;
    Services.prefs.setIntPref(CAP, REST_FPS);
    holdAndLog(true);
    Services.prefs.setBoolPref(OURS, true);
    log("idle: resting (frame cap " + REST_FPS + ")");
    if (selfTest) {
      selfTest = false;
      lazyTimer(() => {
        const w = windows()[0];
        const wu = w.windowUtils;
        // Firefox renamed this; both spellings are tried.
        try {
          if (typeof wu.sendMouseEvent === "function") wu.sendMouseEvent("mousemove", 40, 40, 0, 0, 0);
          else wu.synthesizeMouseEvent("mousemove", 40, 40, {}, {});
        } catch (e) { log("self-test could not move the pointer: " + e.message); }
      }, 3000);
    }
  } else {
    Services.prefs.clearUserPref(CAP);
    holdAndLog(false);
    // From 0.1's first try, which used a pref for this.
    if (Services.prefs.getBoolPref(OURS + "Anim", false)) {
      Services.prefs.clearUserPref("layers.offmainthreadcomposition.async-animations"); Services.prefs.clearUserPref(OURS + "Anim");
    }
    Services.prefs.clearUserPref(OURS);
  }
}

function sleepTabs() {
  const mins = sleepAfter();
  if (!(mins > 0)) return;
  const before = Date.now() - mins * 60000;
  let n = 0;
  for (const w of windows()) {
    for (const t of w.gBrowser.tabs) {
      if (t.selected || t.pinned || t.hasAttribute("pending") || t.hasAttribute("soundplaying") || t.hasAttribute("sharing")) continue;
      if (!t.linkedPanel || !(t.lastAccessed < before)) continue;
      try { if (w.gBrowser.discardBrowser(t)) n++; } catch (e) {}
    }
  }
  if (n) log(n + " tab(s) unused for " + mins + " min put to sleep");
}

function tick() {
  const why = busy();
  const was = capped();
  setCap(on() && !why && Date.now() - last > IDLE_MS);
  // While resting, animations a page starts later are held too.
  if (was && capped()) holdAndLog(true, true);
  // Sleeping tabs are checked once a minute.
  if (++sleepTick >= 60000 / TICK_MS) { sleepTick = 0; try { sleepTabs(); } catch (e) { log("sleep: " + e); } }
}

export function noteInput(e) {
  last = Date.now();
  if (!capped()) return;
  // Logged once per rest, so a let-go that doesn't follow can be told apart
  // from input that never reached Output.
  log("input (" + (e?.type || "?") + "): letting go");
  setCap(false);
}

export function startRest() {
  if (timer) return;
  // The holder is registered here, once, before the first hold can need it.
  try {
    ChromeUtils.registerWindowActor("OBRest", {
      parent: { esModuleURI: "resource://outputbrowser/obrest-parent.sys.mjs" },
      child: { esModuleURI: "resource://outputbrowser/obrest-child.sys.mjs" },
      allFrames: true, messageManagerGroups: ["browsers"],
      // Only holds and lets go the page's own animations while Output rests;
      // it sends the window nothing but counts.
      safeForUntrustedWebProcess: true,
    });
    log("holder ready");
  } catch (e) { if (!/already/i.test(String(e))) log("holder: " + e); }
  // A cap left over from a crash or a quit while idle goes first.
  if (capped()) setCap(false);
  timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
  timer.initWithCallback({ notify: tick }, TICK_MS, Ci.nsITimer.TYPE_REPEATING_SLACK);
  Services.obs.addObserver(() => { try { setCap(false); } catch (e) {} }, "quit-application-granted");
  // Firefox's own idle watch hears every key, click, wheel and pointer move
  // the window gets, over pages too, straight from the desktop. Its "active"
  // after a second's quiet is what ends a rest; the windows' own listeners
  // (output.uc.js) only back it up.
  try {
    const idle = Cc["@mozilla.org/widget/useridleservice;1"].getService(Ci.nsIUserIdleService);
    idle.addIdleObserver({ observe: (s, topic) => { if (topic === "active") noteInput({ type: "active" }); } }, 1);
  } catch (e) { log("idle watch: " + e); }
  // Start-up check only (tests/startup.sh): once resting, a pointer move is
  // sent through the window the way a real one arrives, to prove it ends the rest.
  if (Services.env.get("OB_REST_SELFTEST")) selfTest = true;
  log("ready: cap at " + REST_FPS + "/s after " + IDLE_MS / 1000 + " s idle" + (on() ? "" : " (off)") + ", tabs sleep after " + (sleepAfter() > 0 ? sleepAfter() + " min" : "never"));
}

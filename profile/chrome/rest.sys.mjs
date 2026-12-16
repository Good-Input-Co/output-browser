// Rest: Output's power saving, shared by every window.
//
// 1. Idle frame cap. A page that animates without end (GitHub, many news
//    sites) keeps the screen redrawing at the display's full rate, 120 times a
//    second on a 120 Hz screen, even when nobody touches it; plain Firefox
//    does the same. When no one has used Output for IDLE_MS, and nothing is
//    playing and no window is full screen, Output caps drawing at REST_FPS
//    through Firefox's own frame cap (gfx.display.max-frame-rate, read on
//    every frame). The first touch, key, wheel or pointer move lifts it.
//    A cap the person set themselves is never touched.
//    The cap sits after Firefox's frame ask on Wayland, so a page that keeps
//    its clock ticking still flips the screen at full rate; while resting the
//    pages on show hold their animations (OBRest actor) until the first input.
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
let holderWarned = false;
async function holdPages(hold) {
  let n = 0; const seen = [];
  for (const w of windows()) {
    const top = w.gBrowser.selectedBrowser?.browsingContext;
    if (!top) continue;
    for (const bc of top.getAllBrowsingContextsInSubtree()) {
      const wg = bc.currentWindowGlobal;
      if (!wg) continue;
      // Pages Firefox draws itself (about:, the PDF viewer) have no holder.
      let actor; try { actor = wg.getActor("OBRest"); } catch (e) { continue; }
      try {
        const r = await actor.sendQuery(hold ? "OBRest:hold" : "OBRest:free");
        n += r?.n || 0;
        if (r?.seen) seen.push(r.seen);
      } catch (e) { if (!holderWarned) { holderWarned = true; log("rest holder: " + e); } }
    }
  }
  return { n, seen: seen.join("; ") };
}
async function holdAndLog(hold, quiet) {
  const r = await holdPages(hold);
  if (quiet && !r.n) return;
  log(hold ? "held " + r.n + " page animation(s): " + (r.seen || "no page") : "let go " + r.n);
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
    log("idle: drawing capped at " + REST_FPS + " a second");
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

export function noteInput() {
  last = Date.now();
  if (capped()) setCap(false);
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
  log("ready: cap at " + REST_FPS + "/s after " + IDLE_MS / 1000 + " s idle" + (on() ? "" : " (off)") + ", tabs sleep after " + (sleepAfter() > 0 ? sleepAfter() + " min" : "never"));
}

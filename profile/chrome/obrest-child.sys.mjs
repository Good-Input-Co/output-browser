// Output Browser: while Output rests (rest.sys.mjs), the page's animations
// are held so the window stops asking the screen for frames.
// Time-based ones that are running are paused. Scroll-tied ones are parked:
// in Firefox 162 even a paused one keeps the page's clock ticking (GitHub's
// tab bars carry two), so they are taken off and, if they show something, a
// frozen copy stands in. The first input puts everything back.
export class OBRestChild extends JSWindowActorChild {
  receiveMessage(msg) {
    const doc = this.document;
    if (!doc) return { n: 0, seen: "" };
    if (msg.name === "OBRest:hold") return this.hold(doc);
    if (msg.name === "OBRest:free") return this.free();
    return { n: 0, seen: "" };
  }

  hold(doc) {
    const win = doc.defaultView;
    this.paused ||= new Set();
    this.parked ||= new Map();   // scroll-tied animation -> its stand-in (or null)
    let t = 0, s = 0, k = 0, all = [];
    try { all = doc.getAnimations(); } catch (e) { return { n: 0, seen: "getAnimations: " + e }; }
    for (const a of all) {
      try {
        if (this.paused.has(a) || this.parked.has(a)) continue;
        const scroll = a.timeline && a.timeline !== doc.timeline;
        if (!scroll) {
          if (a.playState !== "running") continue;
          a.pause(); this.paused.add(a); t++;
          continue;
        }
        if (a.playState === "idle") continue;
        let stand = null;
        const p = a.effect?.getComputedTiming?.().progress;
        if (typeof p === "number" && a.effect?.target) {
          const frames = a.effect.getKeyframes().map(f => { const c = Object.assign({}, f); delete c.computedOffset; return c; });
          const timing = { duration: 1000, fill: "both", easing: "linear" };
          const Eff = win.KeyframeEffect, Anim = win.Animation;
          let eff;
          try { eff = new Eff(a.effect.target, frames, timing); }
          catch (e) { eff = new Eff(a.effect.target, Cu.cloneInto(frames, win), Cu.cloneInto(timing, win)); }
          if (a.effect.pseudoElement) eff.pseudoElement = a.effect.pseudoElement;
          eff.composite = a.effect.composite;
          stand = new Anim(eff, doc.timeline);
          stand.currentTime = p * 1000;
          stand.pause();
          k++;
        }
        a.cancel();
        this.parked.set(a, stand); s++;
      } catch (e) { if (!this.warned) { this.warned = true; console.log("[output-browser] rest holder: " + e); } }
    }
    const n = t + s;
    return { n, seen: all.length + " found, " + t + " paused, " + s + " parked, " + k + " stand-ins" };
  }

  free() {
    let n = 0;
    for (const a of this.paused || []) { try { if (a.playState === "paused") { a.play(); n++; } } catch (e) {} }
    for (const [a, stand] of this.parked || []) {
      try { stand?.cancel(); } catch (e) {}
      try { if (a.effect?.target?.isConnected !== false) { a.play(); n++; } } catch (e) {}
    }
    this.paused = null; this.parked = null;
    return { n, seen: "" };
  }
}

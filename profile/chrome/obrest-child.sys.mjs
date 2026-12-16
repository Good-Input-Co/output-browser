// Output Browser: while Output rests (rest.sys.mjs), the page's running
// animations are held still. Some sites run an animation forever that shows
// nothing (GitHub's tab bars check their own overflow this way), and it keeps
// the screen redrawing at its full rate whatever frame cap is set. What is held
// is let go again on the first input.
export class OBRestChild extends JSWindowActorChild {
  receiveMessage(msg) {
    const doc = this.document;
    if (!doc) return 0;
    if (msg.name === "OBRest:hold") {
      // Every animation still running after the idle wait is held: at that
      // point it is either endless or tied to something other than time
      // (GitHub's overflow check follows the bar's scroll), and both keep
      // the screen redrawing. What was seen is reported for the log.
      const held = [], seen = [];
      let all = [];
      try { all = doc.getAnimations(); } catch (e) { return { n: 0, seen: "getAnimations: " + e }; }
      for (const a of all) {
        try {
          const it = a.effect?.getComputedTiming?.().iterations;
          const tl = a.timeline && a.timeline !== doc.timeline ? "scroll" : "time";
          if (seen.length < 6) seen.push((a.animationName || a.id || "?") + " " + a.playState + " x" + it + " " + tl);
          if (a.playState !== "running") continue;
          a.pause(); held.push(a);
        } catch (e) { seen.push("err " + e); }
      }
      this.held = held;
      return { n: held.length, seen: all.length + " found" + (seen.length ? ": " + seen.join(", ") : "") };
    }
    if (msg.name === "OBRest:free") {
      let n = 0;
      for (const a of this.held || []) { try { if (a.playState === "paused") { a.play(); n++; } } catch (e) {} }
      this.held = null;
      return { n, seen: "" };
    }
    return 0;
  }
}

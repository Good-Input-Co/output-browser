// Output Browser: while Output rests (rest.sys.mjs), the page's endless
// animations are held still. Some sites run an animation forever that shows
// nothing (GitHub's tab bars check their own overflow this way), and it keeps
// the screen redrawing at its full rate whatever frame cap is set. Only
// animations that repeat forever and are running are held, and exactly those
// are let go again on the first input.
export class OBRestChild extends JSWindowActorChild {
  receiveMessage(msg) {
    const doc = this.document;
    if (!doc) return 0;
    if (msg.name === "OBRest:hold") {
      const held = [];
      for (const a of doc.getAnimations({ subtree: true })) {
        try {
          if (a.playState !== "running") continue;
          if (a.effect?.getComputedTiming?.().iterations !== Infinity) continue;
          a.pause(); held.push(a);
        } catch (e) {}
      }
      this.held = held;
      return held.length;
    }
    if (msg.name === "OBRest:free") {
      let n = 0;
      for (const a of this.held || []) { try { if (a.playState === "paused") { a.play(); n++; } } catch (e) {} }
      this.held = null;
      return n;
    }
    return 0;
  }
}

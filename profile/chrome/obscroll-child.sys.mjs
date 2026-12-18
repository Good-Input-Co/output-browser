// Output Browser: watches a page's own scrolling (the whole page, not boxes
// inside it) and tells the window when you start reading down or come back
// up, so the tab row can slide away and return. It also tells the window
// how far the page can scroll at all, so a page that can't scroll is laid
// out with the row showing. Only changes are sent.
export class OBScrollChild extends JSWindowActorChild {
  handleEvent(e) {
    // A tap on the page folds any fanned tab group (groups.js).
    if (e.type === "pointerdown") {
      try { this.sendAsyncMessage("OBScroll:tap", {}); } catch (err) {}
      return;
    }
    const win = this.contentWindow;
    if (!win) return;
    // Trying to read past the end (a wheel turn or a swipe at the bottom)
    // tucks the row away, so the last lines always come into view.
    if (e.type === "wheel") { if (e.deltaY > 0 && this.atEnd()) this.push("down"); return; }
    if (e.type === "touchstart") { this.ty = e.touches?.[0]?.clientY; return; }
    if (e.type === "touchmove") {
      const t = e.touches?.[0]?.clientY;
      if (this.ty != null && t != null && this.ty - t > 12 && this.atEnd()) { this.ty = null; this.push("down"); }
      return;
    }
    if (e.type === "pageshow" || e.type === "resize") {
      this.room();
      if (e.type === "pageshow") for (const t of [500, 1500, 4000]) win.setTimeout(() => this.room(), t);
      return;
    }
    if (e.target !== win.document) return;
    this.room();
    const y = win.scrollY, max = win.scrollMaxY;
    // At the very end of the page the row tucks away, so the page's last
    // lines are never left under the window's edge (always, even right
    // after the row moved).
    if (y > 0 && y >= max - 2) { this.last = y; this.push("down"); return; }
    if (Date.now() < (this.calm || 0)) { this.last = y; return; }
    const last = this.last ?? 0;
    let dir = this.dir || "up";
    if (y <= 40) dir = "up";
    else if (y > last + 12) dir = "down";
    else if (y < last - 12) dir = "up";
    else return;
    this.last = y;
    if (dir === this.dir) return;
    this.dir = dir;
    this.calm = Date.now() + 300;
    try { this.sendAsyncMessage("OBScroll:dir", { dir }); } catch (err) {}
  }
  atEnd() {
    try { const w = this.contentWindow; return w.scrollMaxY > 0 && w.scrollY >= w.scrollMaxY - 2; } catch (err) { return false; }
  }
  // Sent every time: the window may have brought the row back meanwhile
  // (another tab, a new page), and only it knows.
  push(dir) {
    this.dir = dir;
    this.calm = Date.now() + 300;
    try { this.sendAsyncMessage("OBScroll:dir", { dir }); } catch (err) {}
  }
  // How far the page scrolls, sent when it changes.
  room() {
    let max = 0;
    try { max = Math.round(this.contentWindow.scrollMaxY); } catch (err) { return; }
    if (max === this.max) return;
    this.max = max;
    try { this.sendAsyncMessage("OBScroll:room", { max }); } catch (err) {}
  }
}

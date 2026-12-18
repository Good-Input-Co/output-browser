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
    if (e.type === "pageshow" || e.type === "resize") {
      this.room();
      if (e.type === "pageshow") for (const t of [500, 1500, 4000]) win.setTimeout(() => this.room(), t);
      return;
    }
    if (e.target !== win.document) return;
    this.room();
    const y = win.scrollY, max = win.scrollMaxY;
    if (Date.now() < (this.calm || 0)) { this.last = y; return; }
    const last = this.last ?? 0;
    let dir = this.dir || "up";
    // At the very end of the page the row tucks away, so the page's last
    // lines are never left under the window's edge.
    if (y > 0 && y >= max - 2) dir = "down";
    else if (y <= 40) dir = "up";
    else if (y > last + 12) dir = "down";
    else if (y < last - 12) dir = "up";
    else return;
    this.last = y;
    if (dir === this.dir) return;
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

// Output Browser: watches a page's own scrolling (the whole page, not boxes
// inside it) and tells the window when you start reading down or come back
// up, so the tab row can slide away and return. Only changes are sent.
export class OBScrollChild extends JSWindowActorChild {
  handleEvent(e) {
    // A tap on the page folds any fanned tab group (groups.js).
    if (e.type === "pointerdown") {
      try { this.sendAsyncMessage("OBScroll:tap", {}); } catch (err) {}
      return;
    }
    const win = this.contentWindow;
    if (!win || e.target !== win.document) return;
    const y = win.scrollY;
    // The row sliding in or out changes the page's height, which scrolls the
    // page a little by itself. For a moment after each change, only follow
    // the page, so the row doesn't bounce back the other way.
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
}

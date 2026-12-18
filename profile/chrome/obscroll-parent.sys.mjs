// Output Browser: hands a page's scroll direction to its window's tab row.
export class OBScrollParent extends JSWindowActorParent {
  receiveMessage(msg) {
    const browser = this.browsingContext?.top?.embedderElement;
    if (msg.name === "OBScroll:tap") {
      try { (browser?.ownerGlobal ?? browser?.documentGlobal ?? browser?.ownerDocument?.defaultView)?.obGroups?.outside("tap on the page"); } catch (e) {}
      return;
    }
    if (msg.name === "OBScroll:room") {
      try { (browser?.ownerGlobal ?? browser?.documentGlobal ?? browser?.ownerDocument?.defaultView)?.obTabRow?.room(browser, msg.data?.max); } catch (e) {}
      return;
    }
    if (msg.name !== "OBScroll:dir") return;
    try { (browser?.ownerGlobal ?? browser?.documentGlobal ?? browser?.ownerDocument?.defaultView)?.obTabRow?.scrolled(browser, msg.data?.dir); } catch (e) {}
  }
}

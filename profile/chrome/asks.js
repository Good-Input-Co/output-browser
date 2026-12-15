// Site asks: when a site asks for your
// location, camera, microphone, screen or a VR headset, the answers are
// Block, Always allow and Allow this visit, with "Allow this visit" the main
// choice. Firefox's own ask stays underneath (its rules and security are
// untouched); only its "Remember this decision" box goes, replaced by the
// second button, and its "Learn more" link. Unticked, Firefox's Allow already
// means this visit only; Always allow ticks the box, then allows.
(function () {
  "use strict";
  if (window.obAsks) return;
  const log = m => console.log("[output-browser] asks: " + m);
  const KINDS = new Set(["geolocation", "webRTC-shareDevices", "xr-session"]);
  const XUL = "http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul";
  function shape(n) {
    const kind = (n.id || "").replace(/-notification$/, "");
    if (!KINDS.has(kind)) return;
    const box = n.checkbox || n.querySelector(".popup-notification-checkbox");
    const allow = n.button || n.querySelector(".popup-notification-primary-button");
    if (!box || !allow || box.hidden) return;
    n.setAttribute("ob-ask", "");
    if (box.checked) box.click();              // this visit, unless Always
    allow.label = "Allow this visit";
    let always = n.querySelector(".ob-always");
    if (!always) {
      always = document.createElementNS(XUL, "button");
      always.className = "ob-always popup-notification-button";
      always.setAttribute("label", "Always allow");
      always.addEventListener("command", () => {
        if (!box.checked) box.click();
        log(kind + ": always allowed");
        allow.doCommand();
      });
      allow.before(always);
    }
    log(kind + ": asked, this visit by default");
  }
  const panel = typeof PopupNotifications !== "undefined" ? PopupNotifications.panel : document.getElementById("notification-popup");
  if (!panel) { log("no notification panel"); return; }
  panel.addEventListener("popupshowing", () => { for (const n of panel.children) try { shape(n); } catch (e) { log("" + e); } });
  window.obAsks = { shape };
  log("ready");
})();

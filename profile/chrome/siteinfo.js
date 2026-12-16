// Site info: the sheet gets a Permissions row between the protection switch
// and Clear cookies, as in the approved design. It says what this site may
// use ("None asked for yet" until it asks) and opens Output's Site
// permissions page with this site picked.
(function () {
  "use strict";
  if (window.obSiteInfo) return;
  const log = m => console.log("[output-browser] site info: " + m);
  const XUL = "http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul";
  const NAMES = { geo: "Location", camera: "Camera", microphone: "Microphone", screen: "Screen sharing",
    "desktop-notification": "Notifications", "autoplay-media": "Autoplay", popup: "Pop-ups", xr: "Virtual reality",
    "persistent-storage": "Storage", install: "Add-ons", midi: "MIDI", cookie: "Cookies" };
  function said() {
    let ps = [];
    try { ps = SitePermissions.getAllForBrowser(gBrowser.selectedBrowser); } catch (e) { log("" + e); }
    const out = ps.filter(p => NAMES[p.id]).map(p =>
      NAMES[p.id] + (p.state === SitePermissions.ALLOW || p.state === SitePermissions.ALLOW_COOKIES_FOR_SESSION ? " allowed" : p.state === SitePermissions.BLOCK ? " blocked" : " set"));
    return out.length ? out.join(" · ") : "None asked for yet";
  }
  function fill(panel) {
    const foot = panel.querySelector("#trustpanel-clear-cookies-footer");
    const clear = panel.querySelector("#trustpanel-clear-cookies-button");
    if (!foot || !clear) return;
    let b = panel.querySelector("#ob-perms");
    if (!b) {
      b = document.createElementNS(XUL, "toolbarbutton");
      b.id = "ob-perms";
      b.className = "subviewbutton subviewbutton-nav";
      const t = document.createElementNS(XUL, "vbox");
      t.className = "ob-perms-text";
      const h = document.createElementNS(XUL, "label"), s = document.createElementNS(XUL, "label");
      h.className = "ob-perms-title"; h.setAttribute("value", "Permissions");
      s.className = "ob-perms-said";
      t.append(h, s);
      b.append(t);
      b.addEventListener("command", () => {
        let origin = "";
        try { origin = gBrowser.contentPrincipal.origin; } catch (e) {}
        panel.hidePopup?.();
        window.obOpenPage?.("settings", "perm/permissions" + (/^https?:/.test(origin) ? "/" + encodeURIComponent(origin) : ""));
        log("permissions for " + (origin || "this page"));
      });
      clear.before(b);
    }
    const web = /^https?$/.test(gBrowser.currentURI?.scheme || "");
    b.hidden = !web;
    b.querySelector(".ob-perms-said").setAttribute("value", said());
  }
  document.addEventListener("popupshowing", e => {
    if (e.target?.id === "trustpanel-popup") try { fill(e.target); } catch (err) { log("" + err); }
  }, true);
  window.obSiteInfo = { fill };
  log("ready");
})();

// Each Space keeps its own logins. Every Space after the first has a Firefox
// container of its own, made the first time it's needed and named after the
// Space; the first Space uses Firefox's ordinary logins, so nothing a person
// was signed in to before goes away. A new tab opened from nowhere (the +
// button, Ctrl+T, a favorite, a shelf, the address bar, another app) opens in
// the Space on show; a link opened from a page stays with that page's Space,
// as Firefox always does. Tabs already open keep their own. Private windows
// are left alone. Turned off in Settings, every new tab uses the ordinary
// logins again; the Spaces' own logins are kept for when it's back on.
(function () {
  "use strict";
  if (window.obLogins) return;
  const log = m => console.log("[output-browser] logins: " + m);
  const ON = "outputbrowser.spaces.ownLogins", MAP = "outputbrowser.spaces.containers";
  // Both are already in every browser window; the module paths are the
  // fallback (Firefox has moved them before).
  const mod = (name, paths) => { for (const p of paths) { try { return ChromeUtils.importESModule(p)[name]; } catch (e) {} } return null; };
  const CIS = window.ContextualIdentityService || mod("ContextualIdentityService", ["moz-src:///toolkit/components/contextualidentity/ContextualIdentityService.sys.mjs", "resource://gre/modules/ContextualIdentityService.sys.mjs", "resource://gre/modules/contextualidentity/ContextualIdentityService.sys.mjs"]);
  const PBU = window.PrivateBrowsingUtils || mod("PrivateBrowsingUtils", ["resource://gre/modules/PrivateBrowsingUtils.sys.mjs"]);
  if (!CIS || !PBU) { log("Firefox's containers aren't reachable; Spaces share logins"); return; }
  // Firefox's container colours nearest the Spaces' own.
  const COLOUR = { "#6fa8c9": "blue", "#7fc8a9": "green", "#9b86c9": "purple", "#d9a35b": "orange", "#c98a9b": "pink", "#8fb86f": "green", "#c9b86f": "yellow", "#6fc9c2": "turquoise" };
  const json = (k, d) => { try { return JSON.parse(Services.prefs.getStringPref(k, "")); } catch (e) { return d; } };

  function containerFor(sid) {
    const list = json("outputbrowser.spaces.list", []);
    if (!Array.isArray(list) || !list.length) return 0;
    const i = list.findIndex(x => x && x.id === sid);
    if (i <= 0) return 0;
    const sp = list[i], map = json(MAP, {}) || {};
    let id = map[sid];
    const there = id && CIS.getPublicIdentityFromId(id);
    if (!there) {
      const made = CIS.create(sp.t || "Space", "fingerprint", COLOUR[String(sp.c).toLowerCase()] || "toolbar");
      id = made.userContextId; map[sid] = id;
      Services.prefs.setStringPref(MAP, JSON.stringify(map));
      log("Space '" + (sp.t || sid) + "' has its own logins now (container " + id + ")");
    } else if (there.name !== sp.t && sp.t) {
      CIS.update(id, sp.t, there.icon, there.color);
    }
    return id;
  }
  function current() {
    if (!Services.prefs.getBoolPref(ON, true)) return 0;
    if (PBU.isWindowPrivate(window)) return 0;
    const list = json("outputbrowser.spaces.list", []);
    const sid = Services.prefs.getStringPref("outputbrowser.spaces.current", "") || (Array.isArray(list) && list[0]?.id) || "";
    try { return containerFor(sid); } catch (e) { log("" + e); return 0; }
  }

  // Containers need Firefox's container support on.
  if (Services.prefs.getBoolPref(ON, true) && !Services.prefs.getBoolPref("privacy.userContext.enabled", false))
    Services.prefs.setBoolPref("privacy.userContext.enabled", true);

  const add = gBrowser.addTab;
  gBrowser.addTab = function (uri, params = {}) {
    try {
      if (params && params.userContextId == null && !params.openerBrowser && !params.relatedToCurrent && !params.isForFirstWindowRestore) {
        const id = current();
        if (id) params = Object.assign({}, params, { userContextId: id });
      }
    } catch (e) { log("" + e); }
    return add.call(this, uri, params);
  };
  window.obLogins = { current, containerFor };
  log("ready: " + (Services.prefs.getBoolPref(ON, true) ? "each Space after the first keeps its own logins" : "off"));
})();

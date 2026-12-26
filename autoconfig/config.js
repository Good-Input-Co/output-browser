// Output Browser on Firefox. (Firefox skips this file's first line.)
// Loads output.uc.js from the profile's chrome folder into every browser
// window, as soon as the window's document exists.
// Defaults a person can change in Settings: no usage data sent to Mozilla.
defaultPref("datareporting.healthreport.uploadEnabled", false);
defaultPref("toolkit.telemetry.enabled", false);
defaultPref("toolkit.telemetry.unified", false);
defaultPref("toolkit.telemetry.archive.enabled", false);
// Mozilla's remote rollouts (Nimbus) switch features on in a profile from a
// distance, apart from studies; Output keeps what a person sees in its own
// hands. A person can still turn them back on in about:config.
defaultPref("nimbus.rollouts.enabled", false);
// Pinned tabs wait asleep until tapped, after a restart and when a Space
// brings its pinned area back.
defaultPref("browser.sessionstore.restore_pinned_tabs_on_demand", true);
// Protected video (DRM) plays from the start, as streaming sites expect. A
// build without Mozilla's own branding has it off. Firefox's settings page can
// turn it off again.
defaultPref("media.eme.enabled", true);
// Tell websites not to sell or share your data (Global Privacy Control).
defaultPref("privacy.globalprivacycontrol.enabled", true);
// Output's starting values for what Output's Settings can change. They are
// defaults, so a person's own choice is kept from one start to the next
// (user.js would set them again at every start). Firefox's own AI features,
// hover cards under tabs, the address bar's top sites and recent searches,
// the system's colours and hiding scrollbars start off; closing many tabs
// doesn't ask; protected video's plug-in is on.
defaultPref("media.gmp-widevinecdm.enabled", true);
defaultPref("browser.ml.enable", false);
defaultPref("browser.ml.linkPreview.enabled", false);
defaultPref("browser.tabs.warnOnClose", false);
defaultPref("browser.warnOnQuitShortcut", false);
defaultPref("browser.tabs.hoverPreview.enabled", false);
defaultPref("browser.tabs.hoverPreview.showThumbnails", false);
defaultPref("browser.urlbar.suggest.topsites", false);
defaultPref("browser.urlbar.suggest.trending", false);
defaultPref("browser.urlbar.suggest.recentsearches", false);
defaultPref("browser.display.use_system_colors", false);
defaultPref("ui.useOverlayScrollbars", 0);
defaultPref("widget.gtk.overlay-scrollbars.enabled", false);
// Firefox's AI chatbot and Smart window stay off: they live in Firefox's
// sidebar, which Output doesn't use.
lockPref("browser.ai.control.sidebarChatbot", "blocked");
lockPref("browser.ai.control.smartWindow", "blocked");
lockPref("browser.ml.chat.enabled", false);
// The colours Firefox hands its menus, fields and pop-ups, ready before the
// first window opens. output.uc.js keeps them matched to Settings > Appearance
// (Dark, Light or System) and the highlight colour from then on.
try {
  let look = "dark";
  try { look = getPref("outputbrowser.look.theme") || "dark"; } catch (e) {}
  const light = look === "light";
  const ink = light ? "#141414" : "#F8F8FF", base = light ? "#ECECEF" : "#242424";
  const pairs = [["ui.window", base], ["ui.windowtext", ink], ["ui.-moz-dialog", base], ["ui.-moz-dialogtext", ink],
    ["ui.field", base], ["ui.fieldtext", ink], ["ui.menu", base], ["ui.menutext", ink],
    ["ui.-moz-menuhover", light ? "#DCDCE0" : "#333333"], ["ui.-moz-menuhovertext", ink],
    ["ui.-moz-combobox", base], ["ui.-moz-comboboxtext", ink], ["ui.buttonface", light ? "#E2E2E6" : "#2E2E2E"],
    ["ui.buttontext", ink], ["ui.threedface", base], ["ui.-moz-headerbar", light ? "#F8F8FF" : "#141414"],
    ["ui.-moz-headerbartext", ink], ["ui.-moz-headerbarinactive", light ? "#F8F8FF" : "#141414"],
    ["ui.-moz-headerbarinactivetext", light ? "#5E5E66" : "#9A9AA2"],
    ["ui.highlight", light ? "#C8C8CE" : "#4A4A4F"], ["ui.highlighttext", ink],
    ["ui.selecteditem", light ? "#C8C8CE" : "#4A4A4F"], ["ui.selecteditemtext", ink]];
  for (const [k, v] of pairs) defaultPref(k, v);
} catch (e) {}
try {
  const { classes: Cc, interfaces: Ci, utils: Cu } = Components;
  const svc = (c, i) => Cc[c].getService(i);
  const obs = svc("@mozilla.org/observer-service;1", Ci.nsIObserverService);
  obs.addObserver({
    observe(win) {
      win.addEventListener("DOMContentLoaded", () => {
        if (win.location.href !== "chrome://browser/content/browser.xhtml") return;
        try {
          // Firefox only loads code into its windows from its own kinds of
          // address, so the profile's chrome folder is given one:
          // resource://outputbrowser/.
          const dir = svc("@mozilla.org/file/directory_service;1", Ci.nsIProperties)
                        .get("UChrm", Ci.nsIFile);
          const io = svc("@mozilla.org/network/io-service;1", Ci.nsIIOService);
          const res = io.getProtocolHandler("resource").QueryInterface(Ci.nsIResProtocolHandler);
          if (!res.hasSubstitution("outputbrowser"))
            res.setSubstitution("outputbrowser", io.newFileURI(dir));
          const loader = svc("@mozilla.org/moz/jssubscript-loader;1", Ci.mozIJSSubScriptLoader);
          loader.loadSubScript("resource://outputbrowser/output.uc.js", win);
        } catch (e) { Cu.reportError(e); }
      }, { once: true });
    }
  }, "chrome-document-global-created");
} catch (e) { Components.utils.reportError(e); }
// While Output closes, its profile holds a file with the closing program's
// number: the launcher waits for that one to finish, where Firefox would give
// up after five seconds and lose the link that was opened. The next start
// takes the file away.
try {
  const { classes: Cc, interfaces: Ci, utils: Cu } = Components;
  const mark = () => {
    const f = Cc["@mozilla.org/file/directory_service;1"].getService(Ci.nsIProperties).get("ProfD", Ci.nsIFile);
    f.append("ob-closing");
    return f;
  };
  const watch = {
    observe(subject, topic) {
      try {
        const f = mark();
        if (topic === "profile-after-change") { if (f.exists()) f.remove(false); return; }
        const pid = String(Cc["@mozilla.org/xre/app-info;1"].getService(Ci.nsIXULRuntime).processID);
        const out = Cc["@mozilla.org/network/file-output-stream;1"].createInstance(Ci.nsIFileOutputStream);
        out.init(f, -1, 0o600, 0);
        out.write(pid, pid.length);
        out.close();
      } catch (e) { Cu.reportError(e); }
    },
  };
  const all = Cc["@mozilla.org/observer-service;1"].getService(Ci.nsIObserverService);
  for (const t of ["profile-after-change", "quit-application"]) all.addObserver(watch, t);
} catch (e) { Components.utils.reportError(e); }

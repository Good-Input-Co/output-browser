// Output Browser: the tab button's own check, run only by tests/startup.sh
// (OB_TABS_SELFTEST). It uses the button, the count and the row in a throwaway
// window and logs "tabs self-test: passed", or a line for each thing a new
// Firefox has moved.
(async function () {
  "use strict";
  const log = m => console.log("[output-browser] tabs self-test: " + m);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const id = n => document.getElementById(n);
  let bad = 0;
  const is = (ok, what) => { if (!ok) { bad++; log("failed: " + what); } };
  try {
    await wait(4000);
    const b = id("ob-tabs"), toolbox = id("navigator-toolbox");
    const face = () => +(getComputedStyle(b.querySelector(".ob-face")).transform.split(",")[4] ?? 0);
    const state = () => {
      const strip = id("TabsToolbar").getBoundingClientRect(), tab = gBrowser.selectedTab.getBoundingClientRect();
      const bar = id("nav-bar").getBoundingClientRect(), page = id("tabbrowser-tabbox");
      return { out: strip.height >= 30 && tab.width > 20 && strip.bottom > bar.bottom + 20, away: strip.height === 0,
        face: face(), number: getComputedStyle(id("ob-count")).opacity === "1" ? id("ob-count").textContent : "",
        pageTop: parseFloat(getComputedStyle(page).top) || 0, still: page.hasAttribute("ob-page-still") };
    };
    const r = b.getBoundingClientRect(), bar = id("nav-bar").getBoundingClientRect();
    is(r.width >= 40 && r.left < 60 && r.top <= bar.top + 1 && Math.abs(r.height - bar.height) < 1, "the button isn't in the corner: " + JSON.stringify(r));
    const mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    is(mid && b.contains(mid), "something lies over the button: " + (mid?.id || mid?.localName));
    if (toolbox.hasAttribute("ob-folded")) b.click();
    await wait(600);
    let s = state();
    is(s.away && s.face < -50 && s.number === String(gBrowser.tabs.length), "tabs away: " + JSON.stringify(s));
    const extra = [1, 2].map(() => gBrowser.addTab("about:blank", { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }));
    await wait(800);
    is(state().number === String(gBrowser.tabs.length), "the count after opening two tabs: " + JSON.stringify(state()));
    b.click();
    await wait(600);
    s = state();
    is(s.out && s.face === 0 && s.number === "" && (s.still || s.pageTop > 20), "tabs out: " + JSON.stringify(s));
    for (const t of extra) gBrowser.removeTab(t, { animate: false });
    b.click();
    await wait(800);
    is(state().number === String(gBrowser.tabs.length), "the count after closing them: " + JSON.stringify(state()));
    const key = () => window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", key: " ", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    key(); await wait(600);
    is(state().out, "Ctrl+Shift+Space brings the tabs out: " + JSON.stringify(state()));
    key(); await wait(600);
    is(state().away, "Ctrl+Shift+Space puts the tabs away: " + JSON.stringify(state()));
    // Without the button the tabs come out, and nothing puts them away.
    b.remove();
    key(); await wait(600);
    key(); await wait(600);
    const strip = id("TabsToolbar").getBoundingClientRect();
    is(strip.height >= 30, "with no button the tabs were put away");
    log(bad ? bad + " failed" : "passed");
  } catch (e) { log("failed: " + e); }
})();

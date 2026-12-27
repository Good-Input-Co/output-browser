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
    await holdMenus();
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
    // A finger held on a tab: its menu is that tab's, not the open one's. A
    // folded group, held or right-clicked, opens the group's own menu, which
    // carries Smaller tabs.
    async function holdMenus() {
      const hold = async el => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const o = { bubbles: true, cancelable: true, composed: true, pointerId: 77, pointerType: "touch", isPrimary: true,
          clientX: x, clientY: y, screenX: window.mozInnerScreenX + x, screenY: window.mozInnerScreenY + y };
        el.dispatchEvent(new PointerEvent("pointerdown", Object.assign({ buttons: 1 }, o)));
        await wait(550);
        el.dispatchEvent(new PointerEvent("pointerup", o));
      };
      const shows = popup => Promise.race([new Promise(r => popup.addEventListener("popupshown", r, { once: true })), wait(2000)]);
      const hide = async popup => { try { popup.hidePopup(); } catch (e) {} await wait(900); };
      const tm = id("tabContextMenu");
      const P = { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() };
      const [ta, tb] = [1, 2].map(() => gBrowser.addTab("about:blank", P));
      await wait(600);
      gBrowser.selectedTab = tb;
      await wait(900);
      let shown = shows(tm);
      await hold(ta);
      await shown;
      is(tm.state === "open", "a held tab's menu didn't open (" + tm.state + ")");
      const which = t => t === ta ? "the held tab" : t === tb ? "the open tab" : "another tab";
      is(TabContextMenu.contextTab === ta, "a held tab's menu works on " + which(TabContextMenu.contextTab));
      is(tm.triggerNode?.closest?.("tab") === ta, "a held tab's menu was opened from " + which(tm.triggerNode?.closest?.("tab")));
      await hide(tm);
      // Folded, with the open tab outside it.
      gBrowser.selectedTab = gBrowser.tabs[0];
      const g = gBrowser.addTabGroup([ta, tb], { color: "blue", label: "" });
      await wait(300);
      g.collapsed = true;
      await wait(900);
      const piece = g.querySelector(".tabbrowser-tab[ob-top]") || g.tabs.find(t => t.getBoundingClientRect().width > 0);
      const editor = gBrowser.tabGroupMenu?.panel;
      is(!!piece && !!editor, "no folded group to try (" + !!piece + ", " + !!editor + ")");
      if (piece && editor) {
        const row = () => editor.querySelector("#ob-group-small");
        const r = piece.getBoundingClientRect();
        shown = shows(editor);
        piece.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, composed: true, button: 2,
          clientX: r.left + 20, clientY: r.top + r.height / 2 }));
        await shown;
        is(editor.state === "open", "a right-click on a folded group didn't open its menu (" + editor.state + ")");
        is(row() && !row().hidden && row().getAttribute("label") === "Smaller tabs", "a folded group's menu has no Smaller tabs");
        // Smaller tabs, folded: a small stack, no wider than its square and
        // edges, its square showing a page mark where the page has no icon.
        row()?.doCommand();
        await wait(900);
        const top = g.querySelector(".tabbrowser-tab[ob-top]") || piece;
        const gw = g.getBoundingClientRect().width, tw = top.getBoundingClientRect().width;
        is(gw > 0 && gw <= 50 && Math.abs(tw - 32) <= 1, "a small folded group is " + Math.round(gw) + " px wide, its square " + Math.round(tw) + " px");
        // A page with no icon of its own (as a local file has).
        const bare = t => { try { gBrowser.setIcon(t, null); } catch (e) {} t.removeAttribute("image"); };
        const mark = t => getComputedStyle(t.querySelector(".tab-icon-stack"), "::after").display === "block";
        bare(top); await wait(100);
        is(mark(top), "a small folded group's square shows no icon");
        await hide(editor);
        shown = shows(editor);
        await hold(piece);
        await shown;
        is(editor.state === "open", "a finger held on a folded group didn't open its menu (" + editor.state + ")");
        is(tm.state === "closed", "a finger held on a folded group opened the tab menu");
        is(row() && !row().hidden, "a held group's menu has no Smaller tabs");
        await hide(editor); await hide(tm);
        // Fanned, the open square with no icon of its own shows the mark too.
        g.collapsed = false;
        gBrowser.selectedTab = ta;
        await wait(900);
        bare(ta); await wait(100);
        // In the tab's own ink, which suits its page's colour: a light grey
        // mark on a white page's tab can't be seen.
        const st = ta.querySelector(".tab-icon-stack"), ink = getComputedStyle(st).color, fill = getComputedStyle(st, "::after").fill;
        is(ta.selected && mark(ta) && (fill === ink || fill === "currentcolor"), "the open tab of a small group shows no mark it can be seen by (" + fill + " on ink " + ink + ")");
      }
      for (const t of [ta, tb]) if (t.isConnected) gBrowser.removeTab(t, { animate: false });
      await wait(600);
    }
  } catch (e) { log("failed: " + e); }
})();

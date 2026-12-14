// Output Browser: a group is one piece in the tab row, not a label (J, 14 Dec;
// concept https://claude.ai/artifact/2NPN893UuAHrBAZrwzm9HJ).
//
// - Folded, a group shows one tab: the page you were last on in it, with the
//   group's colour peeking out behind it as two edges, and a count. No name in
//   the row; the name is for Shelves, and shows in the group's menu.
// - A tap on it fans its tabs out in place. It stays fanned while you move
//   between them; a tap anywhere outside it (the row, the page) folds it, with
//   the page you were last on showing on top. With a mouse, resting on it fans
//   it after a short pause, and moving away folds it again.
// - Hold or right-click a folded group for its menu (name, colour, Pin group).
// - Pinned area: pinned tabs, then pinned groups, then a thin divider. Firefox
//   can't pin a group, so Output keeps which groups are pinned and keeps them
//   first; their tabs stay ordinary tabs.
// - Each Space keeps its own pinned area. Moving to another Space puts this
//   one's pinned tabs and groups away and brings that Space's back, asleep.
(function () {
  "use strict";
  if (window.__obGroups) return;
  window.__obGroups = true;
  const doc = document, strip = gBrowser.tabContainer, SS = window.SessionStore;
  const log = m => console.log("[output-browser] groups: " + m);
  const groups = () => [...doc.querySelectorAll("#tabbrowser-tabs tab-group")].filter(g => g.isConnected);
  const nameOf = g => "'" + (g?.label || "unnamed") + "'";

  // ---- Which groups are pinned (kept with the window's session).
  const PINKEY = "ob-pinned-groups";
  let pinned = new Set();
  const loadPins = () => {
    try { const v = JSON.parse(SS.getCustomWindowValue(window, PINKEY) || "[]"); if (Array.isArray(v)) pinned = new Set(v); } catch (e) {}
  };
  const savePins = () => {
    const live = new Set(groups().map(g => g.id));
    for (const id of [...pinned]) if (!live.has(id)) pinned.delete(id);
    try { SS.setCustomWindowValue(window, PINKEY, JSON.stringify([...pinned])); } catch (e) {}
  };
  loadPins();

  // ---- The look: which tab is on top, the count, the divider.
  const topOf = g => {
    const tabs = g.tabs || [];
    return tabs.find(t => t.selected) ||
      tabs.reduce((a, b) => ((b.lastSeenActive || 0) > (a?.lastSeenActive || 0) ? b : a), tabs[0]);
  };
  let placing = false;
  const refresh = () => {
    const all = groups();
    for (const g of all) {
      const tabs = g.tabs || [];
      if (!tabs.length) continue;
      const top = topOf(g);
      for (const t of tabs) {
        const on = t === top;
        if (t.hasAttribute("ob-top") !== on) t.toggleAttribute("ob-top", on);
        const c = t.querySelector(".tab-content");
        if (on) c?.setAttribute("ob-n", String(tabs.length)); else c?.removeAttribute("ob-n");
      }
      g.toggleAttribute("ob-pinned", pinned.has(g.id));
      g.style.setProperty("--ob-k", String(g.collapsed ? 1 : tabs.length));
    }
    // The divider sits after the last pinned thing.
    const pg = all.filter(g => pinned.has(g.id));
    for (const el of doc.querySelectorAll("#TabsToolbar [ob-pin-end], #TabsToolbar [ob-pin-line]")) { el.removeAttribute("ob-pin-end"); el.removeAttribute("ob-pin-line"); }
    const pinnedTabs = gBrowser.tabs.filter(t => t.pinned && !t.closing);
    const endG = pg.at(-1);
    if (endG) {
      endG.setAttribute("ob-pin-end", "");
      (endG.collapsed ? topOf(endG) : endG.tabs.at(-1))?.setAttribute("ob-pin-line", "");
    } else if (pinnedTabs.length) {
      pinnedTabs.at(-1).setAttribute("ob-pin-end", "");
      pinnedTabs.at(-1).setAttribute("ob-pin-line", "");
    }
    place();
  };
  const soon = (() => { let t = 0; return () => { if (!t) t = setTimeout(() => { t = 0; try { refresh(); } catch (e) { log("refresh: " + e); } }, 0); }; })();

  // Pinned groups come first, in their own order, before anything loose.
  const place = () => {
    if (placing) return;
    const pg = groups().filter(g => pinned.has(g.id));
    if (!pg.length) return;
    const box = strip.arrowScrollbox || doc.getElementById("tabbrowser-arrowscrollbox");
    const items = [...(box?.children || [])].filter(el =>
      (el.localName === "tab-group" || (el.classList?.contains("tabbrowser-tab") && !el.pinned)) && !el.closing);
    const firstLoose = items.find(el => !(el.localName === "tab-group" && pinned.has(el.id)));
    if (!firstLoose) return;
    const iLoose = items.indexOf(firstLoose);
    if (!pg.some(g => items.indexOf(g) > iLoose)) return;
    placing = true;
    try {
      for (const g of pg) {
        if (items.indexOf(g) < iLoose) continue;
        try { gBrowser.moveTabBefore(g, firstLoose); log("pinned group " + nameOf(g) + " kept in the pinned area"); }
        catch (e) { log("pinned group " + nameOf(g) + " couldn't be moved first: " + e); }
      }
    } finally { setTimeout(() => { placing = false; }, 0); }
  };

  for (const ev of ["TabOpen", "TabClose", "TabSelect", "TabMove", "TabPinned", "TabUnpinned", "TabGrouped", "TabUngrouped",
                    "TabGroupCreate", "TabGroupRemoved", "TabGroupCollapse", "TabGroupExpand", "TabAttrModified"])
    strip.addEventListener(ev, e => { if (ev !== "TabAttrModified" || e.detail?.changed?.includes("selected")) soon(); });
  window.SessionStore?.promiseAllWindowsRestored?.then(() => { loadPins(); soon(); });
  setTimeout(soon, 500);

  // ---- Fan and fold.
  let hoverTimer = 0, leaveTimer = 0, hoverOpened = null;
  const fan = (g, why) => {
    if (!g || !g.collapsed) return;
    g.collapsed = false;
    log("fanned " + nameOf(g) + " (" + why + "), " + g.tabs.length + " tabs");
  };
  const fold = (g, why) => {
    if (hoverOpened === g) hoverOpened = null;
    if (!g || g.collapsed) return;
    g.collapsed = true;
    log("folded " + nameOf(g) + " (" + why + "), showing " + JSON.stringify(topOf(g)?.label || ""));
  };
  const foldAllBut = (keep, why) => { for (const g of groups()) if (g !== keep && !g.collapsed) fold(g, why); };
  const pieceGroup = el => {
    const t = el?.closest?.(".tabbrowser-tab");
    const g = t?.group;
    return g && g.collapsed && t.hasAttribute("ob-top") ? g : null;
  };
  const inPopup = el => !!el?.closest?.("menupopup, panel, popupnotification, #tab-group-editor, tooltip");

  // A tap on a folded group: Firefox has already moved you to the page on
  // top (on press); the tap fans the group.
  strip.addEventListener("click", e => {
    if (e.button !== 0) return;
    if (e.target.closest?.(".tab-close-button, .tab-audio-button, .tab-icon-overlay")) return;
    const g = pieceGroup(e.target);
    if (!g) return;
    hoverOpened = null;
    foldAllBut(g, "another group fanned");
    fan(g, e.mozInputSource === MouseEvent.MOZ_SOURCE_TOUCH ? "tap" : "click");
  }, true);

  // Anywhere outside a fanned group folds it: the tab row, the toolbar, the
  // page (told by the page watcher, obscroll-child). Menus don't count.
  window.addEventListener("pointerdown", e => {
    if (inPopup(e.target)) return;
    for (const g of groups()) if (!g.collapsed && !g.contains(e.target)) fold(g, "tap outside");
  }, true);

  // Mouse: resting on a folded group fans it; leaving it folds it, if the
  // rest is what fanned it.
  strip.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const inside = e.target.closest?.("tab-group");
    if (hoverOpened && inside === hoverOpened) { clearTimeout(leaveTimer); leaveTimer = 0; }
    const g = pieceGroup(e.target);
    if (!g || hoverTimer) return;
    hoverTimer = setTimeout(() => {
      hoverTimer = 0;
      if (!g.collapsed || !g.matches(":hover")) return;
      foldAllBut(g, "another group fanned");
      fan(g, "mouse rested");
      hoverOpened = g;
    }, 300);
  });
  strip.addEventListener("pointerout", e => {
    if (e.pointerType !== "mouse") return;
    const from = e.target.closest?.("tab-group");
    const to = e.relatedTarget?.closest?.("tab-group");
    if (hoverTimer && from && from !== to) { clearTimeout(hoverTimer); hoverTimer = 0; }
    if (hoverOpened && from === hoverOpened && to !== hoverOpened) {
      clearTimeout(leaveTimer);
      const g = hoverOpened;
      leaveTimer = setTimeout(() => { leaveTimer = 0; if (hoverOpened === g && !g.matches(":hover")) fold(g, "mouse moved away"); }, 250);
    }
  });

  // ---- The folded group's menu: a hold or right-click on it.
  const openMenu = (g, why) => {
    try { gBrowser.tabGroupMenu.openEditModal(g); log("menu for " + nameOf(g) + " (" + why + ")"); return true; }
    catch (err) { log("menu for " + nameOf(g) + " failed: " + err); return false; }
  };
  strip.addEventListener("contextmenu", e => {
    const g = pieceGroup(e.target);
    if (!g) return;
    if (openMenu(g, e.mozInputSource === MouseEvent.MOZ_SOURCE_TOUCH ? "hold" : "right-click")) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // "Pin group" / "Unpin group" in the group's menu.
  const panel = () => { const m = gBrowser.tabGroupMenu; return m?.panel || doc.getElementById("tab-group-editor"); };
  const setPinned = (g, on) => {
    if (!g) return;
    if (on) pinned.add(g.id); else pinned.delete(g.id);
    savePins();
    if (on && !g.collapsed) fold(g, "pinned");
    log((on ? "pinned " : "unpinned ") + nameOf(g));
    if (!on) {
      // Out of the pinned area: it goes just after the divider.
      const rest = groups().filter(x => pinned.has(x.id));
      const after = rest.at(-1);
      try { if (after) gBrowser.moveTabAfter(g, after); } catch (e) { log("unpin move: " + e); }
    }
    soon();
  };
  doc.addEventListener("popupshowing", e => {
    const p = panel();
    if (!p || e.target !== p) return;
    const g = gBrowser.tabGroupMenu?.activeGroup;
    let b = doc.getElementById("ob-group-pin");
    if (!b) {
      const ungroup = doc.getElementById("tabGroupEditor_ungroupTabs");
      if (!ungroup) return;
      b = doc.createXULElement("toolbarbutton");
      b.id = "ob-group-pin"; b.className = "subviewbutton"; b.setAttribute("tabindex", "0");
      b.addEventListener("command", () => {
        const grp = gBrowser.tabGroupMenu?.activeGroup;
        setPinned(grp, !pinned.has(grp?.id));
        try { p.hidePopup(); } catch (err) {}
      });
      ungroup.before(b);
    }
    b.setAttribute("label", g && pinned.has(g.id) ? "Unpin group" : "Pin group");
    b.hidden = !g || !!gBrowser.tabGroupMenu?.createMode;
  });

  // A tab pinned from inside a pinned group stays in the pinned area anyway;
  // a group whose tabs all leave is forgotten.
  strip.addEventListener("TabGroupRemoved", () => setTimeout(savePins, 0));

  // ---- Each Space keeps its own pinned area.
  const STORE = "outputbrowser.spaces.pinned";
  const SPACE = "outputbrowser.spaces.current";
  const readStore = () => { try { const v = JSON.parse(Services.prefs.getStringPref(STORE, "{}")); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const urlOf = t => {
    try {
      const st = JSON.parse(SS.getTabState(t));
      const en = st.entries?.[(st.index || st.entries.length) - 1];
      if (en?.url) return { url: en.url, title: en.title || t.label };
    } catch (e) {}
    return { url: t.linkedBrowser?.currentURI?.spec || "about:blank", title: t.label };
  };
  const keepable = u => u && !/^about:(blank|newtab|home)$/.test(u);
  let space = Services.prefs.getStringPref(SPACE, "");
  let swapping = false;
  const swap = async (from, to) => {
    if (swapping || from === to) return;
    // Only the window you're using swaps; the others keep what they show.
    if (Services.wm.getMostRecentWindow("navigator:browser") !== window) return;
    swapping = true;
    try {
      // Never before the last session is back: its pinned tabs belong to the
      // Space you were in, and must be written down as that Space's.
      try { await SS.promiseAllWindowsRestored; } catch (e) {}
      const store = readStore();
      const pTabs = gBrowser.tabs.filter(t => t.pinned && !t.closing);
      const pGroups = groups().filter(g => pinned.has(g.id));
      // 1. Write down this Space's pinned area, and check it was kept, before
      //    anything closes.
      if (from) {
        store[from] = {
          tabs: pTabs.map(urlOf).filter(x => keepable(x.url)),
          groups: pGroups.map(g => ({ label: g.label || "", color: g.color || "", tabs: g.tabs.map(urlOf).filter(x => keepable(x.url)) }))
            .filter(x => x.tabs.length),
        };
        Services.prefs.setStringPref(STORE, JSON.stringify(store));
        const back = readStore()[from];
        if (!back || back.tabs.length + back.groups.length < store[from].tabs.length + store[from].groups.length) {
          log("Space change: couldn't keep this Space's pinned area, so nothing was put away");
          return;
        }
      }
      const next = store[to] || { tabs: [], groups: [] };
      const closing = [...pTabs, ...pGroups.flatMap(g => g.tabs)];
      // 2. Bring the next Space's pinned area in, asleep.
      const made = [];
      for (const x of next.tabs || []) {
        try {
          made.push(gBrowser.addTrustedTab(x.url, { createLazyBrowser: true, lazyTabTitle: x.title, pinned: true, inBackground: true, skipAnimation: true }));
        } catch (e) { log("Space change: a pinned tab couldn't open: " + e); }
      }
      for (const x of next.groups || []) {
        try {
          const tabs = x.tabs.map(y => gBrowser.addTrustedTab(y.url, { createLazyBrowser: true, lazyTabTitle: y.title, inBackground: true, skipAnimation: true }));
          const g = gBrowser.addTabGroup(tabs, { label: x.label, color: x.color || undefined, insertBefore: tabs[0] });
          g.collapsed = true;
          pinned.add(g.id);
          made.push(...tabs);
        } catch (e) { log("Space change: a pinned group couldn't open: " + e); }
      }
      // 3. Put this Space's away. If you're on one of them, you move first.
      if (closing.includes(gBrowser.selectedTab)) {
        const stay = gBrowser.tabs.find(t => !t.closing && !closing.includes(t) && !made.includes(t));
        gBrowser.selectedTab = stay || gBrowser.addTrustedTab(window.BROWSER_NEW_TAB_URL || "about:newtab", { skipAnimation: true });
      }
      for (const g of pGroups) pinned.delete(g.id);
      if (closing.length) {
        try { gBrowser.removeTabs(closing, { animate: false, skipSessionStore: true }); }
        catch (e) { for (const t of closing) try { gBrowser.removeTab(t, { animate: false, skipSessionStore: true }); } catch (err) {} }
      }
      savePins();
      log("Space change: put away " + pTabs.length + " pinned tabs and " + pGroups.length + " pinned groups; brought back " +
        (next.tabs || []).length + " pinned tabs and " + (next.groups || []).length + " pinned groups, asleep");
    } catch (e) { log("Space change: " + e); }
    finally { swapping = false; soon(); }
  };
  const onSpace = () => {
    const to = Services.prefs.getStringPref(SPACE, "");
    const from = space;
    space = to;
    if (from && to) swap(from, to);
  };
  Services.prefs.addObserver(SPACE, onSpace);
  window.addEventListener("unload", () => { try { Services.prefs.removeObserver(SPACE, onSpace); } catch (e) {} });

  window.obGroups = {
    outside(why) { for (const g of groups()) if (!g.collapsed) fold(g, why); },
    pin: setPinned, refresh,
  };
  log("ready: a group is one piece; " + pinned.size + " pinned group(s)");
})();

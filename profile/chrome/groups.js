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
  // A folded group takes the width it has fanned (no wider), so its tabs
  // open where it lay; the folded piece's name shortens to fit. The width is
  // measured each time it fans; until then it is worked out from its tabs.
  const fanWidth = new WeakMap();
  const fannedSpan = g => {
    if (fanWidth.has(g)) return fanWidth.get(g);
    const n = g.tabs.filter(t => !t.closing).length;
    return n * 40 + (g.tabs.includes(gBrowser.selectedTab) ? 164 : 0) + 12;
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
      g.style.setProperty("--ob-fan-w", Math.round(fannedSpan(g)) + "px");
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
    stick(pg);
    place();
  };
  // Pinned groups stay in view while the row scrolls under them: each sticks
  // at the scroll box's start, after Firefox's pinned tabs (which Firefox
  // holds still itself) and the pinned groups before it.
  const stick = pg => {
    let x = 0;
    if (strip.hasAttribute("positionpinnedtabs"))
      for (const t of gBrowser.tabs) if (t.pinned && !t.closing) x += t.getBoundingClientRect().width;
    for (const g of groups()) {
      if (!pg.includes(g)) { if (g.style.left) g.style.left = ""; continue; }
      g.style.left = Math.round(x) + "px";
      x += g.getBoundingClientRect().width;
    }
  };
  const soon = (() => { let t = 0; return () => { if (!t) t = setTimeout(() => { t = 0; try { refresh(); } catch (e) { log("refresh: " + e); } }, 0); }; })();

  // Pinned groups come first, in their own order, before anything loose.
  const place = () => {
    // Not while a tab or group is in hand: the let go decides (output.uc.js).
    if (placing || window.obPulling) return;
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
  window.addEventListener("pointerup", () => setTimeout(soon, 50), true);
  new MutationObserver(() => soon()).observe(strip, { attributes: true, attributeFilter: ["overflow", "positionpinnedtabs"] });
  window.SessionStore?.promiseAllWindowsRestored?.then(() => { loadPins(); soon(); });
  setTimeout(soon, 500);

  // ---- Fan and fold.
  let hoverTimer = 0, leaveTimer = 0, hoverOpened = null, menusOpen = 0;
  // Fanning and folding change the row's shape under a resting mouse, which
  // makes the browser report the mouse entering and leaving things it never
  // moved over. Only real movement counts: a rest fans once, and a fold
  // needs the mouse to have moved since; after a fold, nothing fans again
  // until the mouse moves.
  let movedAt = 0, fannedAt = 0, foldedAt = 0, mx = -1, my = -1, cx = -1;
  const stillSince = t => movedAt <= t;
  window.addEventListener("mousemove", e => {
    if (e.screenX === mx && e.screenY === my) return;
    mx = e.screenX; my = e.screenY; cx = e.clientX; movedAt = performance.now();
    // Moved off a group the rest fanned, where no leave was reported (the
    // leave came while the mouse was still): it folds now.
    // A small move that stays on a folded group starts a rest there (no
    // "entered" is reported when the mouse never left it).
    if (e.pointerType === "mouse" || e.mozInputSource === MouseEvent.MOZ_SOURCE_MOUSE) {
      if (!hoverOpened && !(e.buttons & 1) && !menusOpen && !window.obPulling) restOn(pieceGroup(e.target));
    }
    const g = hoverOpened;
    if (g && !leaveTimer && !menusOpen && !window.obPulling && !g.matches(":hover"))
      leaveTimer = setTimeout(() => { leaveTimer = 0; if (hoverOpened === g && !g.matches(":hover") && !menusOpen) fold(g, "mouse moved away"); }, 250);
  }, true);
  // While any menu is open, resting the mouse fans and folds nothing.
  doc.addEventListener("popupshown", e => { if (e.target.localName !== "tooltip") menusOpen++; });
  doc.addEventListener("popuphidden", e => {
    if (e.target.localName === "tooltip") return;
    menusOpen = Math.max(0, menusOpen - 1);
    // A menu closed (Esc, or a pick) over a group the mouse fanned and has
    // since left: it folds, as leaving it would have.
    const g = hoverOpened;
    if (g && !menusOpen) setTimeout(() => { if (hoverOpened === g && !menusOpen && !g.matches(":hover")) fold(g, "mouse had moved away"); }, 250);
  });
  const fan = (g, why) => {
    if (!g || !g.collapsed) return;
    const w = Math.round(g.getBoundingClientRect().width);
    if (w > 0) g.style.setProperty("--ob-fold-w", w + "px");
    g.collapsed = false; fannedAt = performance.now();
    setTimeout(() => { if (!g.collapsed) { const w = g.getBoundingClientRect().width; if (w > 20) { fanWidth.set(g, w); g.style.setProperty("--ob-fan-w", Math.round(w) + "px"); } } }, 400);
    log("fanned " + nameOf(g) + " (" + why + "), " + g.tabs.length + " tabs");
    requestAnimationFrame(() => requestAnimationFrame(fitTrays));
  };
  // Whatever opens a group (a tap on its label is Firefox's own toggle, not
  // fan()), the tray must know how wide it was folded: every folded group's
  // width is kept current as the row reflows.
  const foldSizes = new ResizeObserver(entries => {
    for (const e of entries) {
      const g = e.target;
      if (!g.collapsed || !g.isConnected) continue;
      const w = Math.round(g.getBoundingClientRect().width);
      if (w > 0) g.style.setProperty("--ob-fold-w", w + "px");
    }
  });
  const watchFolds = () => { for (const g of groups()) foldSizes.observe(g); };
  for (const ev of ["TabGroupCreate", "TabGroupCollapse", "TabGrouped"]) strip.addEventListener(ev, () => setTimeout(watchFolds, 0));
  setTimeout(watchFolds, 500);
  window.SessionStore?.promiseAllWindowsRestored?.then(() => setTimeout(watchFolds, 0));
  // A fanned tray keeps the folded width only while the row has room for it:
  // when holding that width would push other tabs out of the row (a narrow
  // window, a tab opened beside it), the tray gives the difference back, so
  // the row only scrolls when its tabs truly don't fit.
  const fitTrays = () => {
    const sb = strip.arrowScrollbox?.scrollbox;
    if (!sb) return;
    for (const g of groups()) {
      const held = parseFloat(g.style.getPropertyValue("--ob-fold-w")) || 0;
      if (g.collapsed || !held) continue;
      // Overflow only counts when a tab really sits past the row's end
      // (loose tabs shrink to their smallest first); scrollWidth alone
      // reports a few spare pixels even with room to spare.
      const end = sb.getBoundingClientRect().right;
      const last = [...strip.arrowScrollbox.children].filter(el =>
        (el.localName === "tab-group" || el.classList?.contains("tabbrowser-tab")) && !el.closing && el.getBoundingClientRect().width > 0).pop();
      const over = last ? Math.ceil(last.getBoundingClientRect().right - end) : 0;
      if (over <= 1) return;
      const w = Math.max(0, held - over);
      g.style.setProperty("--ob-fold-w", w + "px");
      log("tray " + nameOf(g) + " gave back " + Math.round(held - w) + "px so the row fits");
    }
  };
  for (const ev of ["TabOpen", "TabClose", "TabGroupExpand"]) strip.addEventListener(ev, () => setTimeout(fitTrays, 0));
  window.addEventListener("resize", () => setTimeout(fitTrays, 0));
  const fold = (g, why) => {
    if (hoverOpened === g) hoverOpened = null;
    if (!g || g.collapsed) return;
    g.collapsed = true; foldedAt = performance.now();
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
    // The end of a tab pull (output.uc.js) is not a tap.
    if (window.obPullMoved) return;
    if (e.target.closest?.(".tab-close-button, .tab-audio-button, .tab-icon-overlay")) return;
    const g = pieceGroup(e.target);
    if (!g) return;
    hoverOpened = null;
    foldAllBut(g, "another group fanned");
    fan(g, e.mozInputSource === MouseEvent.MOZ_SOURCE_TOUCH ? "tap" : "click");
  }, true);

  // Anywhere outside a fanned group folds it: the tab row, the toolbar, the
  // page (told by the page watcher, obscroll-child). Menus don't count.
  // A press on a tab may start a pull instead (carrying a tab into the
  // group), so there the fold waits for the let go and happens only if the
  // tab wasn't pulled.
  window.addEventListener("pointerdown", e => {
    if (inPopup(e.target)) return;
    const open = groups().filter(g => !g.collapsed && !g.contains(e.target));
    if (!open.length) return;
    if (!e.target.closest?.(".tabbrowser-tab")) { for (const g of open) fold(g, "tap outside"); return; }
    window.addEventListener("pointerup", () => setTimeout(() => {
      if (!window.obPullMoved) for (const g of open) fold(g, "tap outside");
    }, 0), { once: true, capture: true });
  }, true);

  // Mouse: resting on a folded group fans it; leaving it folds it, if the
  // rest is what fanned it.
  strip.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    // Nothing fans under a tab being pulled.
    if (e.buttons & 1) return;
    const inside = e.target.closest?.("tab-group");
    if (hoverOpened && inside === hoverOpened) { clearTimeout(leaveTimer); leaveTimer = 0; }
    cx = e.clientX;
    restOn(pieceGroup(e.target));
  });
  function restOn(g) {
    if (!g || hoverTimer) return;
    hoverTimer = setTimeout(() => {
      hoverTimer = 0;
      if (!g.collapsed || !g.matches(":hover") || menusOpen || window.obPulling) return;
      if (stillSince(foldedAt)) { log("rest on " + nameOf(g) + " ignored: the mouse hasn't moved since a fold"); return; }
      foldAllBut(g, "another group fanned");
      fan(g, "mouse rested");
      hoverOpened = g;
    }, 300);
  }
  strip.addEventListener("pointerout", e => {
    if (e.pointerType !== "mouse") return;
    const from = e.target.closest?.("tab-group");
    const to = e.relatedTarget?.closest?.("tab-group");
    if (hoverTimer && from && from !== to) { clearTimeout(hoverTimer); hoverTimer = 0; }
    if (hoverOpened && from === hoverOpened && to !== hoverOpened) {
      // The group shrank away from a still mouse: not a leave.
      if (stillSince(fannedAt)) return;
      clearTimeout(leaveTimer);
      const g = hoverOpened;
      leaveTimer = setTimeout(() => { leaveTimer = 0; if (hoverOpened === g && !g.matches(":hover") && !menusOpen) fold(g, "mouse moved away"); }, 250);
    }
  });

  // ---- The folded group's menu: a hold or right-click on it.
  const openMenu = (g, why) => {
    try { gBrowser.tabGroupMenu.openEditModal(g); log("menu for " + nameOf(g) + " (" + why + ")"); return true; }
    catch (err) { log("menu for " + nameOf(g) + " failed: " + err); return false; }
  };
  strip.addEventListener("contextmenu", e => {
    clearTimeout(hoverTimer); hoverTimer = 0;
    const g = pieceGroup(e.target);
    if (!g) return;
    if (openMenu(g, e.mozInputSource === MouseEvent.MOZ_SOURCE_TOUCH ? "hold" : "right-click")) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // "Pin group" / "Unpin group" in the group's menu.
  const panel = () => { const m = gBrowser.tabGroupMenu; return m?.panel || doc.getElementById("tab-group-editor"); };
  const setPinned = (g, on, stay) => {
    if (!g) return;
    if (on) pinned.add(g.id); else pinned.delete(g.id);
    savePins();
    if (on && !g.collapsed) fold(g, "pinned");
    log((on ? "pinned " : "unpinned ") + nameOf(g));
    if (!on && !stay) {
      // Out of the pinned area: it goes just after the divider.
      const rest = groups().filter(x => pinned.has(x.id));
      const after = rest.at(-1);
      try { if (after) gBrowser.moveTabAfter(g, after); } catch (e) { log("unpin move: " + e); }
    }
    soon();
  };
  // For the tab pull (output.uc.js): pinning by dragging across the divider.
  window.obGroupPins = { has: g => !!g && pinned.has(g.id), set: setPinned };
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
    // Save the group to favorites: it comes back from there as a group.
    let f = doc.getElementById("ob-group-fav");
    if (!f) {
      f = doc.createXULElement("toolbarbutton");
      f.id = "ob-group-fav"; f.className = "subviewbutton"; f.setAttribute("tabindex", "0");
      f.addEventListener("command", () => {
        const grp = gBrowser.tabGroupMenu?.activeGroup;
        if (grp) window.obBookmarks?.saveToFavorites(grp).then(() => log("group saved to favorites from its editor"), err => log("save group: " + err));
        try { p.hidePopup(); } catch (err) {}
      });
      b.after(f);
    }
    const saved = g && window.obBookmarks?.openMap?.()[g.id];
    f.setAttribute("label", saved ? "Group is saved" : "Save to favorites");
    f.toggleAttribute("disabled", !!saved);
    f.hidden = !g || !!gBrowser.tabGroupMenu?.createMode || !window.obBookmarks;
  });

  // The tab menu of a fanned group's tab carries "Pin group" too, so it is
  // in reach however the group was opened.
  const tabMenu = doc.getElementById("tabContextMenu");
  let pinItem = null;
  tabMenu?.addEventListener("popupshowing", e => {
    if (e.target !== tabMenu) return;
    const g = window.TabContextMenu?.contextTab?.group;
    if (!pinItem) {
      pinItem = doc.createXULElement("menuitem");
      pinItem.id = "ob-ctx-pin-group";
      pinItem.addEventListener("command", () => { const grp = window.TabContextMenu?.contextTab?.group; setPinned(grp, !pinned.has(grp?.id)); });
    }
    const it = pinItem;
    // Only once Firefox has laid the menu out (Firefox 162 drops unknown items).
    if (window.obPlaceTabMenuItem) window.obPlaceTabMenuItem(it, "#context_pinTab");
    else if (it.parentNode !== tabMenu) { const pinTab = doc.getElementById("context_pinTab"); if (pinTab) pinTab.before(it); else tabMenu.prepend(it); }
    it.hidden = !g;
    if (g) it.setAttribute("label", pinned.has(g.id) ? "Unpin group" : "Pin group");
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
  // A pinned tab that stays asleep: Firefox ignores "pinned" on a tab opened
  // asleep, and pinning it afterwards wakes it. Session restore can do both:
  // it puts the tab back pinned and leaves it unloaded until you tap it.
  const asleepPinned = x => {
    const t = gBrowser.addTrustedTab("about:blank", { createLazyBrowser: true, lazyTabTitle: x.title, inBackground: true, skipAnimation: true });
    try {
      SS.setTabState(t, JSON.stringify({
        entries: [{ url: x.url, title: x.title, triggeringPrincipal_base64: (window.E10SUtils || ChromeUtils.importESModule("resource://gre/modules/E10SUtils.sys.mjs").E10SUtils).SERIALIZED_SYSTEMPRINCIPAL }],
        index: 1, pinned: true, hidden: false,
      }));
    } catch (e) { log("Space change: asleep pin by session failed (" + e + "), pinning awake instead"); }
    if (!t.pinned) {
      try { gBrowser.pinTab(t); } catch (e) {}
      if (t.linkedBrowser?.currentURI?.spec === "about:blank") { try { t.linkedBrowser.fixupAndLoadURIString(x.url, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); } catch (e) {} }
    }
    return t;
  };
  // "shown" is the Space whose pinned area is in the row now. Changes that
  // come while one is under way wait their turn, so nothing is written over.
  let space = Services.prefs.getStringPref(SPACE, "");
  let shown = space;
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
        try { made.push(asleepPinned(x)); } catch (e) { log("Space change: a pinned tab couldn't open: " + e); }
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
      shown = to;
    } catch (e) { log("Space change: " + e); }
    finally {
      swapping = false; soon();
      // Changed again while this one ran: catch up from what is shown now.
      const now = Services.prefs.getStringPref(SPACE, "");
      if (now && shown && now !== shown) setTimeout(() => swap(shown, now), 0);
    }
  };
  const onSpace = () => {
    const to = Services.prefs.getStringPref(SPACE, "");
    space = to;
    if (!shown) { shown = to; return; }
    if (to && !swapping) swap(shown, to);
  };
  Services.prefs.addObserver(SPACE, onSpace);
  window.addEventListener("unload", () => { try { Services.prefs.removeObserver(SPACE, onSpace); } catch (e) {} });

  window.obGroups = {
    outside(why) { for (const g of groups()) if (!g.collapsed) fold(g, why); },
    pin: setPinned, refresh,
  };
  log("ready: a group is one piece; " + pinned.size + " pinned group(s)");
})();

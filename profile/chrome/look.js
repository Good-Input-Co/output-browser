// Output's look on one page or window: Dark, Light or System (or the dark or
// light side of a Firefox theme the person installed), and the highlight
// colour. look.css holds the colours; this marks the page's root
// with the person's choice and follows it as it changes in Settings.
// Loaded by Output's own pages (in their head) and by each browser window.
(function () {
  "use strict";
  // Pages opened as plain files (start.html, saved.html) can't read settings;
  // they follow the page colour Firefox hands websites, which Output sets
  // from the same choice.
  if (typeof Services === "undefined") { document.documentElement.setAttribute("ob-look", "system"); return; }
  const P = Services.prefs, root = document.documentElement;
  const THEME = "outputbrowser.look.theme", ACCENT = "outputbrowser.look.accent";
  const GHOST = "#f8f8ff";
  // The text colour that stays readable on a colour: Piano on light colours,
  // Ghost on dark ones.
  const onColour = hex => {
    const n = parseInt(hex.slice(1), 16);
    const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255);
    return L > 0.18 ? "#141414" : GHOST;
  };
  const read = (name, fallback) => { try { return P.getStringPref(name, fallback); } catch (e) { return fallback; } };
  // A Firefox theme the person installed (any theme from Firefox's gallery,
  // not Output's own three): a browser window reads it from what Firefox
  // set on the window, keeps its frame colour and the guarded text colour
  // for the frame, and records whether it is a dark or light theme
  // (outputbrowser.look.fx) so Output's own pages and boxes follow it.
  const FX = "outputbrowser.look.fx", FXID = "outputbrowser.look.fxid", FXNAME = "outputbrowser.look.fxname";
  const OURS = ["firefox-compact-dark@mozilla.org", "firefox-compact-light@mozilla.org", "default-theme@mozilla.org"];
  const isWindow = root.getAttribute("windowtype") === "navigator:browser";
  const rgb = css => {
    const probe = document.createElementNS("http://www.w3.org/1999/xhtml", "span");
    probe.style.color = "rgb(0, 0, 0)"; probe.style.color = css || "";
    root.appendChild(probe);
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) || ["0", "0", "0"];
    probe.remove();
    return m.slice(0, 3).map(Number);
  };
  const lum = ([r, g, b]) => {
    const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  function fxWindow() {
    const on = root.hasAttribute("lwtheme") && !OURS.includes(root.getAttribute("theme-effective-id") || "");
    if (!on) {
      root.removeAttribute("ob-fxtheme");
      root.removeAttribute("ob-fx-edge");
      for (const v of ["--ob-fx-frame", "--ob-fx-ink", "--ob-fx-glass"]) root.style.removeProperty(v);
      if (read(FXID, "")) P.setStringPref(FXID, "");
      if (read(FXNAME, "")) P.setStringPref(FXNAME, "");
      return "";
    }
    // Which theme, so a switch between two themes of the same side is heard.
    const id = root.getAttribute("theme-effective-id") || "";
    if (read(FXID, "") !== id) P.setStringPref(FXID, id);
    // Firefox's own values, as it set them on the window (Output's style
    // rules override them, so they are read where Firefox wrote them).
    const frame = rgb(root.style.getPropertyValue("--lwt-accent-color") || "white");
    let ink = rgb(root.style.getPropertyValue("--lwt-text-color") || root.style.getPropertyValue("--toolbar-text-color") || "black");
    // Readability guard: text on the frame needs 4.5:1, or it becomes
    // Piano or Ghost, whichever reads better on the frame.
    if (ratio(ink, frame) < 4.5) ink = ratio([20, 20, 20], frame) >= ratio([248, 248, 255], frame) ? [20, 20, 20] : [248, 248, 255];
    root.setAttribute("ob-fxtheme", "");
    root.style.setProperty("--ob-fx-frame", hex(frame));
    root.style.setProperty("--ob-fx-ink", hex(ink));
    // Deep glass for the tabs you're not on: the picture blurred behind
    // them, tinted most of the way to the theme's side. On a flat frame it
    // must still sit a visible step off the frame, so a tint too close to
    // the frame turns the other way (a lift on near-black, a dip on white).
    const side = lum(ink) > lum(frame) ? "dark" : "light", A = 0.6;
    const mixed = t => frame.map((v, i) => v * (1 - A) + t[i] * A);
    let tint = side === "dark" ? [18, 18, 18] : [246, 246, 250];
    if (ratio(mixed(tint), frame) < 1.15) tint = side === "dark" ? [70, 70, 74] : [206, 206, 214];
    root.style.setProperty("--ob-fx-glass", "rgba(" + tint.join(", ") + ", " + A + ")");
    checkPicture(frame, ink);
    // Light text means a dark theme: Output's own surfaces go dark under it.
    return side;
  }
  // The guard over the theme's picture: the picture is drawn as Firefox
  // places it (right, top, its own size) over the frame colour, and the
  // patch behind each button on the frame is measured. Icons need 3:1 on
  // every patch; if the theme's colour misses anywhere, Piano or Ghost,
  // whichever reads better on the worst patch, takes over.
  const FRAME_BUTTONS = "#back-button, #forward-button, #reload-button, #stop-button, #PanelUI-menu-button, " +
    "#unified-extensions-button, #ob-tabs, #ob-tablist, #tabs-newtab-button, #new-tab-button, .ob-wins .titlebar-button";
  let pictureRun = 0;
  const say = m => console.log("[output-browser] look: " + m);
  // Where Firefox keeps the theme's picture: on the window's own style first,
  // then as the window computes it, then the theme's own data.
  function pictureUrl() {
    // Firefox writes the address CSS-escaped (moz-extension\:\/\/…).
    const unescape = u => u.replace(/\\([0-9a-fA-F]{1,6}\s?|.)/g, (m, c) => /^[0-9a-fA-F]/.test(c) && c.trim().length > 1
      ? String.fromCodePoint(parseInt(c, 16)) : c.length === 1 ? c : String.fromCodePoint(parseInt(c, 16)));
    const pick = v => unescape(((v || "").match(/url\(\s*["']?([^"')]+)["']?\s*\)/) || [])[1] || "");
    let u = pick(root.style.getPropertyValue("--lwt-header-image"));
    if (!u) u = pick(getComputedStyle(root).getPropertyValue("--lwt-header-image"));
    if (!u) {
      try {
        const { LightweightThemeManager } = ChromeUtils.importESModule("resource://gre/modules/LightweightThemeManager.sys.mjs");
        const d = LightweightThemeManager.themeData || {};
        const t = (matchMedia("(prefers-color-scheme: dark)").matches && d.darkTheme) || d.theme || {};
        u = t.headerURL || t.headerImage || "";
        if (typeof u !== "string") u = "";
      } catch (e) { say("picture check: theme data: " + e); }
    }
    return u;
  }
  const avg = (g, x, y, w, h, W, H) => {
    x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y));
    w = Math.min(W - x, Math.ceil(w)); h = Math.min(H - y, Math.ceil(h));
    if (w < 1 || h < 1) return null;
    const d = g.getImageData(x, y, w, h).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
    return sum.map(v => v / (d.length / 4));
  };
  function checkPicture(frame, ink) {
    const run = ++pictureRun;
    const url = pictureUrl();
    if (!url) { say("picture check: the theme has no picture, frame colour only"); root.removeAttribute("ob-fx-edge"); return; }
    const img = new Image();
    // If the window may not load the theme's own file by its address, read
    // the same file straight from the theme add-on's package.
    let triedPackage = false;
    img.onerror = async () => {
      if (triedPackage) { say("picture check: the picture didn't load from the theme either (" + img.src.slice(0, 80) + ")"); return; }
      triedPackage = true;
      try {
        const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
        const addon = await AddonManager.getAddonByID(read(FXID, "") || root.getAttribute("theme-effective-id") || "");
        const path = url.replace(/^moz-extension:\/\/[^/]+\//, "");
        const uri = addon && addon.getResourceURI ? addon.getResourceURI(path) : null;
        if (!uri) { say("picture check: the picture didn't load (" + url.slice(0, 80) + "), no package to read"); return; }
        say("picture check: reading the picture from the theme's package");
        img.src = uri.spec;
      } catch (e) { say("picture check: the picture didn't load (" + url.slice(0, 80) + "): " + e); }
    };
    img.onload = () => {
      if (run !== pictureRun) { say("picture check: skipped, a newer check is running"); return; }
      if (!root.hasAttribute("ob-fxtheme")) { say("picture check: skipped, the theme is gone"); return; }
      try {
        const W = Math.max(1, Math.round(window.innerWidth)), H = Math.max(1, Math.round(window.innerHeight));
        const cv = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
        cv.width = W; cv.height = H;
        const g = cv.getContext("2d", { willReadFrequently: true });
        g.fillStyle = hex(frame); g.fillRect(0, 0, W, H);
        g.drawImage(img, W - img.naturalWidth, 0);
        // Icons on the frame: 3:1 on the patch behind every button.
        const patches = [frame];
        for (const b of document.querySelectorAll(FRAME_BUTTONS)) {
          const r = b.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const p = avg(g, r.left, r.top, r.width, r.height, W, H);
          if (p) patches.push(p);
        }
        const worst = c => Math.min(...patches.map(p => ratio(c, p)));
        let use = ink;
        if (worst(ink) < 3) use = worst([20, 20, 20]) >= worst([248, 248, 255]) ? [20, 20, 20] : [248, 248, 255];
        root.style.setProperty("--ob-fx-ink", hex(use));
        // The page box and the tab you're on: if the picture beside them is
        // close to their own colour, they get a faint edge so they don't melt
        // into it.
        const box = document.getElementById("tabbrowser-tabbox"), tab = gBrowser?.selectedTab;
        let edge = 99;
        for (const el of [box, tab]) {
          if (!el) continue;
          const r = el.getBoundingClientRect();
          const bg = el === tab ? el.querySelector(".tab-background") : el;
          const own = rgb(getComputedStyle(bg || el).backgroundColor);
          for (const p of [avg(g, r.left, r.top - 6, r.width, 5, W, H), avg(g, r.left - 6, r.top, 5, Math.min(r.height, 120), W, H),
            avg(g, r.right + 1, r.top, 5, Math.min(r.height, 120), W, H)]) if (p) edge = Math.min(edge, ratio(own, p));
        }
        root.toggleAttribute("ob-fx-edge", edge < 1.3);
        say("theme picture checked, " + (patches.length - 1) + " buttons, worst " + worst(ink).toFixed(2) +
          (use === ink ? ", theme's colour kept" : ", " + hex(use) + " used") + "; page and tab edges " + edge.toFixed(2) +
          (edge < 1.3 ? ", edge drawn" : ""));
      } catch (e) { say("picture check: " + e); }
    };
    img.src = url;
  }
  function apply() {
    const theme = read(THEME, "dark");
    let fx = read(FX, "");
    if (isWindow) {
      fx = fxWindow();
      if (read(FX, "") !== fx) P.setStringPref(FX, fx);
    }
    root.setAttribute("ob-look", fx === "dark" || fx === "light" ? fx : /^(dark|light|system)$/.test(theme) ? theme : "dark");
    let accent = read(ACCENT, GHOST).trim().toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(accent)) accent = "#" + [...accent.slice(1)].map(c => c + c).join("");
    // Ghost is the look's own ink: light on Dark, Piano on Light. Any other
    // colour is used as it is.
    if (!/^#[0-9a-f]{6}$/.test(accent) || accent === GHOST) {
      root.removeAttribute("ob-accent");
      root.style.removeProperty("--ob-accent-set");
      root.style.removeProperty("--ob-on-accent-set");
    } else {
      root.setAttribute("ob-accent", accent);
      root.style.setProperty("--ob-accent-set", accent);
      root.style.setProperty("--ob-on-accent-set", onColour(accent));
    }
  }
  apply();
  const obs = { observe: apply };
  P.addObserver(THEME, obs);
  P.addObserver(ACCENT, obs);
  if (!isWindow) P.addObserver(FX, obs);
  // Firefox tells each window when its theme changed (installed, switched,
  // removed, or a theme's own extension updating it).
  if (isWindow) window.addEventListener("windowlwthemeupdate", apply);
  // A wider or narrower window moves the picture under the buttons.
  let resized = 0;
  if (isWindow) window.addEventListener("resize", () => { clearTimeout(resized); resized = setTimeout(() => { if (root.hasAttribute("ob-fxtheme")) fxWindow(); }, 400); });
  window.addEventListener("unload", () => { P.removeObserver(THEME, obs); P.removeObserver(ACCENT, obs); if (!isWindow) P.removeObserver(FX, obs); }, { once: true });
  window.obOnColour = onColour;
})();

// Output's look on one page or window: Dark, Light or Glass (or the dark or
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
  const SITES = "layout.css.prefers-color-scheme.content-override";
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
      clearButtons();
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
  // The guard over the theme's pictures: they are drawn as Firefox places
  // them (the main picture right and top at its own size; extra pictures
  // where the theme anchors and tiles them) over the frame colour, and the
  // patch behind each button on the frame is measured. Each button gets its
  // own ink: the theme's colour where it reads at 3:1 on that patch, else
  // Piano or Ghost, whichever reads better there; where neither reaches
  // 3:1, a solid chip goes behind the icon.
  const FRAME_BUTTONS = "#back-button, #forward-button, #reload-button, #stop-button, #PanelUI-menu-button, " +
    "#unified-extensions-button, #ob-tabs, #ob-tablist, #tabs-newtab-button, #new-tab-button, .ob-wins .titlebar-button";
  const PIANO = [20, 20, 20], GHOST_RGB = [248, 248, 255];
  let pictureRun = 0;
  const say = m => console.log("[output-browser] look: " + m);
  // Firefox writes addresses CSS-escaped (moz-extension\:\/\/…).
  const unescape = u => u.replace(/\\([0-9a-fA-F]{1,6}\s?|.)/g, (m, c) => c.length > 1 ? String.fromCodePoint(parseInt(c, 16)) : c);
  const urls = v => [...(v || "").matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(m => unescape(m[1]));
  const varOf = name => root.style.getPropertyValue(name) || getComputedStyle(root).getPropertyValue(name) || "";
  // The pictures, top first, each with where it sits and how it repeats.
  function pictures() {
    const list = [];
    const head = urls(varOf("--lwt-header-image"))[0];
    if (head) list.push({ url: head, at: "right top", tile: "no-repeat" });
    const extra = urls(varOf("--lwt-additional-images"));
    const at = varOf("--lwt-background-alignment").split(","), tile = varOf("--lwt-background-tiling").split(",");
    extra.forEach((url, i) => list.push({ url, at: (at[i] || at[0] || "right top").trim(), tile: (tile[i] || tile[0] || "no-repeat").trim() }));
    if (!list.length) {
      try {
        const { LightweightThemeManager } = ChromeUtils.importESModule("resource://gre/modules/LightweightThemeManager.sys.mjs");
        const d = LightweightThemeManager.themeData || {};
        const t = (matchMedia("(prefers-color-scheme: dark)").matches && d.darkTheme) || d.theme || {};
        const u = t.headerURL || t.headerImage;
        if (typeof u === "string" && u) list.push({ url: u, at: "right top", tile: "no-repeat" });
      } catch (e) { say("picture check: theme data: " + e); }
    }
    return list;
  }
  // A picture, from its address or, if the window may not load that, from
  // the theme add-on's own package.
  function load(url) {
    return new Promise(resolve => {
      const img = new Image();
      let triedPackage = false;
      img.onload = () => resolve(img);
      img.onerror = async () => {
        if (triedPackage) { say("picture check: a picture didn't load (" + url.slice(0, 80) + ")"); resolve(null); return; }
        triedPackage = true;
        try {
          const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
          const addon = await AddonManager.getAddonByID(read(FXID, "") || root.getAttribute("theme-effective-id") || "");
          const uri = addon?.getResourceURI?.(url.replace(/^moz-extension:\/\/[^/]+\//, ""));
          if (!uri) { say("picture check: a picture didn't load (" + url.slice(0, 80) + ")"); resolve(null); return; }
          img.src = uri.spec;
        } catch (e) { say("picture check: " + e); resolve(null); }
      };
      img.src = url;
    });
  }
  function place(g, img, at, tile, W, H) {
    const [ax, ay = "center"] = at.split(/\s+/);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const px = ax === "left" ? 0 : ax === "center" ? (W - iw) / 2 : W - iw;
    const py = ay === "top" ? 0 : ay === "center" ? (H - ih) / 2 : H - ih;
    const rx = tile === "repeat" || tile === "repeat-x", ry = tile === "repeat" || tile === "repeat-y";
    for (let x = rx ? ((px % iw) - iw) % iw : px; x < (rx ? W : px + 1); x += iw)
      for (let y = ry ? ((py % ih) - ih) % ih : py; y < (ry ? H : py + 1); y += ih) g.drawImage(img, x, y);
  }
  const avg = (g, x, y, w, h, W, H) => {
    x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y));
    w = Math.min(W - x, Math.ceil(w)); h = Math.min(H - y, Math.ceil(h));
    if (w < 1 || h < 1) return null;
    const d = g.getImageData(x, y, w, h).data, sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
    return sum.map(v => v / (d.length / 4));
  };
  function clearButtons() {
    for (const b of document.querySelectorAll(FRAME_BUTTONS)) { b.style.removeProperty("--ob-fx-ink"); b.removeAttribute("ob-fx-chip"); }
  }
  async function checkPicture(frame, ink) {
    const run = ++pictureRun;
    const list = pictures();
    if (!list.length) { say("picture check: the theme has no picture, frame colour only"); clearButtons(); root.removeAttribute("ob-fx-edge"); return; }
    const imgs = await Promise.all(list.map(p => load(p.url)));
    if (run !== pictureRun) { say("picture check: skipped, a newer check is running"); return; }
    if (!root.hasAttribute("ob-fxtheme")) { say("picture check: skipped, the theme is gone"); return; }
    try {
      const W = Math.max(1, Math.round(window.innerWidth)), H = Math.max(1, Math.round(window.innerHeight));
      const cv = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
      cv.width = W; cv.height = H;
      const g = cv.getContext("2d", { willReadFrequently: true });
      g.fillStyle = hex(frame); g.fillRect(0, 0, W, H);
      // Bottom picture first, so the main picture ends on top as Firefox draws it.
      for (let i = list.length - 1; i >= 0; i--) if (imgs[i]) place(g, imgs[i], list[i].at, list[i].tile, W, H);
      clearButtons();
      let n = 0, swapped = 0, chips = 0, worstSeen = 99;
      for (const b of document.querySelectorAll(FRAME_BUTTONS)) {
        const r = b.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const p = avg(g, r.left, r.top, r.width, r.height, W, H);
        if (!p) continue;
        n++;
        worstSeen = Math.min(worstSeen, ratio(ink, p));
        if (ratio(ink, p) >= 3) continue;
        const use = ratio(PIANO, p) >= ratio(GHOST_RGB, p) ? PIANO : GHOST_RGB;
        b.style.setProperty("--ob-fx-ink", hex(use));
        swapped++;
        if (ratio(use, p) < 3) { b.setAttribute("ob-fx-chip", use === PIANO ? "light" : "dark"); chips++; }
      }
      // The page box and the tab you're on: if the picture beside them is
      // close to their own colour, they get a faint edge.
      const box = document.getElementById("tabbrowser-tabbox"), tab = window.gBrowser?.selectedTab;
      let edge = 99;
      for (const el of [box, tab]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const bg = el === tab ? el.querySelector(".tab-background") : el;
        const own = rgb(getComputedStyle(bg || el).backgroundColor);
        for (const q of [avg(g, r.left, r.top - 6, r.width, 5, W, H), avg(g, r.left - 6, r.top, 5, Math.min(r.height, 120), W, H),
          avg(g, r.right + 1, r.top, 5, Math.min(r.height, 120), W, H)]) if (q) edge = Math.min(edge, ratio(own, q));
      }
      root.toggleAttribute("ob-fx-edge", edge < 1.3);
      say("theme picture checked (" + imgs.filter(Boolean).length + "/" + list.length + " pictures), " + n + " buttons, worst " +
        worstSeen.toFixed(2) + ", " + swapped + " given Piano or Ghost, " + chips + " chips; page and tab edges " + edge.toFixed(2) +
        (edge < 1.3 ? ", edge drawn" : ""));
    } catch (e) { say("picture check: " + e); }
  }
  function apply() {
    const theme = read(THEME, "dark");
    let fx = read(FX, "");
    if (isWindow) {
      fx = fxWindow();
      if (read(FX, "") !== fx) P.setStringPref(FX, fx);
    }
    // Output's own pages (new tab, Settings, History...) follow Websites >
    // "Sites' own dark or light look" when it picks Dark or Light, so the
    // frame and the pages can differ: a light frame with dark pages.
    let pages = -1;
    if (!isWindow) { try { pages = P.getIntPref(SITES, 2); } catch (e) {} }
    if (pages === 0 || pages === 1) {
      root.setAttribute("ob-look", pages === 0 ? "dark" : "light");
      root.removeAttribute("ob-glass");
    } else {
      root.setAttribute("ob-look", fx === "dark" || fx === "light" ? fx : theme === "light" ? "light" : "dark");
      // Glass is the third look: dark smoked glass over the desktop, set
      // aside while a Firefox theme colors the frame.
      root.toggleAttribute("ob-glass", (theme === "glass" || theme === "system") && !fx);
    }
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
  if (!isWindow) P.addObserver(SITES, obs);
  P.addObserver(ACCENT, obs);
  if (!isWindow) P.addObserver(FX, obs);
  // Firefox tells each window when its theme changed (installed, switched,
  // removed, or a theme's own extension updating it).
  if (isWindow) window.addEventListener("windowlwthemeupdate", apply);
  // A wider or narrower window moves the picture under the buttons.
  let resized = 0;
  if (isWindow) window.addEventListener("resize", () => { clearTimeout(resized); resized = setTimeout(() => { if (root.hasAttribute("ob-fxtheme")) fxWindow(); }, 400); });
  window.addEventListener("unload", () => { P.removeObserver(THEME, obs); P.removeObserver(ACCENT, obs); if (!isWindow) { P.removeObserver(FX, obs); P.removeObserver(SITES, obs); } }, { once: true });
  window.obOnColour = onColour;
})();

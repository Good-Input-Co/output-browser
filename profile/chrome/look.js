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
      for (const v of ["--ob-fx-frame", "--ob-fx-ink"]) root.style.removeProperty(v);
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
    checkPicture(frame, ink);
    // Light text means a dark theme: Output's own surfaces go dark under it.
    return lum(ink) > lum(frame) ? "dark" : "light";
  }
  // The guard over the theme's picture: the picture is drawn as Firefox
  // places it (right, top, its own size) over the frame colour, and the
  // patch behind each button on the frame is measured. Icons need 3:1 on
  // every patch; if the theme's colour misses anywhere, Piano or Ghost,
  // whichever reads better on the worst patch, takes over.
  const FRAME_BUTTONS = "#back-button, #forward-button, #reload-button, #stop-button, #PanelUI-menu-button, " +
    "#unified-extensions-button, #ob-tabs, #ob-tablist, #tabs-newtab-button, #new-tab-button, .ob-wins .titlebar-button";
  let pictureRun = 0;
  function checkPicture(frame, ink) {
    const run = ++pictureRun;
    const m = (root.style.getPropertyValue("--lwt-header-image") || "").match(/url\(\s*["']?([^"')]+)["']?\s*\)/);
    if (!m) return;
    const img = new Image();
    img.onload = () => {
      if (run !== pictureRun || !root.hasAttribute("ob-fxtheme")) return;
      try {
        const w = Math.max(1, Math.round(window.innerWidth)), h = Math.max(1, Math.round(window.innerHeight));
        const cv = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
        cv.width = w; cv.height = h;
        const g = cv.getContext("2d", { willReadFrequently: true });
        g.fillStyle = hex(frame); g.fillRect(0, 0, w, h);
        g.drawImage(img, w - img.naturalWidth, 0);
        const patches = [frame];
        for (const b of document.querySelectorAll(FRAME_BUTTONS)) {
          const r = b.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const x = Math.max(0, Math.floor(r.left)), y = Math.max(0, Math.floor(r.top));
          const bw = Math.min(w - x, Math.ceil(r.width)), bh = Math.min(h - y, Math.ceil(r.height));
          if (bw < 1 || bh < 1) continue;
          const d = g.getImageData(x, y, bw, bh).data;
          const sum = [0, 0, 0];
          for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
          const n = d.length / 4;
          patches.push(sum.map(v => v / n));
        }
        const worst = c => Math.min(...patches.map(p => ratio(c, p)));
        let use = ink;
        if (worst(ink) < 3) use = worst([20, 20, 20]) >= worst([248, 248, 255]) ? [20, 20, 20] : [248, 248, 255];
        root.style.setProperty("--ob-fx-ink", hex(use));
        console.log("[output-browser] look: theme picture checked, " + (patches.length - 1) + " buttons, worst " +
          worst(ink).toFixed(2) + (use === ink ? ", theme's colour kept" : ", " + hex(use) + " used"));
      } catch (e) { console.log("[output-browser] look: picture check: " + e); }
    };
    img.src = m[1];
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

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
  const FX = "outputbrowser.look.fx";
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
      return "";
    }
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
    // Light text means a dark theme: Output's own surfaces go dark under it.
    return lum(ink) > lum(frame) ? "dark" : "light";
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
  window.addEventListener("unload", () => { P.removeObserver(THEME, obs); P.removeObserver(ACCENT, obs); if (!isWindow) P.removeObserver(FX, obs); }, { once: true });
  window.obOnColour = onColour;
})();

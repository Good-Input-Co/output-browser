// The download pill: while something
// downloads, a pill at the end of the address shows a ring, the file's name
// and how far it is ("3 files · 42%" for several). Once done it reads
// "name · Open" for a few seconds, then leaves. Tapping it opens the file
// when one has finished, else Output's Downloads page. On Shuffle the island
// shows downloads, so the pill stays away.
(function () {
  "use strict";
  if (window.obDlPill || window.obShuffle) return;
  const log = m => console.log("[output-browser] downloads pill: " + m);
  const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
  const doc = document, XUL = "http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul";
  const pill = doc.createElementNS(XUL, "hbox");
  pill.id = "ob-dl"; pill.hidden = true;
  pill.setAttribute("align", "center");
  const ring = doc.createElementNS(XUL, "box"); ring.className = "ob-dl-ring";
  const name = doc.createElementNS(XUL, "label"); name.className = "ob-dl-name"; name.setAttribute("crop", "end");
  const pct = doc.createElementNS(XUL, "label"); pct.className = "ob-dl-pct";
  pill.append(ring, name, pct);
  const place = () => {
    const end = doc.getElementById("page-action-buttons") || doc.querySelector(".urlbar-input-container");
    if (end) end.append(pill);
    else doc.getElementById("PanelUI-button")?.before(pill);
  };
  place();
  const running = new Set();
  let done = null, doneTimer = 0;
  const base = d => { try { return PathUtils.filename(d.target.path); } catch (e) { return "Download"; } };
  function draw() {
    const live = [...running].filter(d => !d.stopped);
    if (live.length) {
      const total = live.reduce((s, d) => s + (d.hasProgress ? d.totalBytes : 0), 0);
      const got = live.reduce((s, d) => s + (d.hasProgress ? d.currentBytes : 0), 0);
      const p = total ? Math.min(99, Math.floor(got * 100 / total)) : null;
      name.value = live.length === 1 ? base(live[0]) : live.length + " files";
      pct.value = p === null ? "" : (live.length === 1 ? "" : "· ") + p + "%";
      ring.style.setProperty("--p", (p ?? 15) + "%");
      ring.toggleAttribute("unknown", p === null);
      pill.removeAttribute("finished");
      pill.hidden = false;
    } else if (done) {
      name.value = base(done); pct.value = "· Open";
      ring.style.setProperty("--p", "100%"); ring.removeAttribute("unknown");
      pill.setAttribute("finished", "");
      pill.hidden = false;
    } else pill.hidden = true;
  }
  // A finished file stays offered long enough to reach for it: 15 seconds,
  // and never while the pointer rests on the pill.
  const STAY = 15000;
  function later() { clearTimeout(doneTimer); doneTimer = setTimeout(() => { done = null; draw(); }, STAY); }
  pill.addEventListener("mouseenter", () => clearTimeout(doneTimer));
  pill.addEventListener("mouseleave", () => { if (done) later(); });
  pill.addEventListener("click", () => {
    if (done && ![...running].some(d => !d.stopped)) { try { done.launch(); } catch (e) { log("open: " + e); } done = null; draw(); return; }
    try { window.obOpenPage ? window.obOpenPage("downloads") : DownloadsPanel.showDownloadsHistory(); } catch (e) { log("page: " + e); }
  });
  const view = {
    onDownloadAdded(d) { if (!d.stopped) { running.add(d); draw(); } },
    onDownloadChanged(d) {
      if (!running.has(d)) { if (!d.stopped) running.add(d); else return; }
      if (d.stopped) {
        running.delete(d);
        if (d.succeeded) {
          done = d; later();
          log("finished " + base(d));
        }
      }
      draw();
    },
    onDownloadRemoved(d) { running.delete(d); if (done === d) done = null; draw(); },
  };
  Downloads.getList(Downloads.ALL).then(list => {
    list.addView(view);
    window.addEventListener("unload", () => list.removeView(view));
  }).catch(e => log("" + e));
  window.obDlPill = { draw };
  log("ready");
})();

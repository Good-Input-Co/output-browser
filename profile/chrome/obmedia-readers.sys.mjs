// Output Browser: what is playing, read off the page, for sites that don't
// say it themselves (the desktop's media controls then show only the site's
// name). Each site's reader is on its own below, so when a site changes its
// page only that reader needs fixing. A reader gets the page and the playing
// media element and returns { title, artist, album, art } (any part may be
// missing), KEEP to leave what was named, or null for nothing named here. The
// general reader runs on sites with no reader of their own.

const text = el => (el?.textContent || "").replace(/\s+/g, " ").trim();
const meta = (doc, ...names) => {
  for (const n of names) {
    const v = doc.querySelector(`meta[property="${n}"], meta[name="${n}"]`)?.getAttribute("content");
    if (v && v.trim()) return v.trim();
  }
  return "";
};
// An image's best address (srcset's last entry is usually the largest).
const src = img => {
  if (!img) return "";
  const set = img.getAttribute("srcset");
  if (set) { const last = set.split(",").pop().trim().split(/\s+/)[0]; if (last) return new URL(last, img.baseURI).href; }
  return img.currentSrc || img.src || "";
};
// A reader's answer for "keep what was named": the player hides its title
// block between moments, and the show has not changed.
export const KEEP = Object.freeze({ keep: true });

export const READERS = [
  {
    name: "netflix",
    match: url => /(^|\.)netflix\.com$/.test(url.hostname),
    read(doc, url, media) {
      // Watching: the player's title block holds the show, then the episode
      // number and name. It is only on the page while the controls show; the
      // last reading is kept in between.
      const block = doc.querySelector('[data-uia="video-title"]');
      if (block) {
        const show = text(block.querySelector("h4")) || text(block.firstElementChild);
        const spans = [...block.querySelectorAll("span")].map(text).filter(Boolean);
        const number = spans.find(s => /^S?\d+\s*:\s*E?\d+|^(Episode|Ep\.?)\s*\d+/i.test(s)) || "";
        const episode = spans.find(s => s !== number) || "";
        if (show || episode) return { title: episode || show, artist: show && episode ? show : "Netflix", album: number };
      }
      if (/^\/watch(\/|$)/.test(url.pathname)) return KEEP;
      // Anywhere but the player (the home page's trailer, the preview under
      // the pointer) nothing is named: what plays there was not chosen, and
      // the desktop keeps its media controls for what was. Named, a preview
      // looks to the desktop exactly like a show.
      return null;
    },
  },
];

// Any site: the page's own share details (what a link preview shows).
export function general(doc, url) {
  const title = meta(doc, "og:title", "twitter:title") || doc.title.replace(/\s+[-|–·]\s+[^-|–·]+$/, "").trim();
  if (!title) return null;
  return {
    title,
    artist: meta(doc, "og:site_name", "application-name") || url.hostname.replace(/^www\./, ""),
    art: meta(doc, "og:image", "og:image:url", "twitter:image"),
  };
}

export function readPlaying(doc, media) {
  let url;
  try { url = new URL(doc.location.href); } catch (e) { return null; }
  for (const r of READERS) {
    if (!r.match(url)) continue;
    // A site with its own reader that found nothing keeps the browser's
    // default (its page title) rather than a guess from share details.
    try { const got = r.read(doc, url, media); return got === KEEP ? KEEP : got ? { ...got, by: r.name } : null; } catch (e) { return KEEP; }
  }
  const got = general(doc, url);
  return got && { ...got, by: "page details" };
}

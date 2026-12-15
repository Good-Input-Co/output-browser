// Output Browser: what is playing, read off the page, for sites that don't
// say it themselves (the desktop's media controls then show only the site's
// name). Each site's reader is on its own below, so when a site changes its
// page only that reader needs fixing. A reader gets the page and the playing
// media element and returns { title, artist, album, art } or null; any part
// may be missing. The general reader runs on sites with no reader of their
// own.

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
// The nearest image with a name around the playing video: the title art a
// site puts over its trailers and previews.
const titleArtNear = (media, test) => {
  for (let el = media?.parentElement, i = 0; el && i < 10; el = el.parentElement, i++) {
    const img = [...el.querySelectorAll("img[alt]")].find(im => im.alt.trim() && test(im));
    if (img) return img;
  }
  return null;
};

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
      // Trailers on the home page and previews: the title art over them.
      const art = titleArtNear(media, im => /title|logo|boxart/i.test(im.className + " " + (im.parentElement?.className || "")));
      if (art) return { title: art.alt.trim(), artist: "Netflix", art: src(art) };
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
    try { const got = r.read(doc, url, media); return got ? { ...got, by: r.name } : null; } catch (e) { return null; }
  }
  const got = general(doc, url);
  return got && { ...got, by: "page details" };
}

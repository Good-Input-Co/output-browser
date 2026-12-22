// Media fill-in check: drives Output's real media reader and filler
// (profile/chrome/obmedia-*.sys.mjs) through a Netflix visit on a stand-in
// page, and reads what the desktop would be told. The home page's trailer
// and the preview under the pointer stay unnamed, so the desktop can leave
// them out; a show started from the home page is named, keeps its name while
// the player hides its title, and coming back to the home page gives the name
// back.
//   node tests/media-fill.mjs
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

const chrome = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../profile/chrome");
// Firefox's addresses for the two files, and stand-ins for what Firefox gives.
const stubs = {
  "resource://outputbrowser/obmedia-readers.sys.mjs": pathToFileURL(path.join(chrome, "obmedia-readers.sys.mjs")).href,
  "resource://gre/modules/Timer.sys.mjs": "data:text/javascript,export const setTimeout=()=>0, clearTimeout=()=>{};",
};
register("data:text/javascript," + encodeURIComponent(`
  const stubs = ${JSON.stringify(stubs)};
  export async function resolve(spec, ctx, next) {
    return stubs[spec] ? { url: stubs[spec], shortCircuit: true } : next(spec, ctx);
  }`));

globalThis.JSWindowActorChild = class {};
globalThis.Services = { prefs: { getBoolPref: (n, d) => d } };
globalThis.Cu = { cloneInto: v => v };
const { OBMediaChild } = await import(pathToFileURL(path.join(chrome, "obmedia-child.sys.mjs")).href);

// A stand-in page: an address, and whether the player's title block shows.
class Page {
  constructor() { this.href = ""; this.titleBlock = null; }
  querySelector(sel) {
    if (sel === '[data-uia="video-title"]') return this.titleBlock;
    return null;
  }
}
const page = new Page();
const doc = { get location() { return { href: page.href }; }, querySelector: s => page.querySelector(s), title: "" };
const win = { navigator: { mediaSession: { metadata: null } }, MediaMetadata: class { constructor(d) { Object.assign(this, d); } } };
const child = new OBMediaChild();
child.sendAsyncMessage = () => {};
Object.defineProperty(child, "contentWindow", { get: () => win });
Object.defineProperty(child, "document", { get: () => doc });
// The home page puts the title's art over its trailers and previews.
const art = { alt: "Arcane", className: "title-logo", parentElement: { className: "" }, getAttribute: () => null, src: "https://x/arcane.png" };
const row = { querySelectorAll: s => s === "img[alt]" ? [art] : [], parentElement: null };
const video = { localName: "video", paused: false, ended: false, parentElement: row };
const block = (show, number, episode) => ({
  querySelector: s => s === "h4" ? { textContent: show } : null,
  firstElementChild: { textContent: show },
  querySelectorAll: () => [number, episode].map(t => ({ textContent: t })),
});

let failed = 0;
const told = () => win.navigator.mediaSession.metadata;
const check = (what, ok) => { console.log((ok ? "PASS " : "FAIL ") + what); if (!ok) failed = 1; };
const play = () => child.handleEvent({ type: "play", target: video });

// 1. The home page's trailer starts by itself.
page.href = "https://www.netflix.com/browse";
play();
check("home-page trailer: nothing named, the desktop sees only the page", told() === null);
// 2. A preview under the pointer.
play();
check("hover preview: nothing named", told() === null);
// 3. A show started from the home page: the address becomes the player's.
page.href = "https://www.netflix.com/watch/81234567?trackId=1";
play();
check("show just started, title not on the page yet: nothing named, nothing guessed", told() === null);
page.titleBlock = block("Arcane", "S2:E3", "Finally Got the Name Right");
child.look("still playing");
check("show: named with its episode and show",
  told()?.title === "Finally Got the Name Right" && told()?.artist === "Arcane" && told()?.album === "S2:E3");
// 4. The player hides its title block between moments.
page.titleBlock = null;
child.look("still playing");
check("player's title hidden: the show keeps its name", told()?.artist === "Arcane");
// 5. Back to the home page; its trailer plays again.
page.href = "https://www.netflix.com/browse";
play();
check("back on the home page: the show's name is taken back", told() === null);
// 6. A page that names what plays itself is left alone.
win.navigator.mediaSession.metadata = { title: "Own", artist: "Site", album: "", artwork: [] };
play();
check("a page's own name is left as it is", told()?.title === "Own");

process.exit(failed);

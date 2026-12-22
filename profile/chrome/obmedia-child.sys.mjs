// Output Browser: when a page plays sound or video but doesn't tell the
// desktop what it is (navigator.mediaSession.metadata left empty), Output
// reads it off the page (obmedia-readers.sys.mjs) and fills it in, so the
// desktop's media controls show the show, episode and picture, not just the
// site's name. A page that says it itself is left alone, and if it starts
// saying it later, its own wins. Off with outputbrowser.media.fillIn.
import { readPlaying, KEEP } from "resource://outputbrowser/obmedia-readers.sys.mjs";
import { setTimeout, clearTimeout } from "resource://gre/modules/Timer.sys.mjs";

export class OBMediaChild extends JSWindowActorChild {
  handleEvent(e) {
    if (!Services.prefs.getBoolPref("outputbrowser.media.fillIn", true)) return;
    const media = e.target;
    if (!media || !(media.localName === "video" || media.localName === "audio")) return;
    if (e.type === "play" || e.type === "playing") { this.media = media; this.look("started"); }
    else if (e.type === "pause" || e.type === "ended") { clearTimeout(this.timer); this.timer = 0; }
  }

  // Read now, and again every few seconds while it plays: the next episode,
  // or a player that shows its title only after a moment.
  look(why) {
    clearTimeout(this.timer);
    this.timer = 0;
    try { this.fill(why); } catch (err) { this.say("could not read the page: " + err); }
    const m = this.media;
    if (m && !m.paused && !m.ended) this.timer = setTimeout(() => this.look("still playing"), 4000);
  }

  fill(why) {
    const win = this.contentWindow, doc = this.document;
    const session = win?.navigator?.mediaSession;
    if (!session || !win.MediaMetadata) return;
    if (doc.location.href !== this.page) { this.page = doc.location.href; this.last = ""; }
    const now = session.metadata;
    // The page set its own (not ours, and saying more than a title): leave it.
    if (now && now !== this.mine && (now.artist || now.album || now.artwork?.length)) {
      if (this.told !== "page") { this.told = "page"; this.say("the page names what's playing itself; left as it is"); }
      return;
    }
    const got = readPlaying(doc, this.media);
    if (got === KEEP) return;
    if (!got || !got.title) {
      // Nothing to name here (back from the player to the home page, say):
      // what we named before no longer stands, so the browser's own default
      // comes back rather than the last show's name.
      if (now && now === this.mine) { session.metadata = null; this.say(`cleared (${why}): nothing named here`); }
      this.mine = null; this.last = "";
      return;
    }
    const key = [got.title, got.artist, got.album, got.art].join("\u0001");
    if (key === this.last && now === this.mine) return;
    const data = { title: got.title, artist: got.artist || "", album: got.album || "" };
    if (got.art) data.artwork = [{ src: got.art }];
    this.mine = new win.MediaMetadata(Cu.cloneInto(data, win, { cloneFunctions: false }));
    session.metadata = this.mine;
    this.last = key;
    this.told = "ours";
    this.say(`filled in (${why}, by ${got.by}): "${data.title}"` + (data.artist ? ` / ${data.artist}` : "") + (data.album ? ` / ${data.album}` : "") + (got.art ? ", with a picture" : ", no picture"));
  }

  say(m) { try { this.sendAsyncMessage("OBMedia:log", { m }); } catch (e) {} }
  didDestroy() { clearTimeout(this.timer); }
}

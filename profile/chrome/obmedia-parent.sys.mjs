// Output Browser: passes the media reader's notes to Output's log.
export class OBMediaParent extends JSWindowActorParent {
  receiveMessage(msg) {
    if (msg.name === "OBMedia:log") console.log("[output-browser] media: " + String(msg.data?.m || "").slice(0, 300));
  }
}

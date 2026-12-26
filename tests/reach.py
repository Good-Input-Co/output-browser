#!/usr/bin/env python3
"""Checks, in a running Firefox, that every part of it Output calls by name is there.

Firefox drops or renames its own calls between releases, and the button that
used one then does nothing. Start Output with --marionette and
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1, then:
    tests/reach.py
With --close it then closes Output, slowly: eight seconds, longer than Firefox
waits for a profile that is still in use.
"""
import json
import pathlib
import re
import socket
import sys
import time

here = pathlib.Path(__file__).resolve().parent.parent
# Firefox's own names in a browser window, beside every module's.
WINDOW = """Services gBrowser gURLBar gUnifiedExtensions gInitialPages SessionStore SidebarController TabContextMenu
BrowserCommands BrowserAddonUI BrowserWindowTracker CustomizableUI DownloadsCommon FullZoom ZoomManager PanelUI PrintUtils
FullPageTranslationsPanel ChromeUtils IOUtils PathUtils""".split()
# Names Output holds under another one, or has two of: one of each line must be there.
EITHER = """Services.logins.modifyLoginAsync Services.logins.modifyLogin
Services.logins.removeLoginAsync Services.logins.removeLogin
Services.logins.removeAllUserFacingLoginsAsync Services.logins.removeAllUserFacingLogins
TranslationsUtils.deleteAllLanguageFiles TranslationsParent.deleteAllLanguageFiles
SearchService.getVisibleEngines Services.search.getVisibleEngines
gBrowser.moveTabToExistingGroup gBrowser.moveTabToGroup
gBrowser.constructor.closingTabsEnum gBrowser.closingTabsEnum
Services.locale.acceptLanguages
SiteDataManager.getTotalUsage
SiteDataManager.remove
SiteDataManager.removeAll
TranslationsParent.getSupportedLanguages
TranslationsParent.getLanguageList
TranslationsParent.hasAllFilesForLanguage
TranslationsParent.getLanguageSize
TranslationsParent.downloadLanguageFiles
TranslationsParent.deleteLanguageFiles
TranslationsParent.downloadAllFiles
TranslationsParent.addLangTagToPref
TranslationsParent.removeLangTagFromPref
TranslationsParent.setNeverTranslateSiteByOrigin
LoginHelper.requestReauth
LoginCSVImport.importFromCSV
LoginExport.exportAsCSV
ProfileKekPassword.update""".splitlines()
# Used only where they are there, with another way beside them in the code.
OPTIONAL = {"Services.search", "gBrowser.closingTabsEnum", "gBrowser.moveTabToGroup", "gBrowser.moveTabsToGroup",
            "ExtensionParent.apiManager.global.browserActionFor", "MigrationUtils.MIGRATION_ENTRYPOINTS.BOOKMARKS_MANAGER"}

modules, files = set(), {}
for file in sorted((here / "profile" / "chrome").iterdir()):
    if file.suffix in (".js", ".mjs"):
        files[file.name] = re.sub(r"(^|\s)//[^\n]*", " ", file.read_text(encoding="utf-8"))
        modules |= set(re.findall(r"(?:resource://(?!outputbrowser)[\w-]+/|resource:///|moz-src:///|chrome://global/)[\w./-]+\.mjs", files[file.name]))
exports = {re.sub(r"(\.sys)?\.mjs$", "", m.rsplit("/", 1)[-1]) for m in modules}
called = {}
name = re.compile(r"(?<![\w.$\"'/])(" + "|".join(sorted(set(WINDOW) | exports)) + r")((?:\??\.[A-Za-z]\w*)+)")
for file, text in files.items():
    for root, rest in name.findall(text):
        if not rest.startswith((".sys.", ".mjs", ".js")):
            called.setdefault((root + rest).replace("?", ""), file)


class Firefox:
    """The few words of Marionette this needs."""

    def __init__(self):
        for _ in range(90):
            try:
                self.wire = socket.create_connection(("127.0.0.1", 2828), timeout=60)
                break
            except OSError:
                time.sleep(0.5)
        else:
            sys.exit("reach: Output never answered")
        self.reader, self.count = self.wire.makefile("rb"), 0
        self.read()

    def read(self):
        size = b""
        while (byte := self.reader.read(1)) != b":":
            if not byte:
                sys.exit("reach: Output closed")
            size += byte
        return json.loads(self.reader.read(int(size)))

    def ask(self, command, **arguments):
        self.count += 1
        body = json.dumps([0, self.count, command, arguments]).encode()
        self.wire.sendall(str(len(body)).encode() + b":" + body)
        _, _, error, answer = self.read()
        if error:
            sys.exit("reach: " + error["message"])
        return answer


SCRIPT = """
const [modules, called, either] = arguments, part = {}, missing = [];
for (const url of modules) try { Object.assign(part, ChromeUtils.importESModule(url)); } catch (e) {}
const there = path => {
  const [root, ...names] = path.split(".");
  let at = part[root];
  if (at === undefined) try { at = window[root]; } catch (e) {}
  if (at === undefined) try { at = window.eval(root); } catch (e) {}
  if (at === undefined) return false;
  for (const one of names) {
    if (at === null || at === undefined) return true;
    let next;
    try { next = at[one]; } catch (e) { return true; }
    if (next === undefined && !(Object(at) === at && one in at)) return false;
    at = next;
  }
  return true;
};
return [called.filter(path => !there(path)), either.filter(line => !line.split(" ").some(there))];
"""
firefox = Firefox()
firefox.ask("WebDriver:NewSession")
firefox.ask("Marionette:SetContext", value="chrome")
time.sleep(5)
gone, neither = firefox.ask("WebDriver:ExecuteScript", script=SCRIPT, args=[sorted(modules), sorted(called), EITHER])["value"]
gone = [path for path in gone if path not in OPTIONAL and not path.split(".")[1].startswith(("ob", "__ob"))]
for path in gone:
    print(f"reach: this Firefox has no {path}, which {called[path]} calls")
for line in neither:
    print("reach: this Firefox has none of " + line)
if not gone and not neither:
    print(f"reach: all {len(called) + len(EITHER)} parts of Firefox that Output calls are there")
late = False
if "--close" in sys.argv:
    # The mark of a closing Output has to be gone while one runs.
    late = firefox.ask("WebDriver:ExecuteScript", args=[], script="""
const mark = Services.dirsvc.get("ProfD", Ci.nsIFile);
mark.append("ob-closing");
const late = mark.exists();
const { AsyncShutdown } = ChromeUtils.importESModule("resource://gre/modules/AsyncShutdown.sys.mjs");
const { setTimeout: later } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");
AsyncShutdown.profileBeforeChange.addBlocker("Output's start-up check", () => new Promise(done => later(done, 8000)));
later(() => Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit), 200);
return late;
""")["value"]
    if late:
        print("reach: a running Output still says it is closing")
sys.exit(1 if gone or neither or late else 0)

#!/usr/bin/env bash
# Checks the browser's files before an install: every script parses, the
# shell scripts parse, the start page's script parses, and no public text
# names a person.
set -euo pipefail
cd "$(dirname "$0")"
fail=0
for f in profile/chrome/*.js profile/chrome/*.mjs profile/user.js autoconfig/config-prefs.js; do
  node --check "$f" || { echo "FAIL: $f"; fail=1; }
done
# config.js: Firefox skips its first line.
tail -n +2 autoconfig/config.js > /tmp/ob-config-check.js && node --check /tmp/ob-config-check.js || { echo "FAIL: autoconfig/config.js"; fail=1; }
# The start page's inline scripts.
python3 - <<'PY' || fail=1
import re, subprocess, sys, tempfile
bad = 0
for page in ("start.html", "saved.html"):
  html = open("profile/chrome/" + page, encoding="utf-8").read()
  for i, js in enumerate(re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as t:
        t.write(js)
    if subprocess.run(["node", "--check", t.name]).returncode:
        print("FAIL:", page, "script", i); bad = 1
sys.exit(bad)
PY
for f in install.sh uninstall.sh verify.sh gecko/install.sh build/build.sh installer/build.sh installer/AppRun tests/startup.sh tests/install.sh tests/firefox-fetch.sh tests/workspace-helper.sh; do bash -n "$f" || { echo "FAIL: $f"; fail=1; }; done
# user.js is read again at every start, so a setting Output's Settings can
# change must not be in it, or the person's choice goes back at each start.
python3 - <<'PY' || { echo "FAIL: profile/user.js sets a pref that Settings changes; make it a defaultPref in autoconfig/config.js"; fail=1; }
import re, sys
u = set(re.findall(r'user_pref\("([^"]+)"', open("profile/user.js").read()))
s = "".join(open("profile/chrome/" + f).read() for f in ("settings.js", "settings-pages.js"))
both = sorted(u & set(re.findall(r'"([a-z][\w-]*(?:\.[\w-]+)+)"', s)))
for n in both: print("  " + n)
sys.exit(1 if both else 0)
PY
# What the desktop's media controls are told on a Netflix visit.
node tests/media-fill.mjs >/dev/null || { node tests/media-fill.mjs | grep FAIL; echo "FAIL: tests/media-fill.mjs"; fail=1; }
python3 -c "import ast,sys; ast.parse(open(sys.argv[1]).read())" helper/workspace-helper.py || { echo "FAIL: helper/workspace-helper.py"; fail=1; }
# The log names no page, site, file, group or Space. A log line can run over
# several lines of the file.
python3 - profile/chrome/*.js profile/chrome/*.mjs <<'PY' || { echo "FAIL: a log line may name what someone has open"; fail=1; }
import re, sys
bad = 0
for path in sys.argv[1:]:
    text = open(path).read()
    for call in re.finditer(r"(?:\b(?:log|say)|console\.\w+)\([^;]*;", text):
        if re.search(r"\.label\b|\.title\b|currentURI|\bspec\b|\borigin\b|\.url\b|\bhost\(|JSON\.stringify\(", call.group()):
            print("%s:%d: %s" % (path, text.count("\n", 0, call.start()) + 1, " ".join(call.group().split())[:160])); bad = 1
sys.exit(bad)
PY
# Public text: no attribution to a person by name or initial.
# Also no "(J, 14 Dec)" notes and no links to private design chats.
PERSON="\bJ's\b|\bJ (said|asked|approved|wants|picked)\b|\(J[,;)]"
if git grep -nE "$PERSON" -- . ':!verify.sh' >/dev/null; then
  git grep -nE "$PERSON" -- . ':!verify.sh'; echo "FAIL: public text names a person"; fail=1
fi
if git grep -nE 'claude\.ai/(artifact|code|chat)' -- . ':!verify.sh' >/dev/null; then
  git grep -nE 'claude\.ai/(artifact|code|chat)' -- . ':!verify.sh'; echo "FAIL: public text links a private design page"; fail=1
fi
grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$' VERSION || { echo "FAIL: VERSION is not x.y.z"; fail=1; }
[ "$fail" = 0 ] && echo "verify: all checks passed"
exit $fail

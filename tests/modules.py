#!/usr/bin/env python3
"""Checks that this Firefox has every module of its own that Output asks for.

A module Firefox moved is a button that does nothing: each file of Output's
must name at least one address that exists for every module it loads.
    tests/modules.py /path/to/firefox-folder
"""
import pathlib
import re
import sys

firefox = pathlib.Path(sys.argv[1])
here = pathlib.Path(__file__).resolve().parent.parent
# The files in an omni.ja are listed by name, uncompressed.
held = (firefox / "omni.ja").read_bytes() + (firefox / "browser" / "omni.ja").read_bytes()
address = re.compile(r"(moz-src:///|resource:///|resource://(?:gre|services-sync|autofill)/)([\w./-]+\.sys\.mjs)")
folder = {
    "moz-src:///": "moz-src/",
    "resource://services-sync/": "modules/services-sync/",
    "resource://autofill/": "chrome/toolkit/res/autofill/",
}
missing = []
for file in sorted((here / "profile" / "chrome").iterdir()):
    if file.suffix not in (".js", ".mjs"):
        continue
    found = {}
    for scheme, path in address.findall(file.read_text(encoding="utf-8")):
        name = path.rsplit("/", 1)[-1]
        there = (folder.get(scheme, "") + path).encode() in held
        found[name] = found.get(name, False) or there
    missing += [f"{file.name}: {name}" for name, there in found.items() if not there]
for line in missing:
    print("modules: this Firefox has no " + line.split(": ")[1] + " where " + line.split(": ")[0] + " looks for it")
if not missing:
    print("modules: every module Output asks for is in this Firefox")
sys.exit(1 if missing else 0)

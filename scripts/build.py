#!/usr/bin/env python3
"""Builds index.html from index.template.html and prompt.txt.

Run it after changing the page or the prompt:  python3 scripts/build.py
"""
import hashlib
import html
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORIGIN = "https://bre.graymatterdigitalsolutions.com"

template = (ROOT / "index.template.html").read_text()
prompt = (ROOT / "prompt.txt").read_text().strip()
digest = hashlib.sha256()
for name in ("assets/site.css", "assets/site.js"):
    digest.update((ROOT / name).read_bytes())

page = (template
        .replace("{{PROMPT}}", html.escape(prompt, quote=False))
        .replace("{{ORIGIN}}", ORIGIN)
        .replace("{{VERSION}}", digest.hexdigest()[:10]))
assert "{{" not in page, "a placeholder was left unfilled"
(ROOT / "index.html").write_text(page)
print("index.html written,", len(page), "characters")

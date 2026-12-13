#!/usr/bin/env python3
"""Check the static site: every local link and asset exists, every image has alt
text, every page has a title, description and one h1, and ids are unique.

Run from the repository root:  python3 tools/check_site.py
Standard library only. Exits non-zero if anything is wrong.
"""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys

ROOT = Path(__file__).resolve().parent.parent
PAGES = sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids, self.imgs_no_alt = [], [], []
        self.h1 = 0
        self.title = self.desc = False
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        for key in ("href", "src"):
            if a.get(key):
                self.refs.append(a[key])
        if a.get("srcset"):
            self.refs += [part.strip().split()[0] for part in a["srcset"].split(",")]
        if tag == "img" and "alt" not in a:
            self.imgs_no_alt.append(a.get("src"))
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta" and a.get("name") == "description" and a.get("content"):
            self.desc = True

    def handle_data(self, data):
        if self._in_title and data.strip():
            self.title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False


def target(page: Path, ref: str):
    parts = urlsplit(ref)
    if parts.scheme or parts.netloc or ref.startswith(("#", "mailto:", "tel:")):
        return None, parts.fragment
    path = unquote(parts.path)
    base = ROOT if path.startswith("/") else page.parent
    t = (base / path.lstrip("/")).resolve()
    if t.is_dir() or path.endswith("/") or path == "":
        t = (t if path else page.parent) / "index.html" if path else page
    return t, parts.fragment


problems = []
parsed = {}
for page in PAGES:
    p = Page()
    p.feed(page.read_text(encoding="utf-8"))
    parsed[page.resolve()] = p

for page in PAGES:
    p = parsed[page.resolve()]
    rel = page.relative_to(ROOT)
    if not p.title:
        problems.append(f"{rel}: no <title>")
    if not p.desc and page.name != "404.html":
        problems.append(f"{rel}: no meta description")
    if p.h1 != 1:
        problems.append(f"{rel}: {p.h1} <h1> elements (want 1)")
    dupes = {i for i in p.ids if p.ids.count(i) > 1}
    if dupes:
        problems.append(f"{rel}: duplicate ids {sorted(dupes)}")
    for src in p.imgs_no_alt:
        problems.append(f"{rel}: <img src={src}> has no alt attribute")
    for ref in p.refs:
        t, frag = target(page, ref)
        if ref.startswith("#"):
            t = page.resolve()
        if t is None:
            continue
        if not t.exists():
            problems.append(f"{rel}: broken link {ref}")
        elif frag and t.suffix == ".html" and frag not in parsed.get(t, Page()).ids:
            problems.append(f"{rel}: {ref} points at a missing #{frag}")

print(f"Checked {len(PAGES)} pages.")
for line in problems:
    print("  " + line)
sys.exit(1 if problems else 0)

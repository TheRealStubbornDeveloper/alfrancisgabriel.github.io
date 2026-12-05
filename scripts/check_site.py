#!/usr/bin/env python3
"""Offline checks for the static portfolio.

Verifies internal links, fragments, images, GitHub/social URLs, unique IDs,
and required metadata. No third-party packages.
"""

from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://stubborndeveloper.top/"
SKIP_SCHEMES = ("http:", "https:", "mailto:", "tel:", "data:", "javascript:")
GH_BLOB = re.compile(
    r"^https://github\.com/TheRealStubbornDeveloper/alfrancisgabriel\.github\.io/blob/[^/]+/(?P<path>[^#]+)"
)


class Page(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.duplicate_ids: set[str] = set()
        self.refs: list[tuple[str, str]] = []
        self.metas: dict[str, str] = {}
        self.links: dict[str, str] = {}
        self.head_titles = 0
        self._in_head = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = {key: (value or "") for key, value in attrs}
        if tag == "head":
            self._in_head = True
        if tag == "title" and self._in_head:
            self.head_titles += 1
        if data.get("id"):
            if data["id"] in self.ids:
                self.duplicate_ids.add(data["id"])
            self.ids.add(data["id"])
        if tag == "meta":
            key = data.get("name") or data.get("property")
            if key and data.get("content"):
                self.metas[key.lower()] = data["content"]
        if tag == "link" and data.get("rel"):
            self.links[data["rel"].lower()] = data.get("href", "")
        for attr in ("href", "src", "srcset"):
            if data.get(attr):
                self.refs.append((attr, data[attr]))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag: str) -> None:
        if tag == "head":
            self._in_head = False


def parse(path: Path) -> Page:
    page = Page()
    page.feed(path.read_text(encoding="utf-8", errors="replace"))
    return page


def targets(ref: str) -> list[str]:
    if "," not in ref:
        return [ref]
    return [part.strip().split()[0] for part in ref.split(",") if part.strip()]


def check_local(
    base: Path,
    target: str,
    ids: dict[Path, set[str]],
    errors: list[str],
    label: str,
    root_relative: bool = False,
) -> None:
    split = urlsplit(target)
    path = unquote(split.path)
    if not path:
        return
    candidate = (ROOT / path.lstrip("/")).resolve() if root_relative else (base.parent / path).resolve()
    if not candidate.exists():
        errors.append(f"{label}: missing target '{target}'")
        return
    if candidate.is_dir():
        candidate = candidate / "index.html"
        if not candidate.exists():
            errors.append(f"{label}: directory in '{target}' has no index.html")
            return
    if split.fragment:
        if re.fullmatch(r"L\d+(?:-L\d+)?", split.fragment):
            lines = len(candidate.read_text(encoding="utf-8", errors="replace").splitlines())
            numbers = [int(value[1:]) for value in split.fragment.split("-")]
            if numbers[0] < 1 or max(numbers) > lines or (len(numbers) == 2 and numbers[0] > numbers[1]):
                errors.append(f"{label}: line anchor '{split.fragment}' out of range for '{target}' ({lines} lines)")
            return
        page_ids = ids.get(candidate)
        if page_ids is None:
            page_ids = parse(candidate).ids
            ids[candidate] = page_ids
        if split.fragment not in page_ids:
            errors.append(f"{label}: fragment '{split.fragment}' not found in '{target}'")


def check_ref(base: Path, attr: str, ref: str, ids: dict[Path, set[str]], errors: list[str]) -> None:
    label = str(base.relative_to(ROOT))
    for target in targets(ref):
        if not target:
            errors.append(f"{label}: empty {attr}")
            continue
        if target.startswith("#"):
            if attr == "href" and target[1:] and target[1:] not in ids[base]:
                errors.append(f"{label}: fragment '{target}' has no matching id")
            if target == "#":
                errors.append(f"{label}: empty fragment link '#'")
            continue
        if GH_BLOB.match(target) or target.startswith(SITE) or "//" in target[:8]:
            check_url(target, ids, errors, label)
            continue
        if target.startswith(SKIP_SCHEMES):
            continue
        check_local(base, target, ids, errors, label)


def check_url(url: str, ids: dict[Path, set[str]], errors: list[str], label: str) -> None:
    match = GH_BLOB.match(url)
    if match:
        target = match.group("path")
        fragment = urlsplit(url).fragment
        check_local(ROOT / "index.html", target + (f"#{fragment}" if fragment else ""), ids, errors, label, root_relative=True)
        return
    if url.startswith(SITE):
        rest = url[len(SITE):]
        check_local(ROOT / "index.html", rest, ids, errors, label, root_relative=True)
        return
    if url.startswith("//"):
        return
    # External URLs in another repository or service are not checked offline.


def main() -> int:
    errors: list[str] = []
    pages = [page for page in sorted(ROOT.rglob("*.html")) if ".git" not in page.parts]
    if not pages:
        print("FAILED: no HTML files found")
        return 1

    parsed = {page: parse(page) for page in pages}
    ids = {page: data.ids for page, data in parsed.items()}

    for page, data in parsed.items():
        label = str(page.relative_to(ROOT))
        for duplicate in sorted(data.duplicate_ids):
            errors.append(f"{label}: duplicate id '{duplicate}'")
        for attr, ref in data.refs:
            check_ref(page, attr, ref, ids, errors)

    home = ROOT / "index.html"
    meta = parsed[home].metas
    for key in (
        "description",
        "og:title",
        "og:description",
        "og:image",
        "og:image:type",
        "og:image:width",
        "og:image:height",
        "og:image:alt",
        "twitter:card",
        "twitter:image",
        "twitter:image:alt",
    ):
        if key not in meta:
            errors.append(f"index.html: missing meta '{key}'")
    if parsed[home].head_titles != 1:
        errors.append(f"index.html: expected one <title> in <head>, found {parsed[home].head_titles}")
    canonical = parsed[home].links.get("canonical", "")
    if canonical != SITE:
        errors.append("index.html: canonical link does not match the site URL")
    for key in ("og:image", "twitter:image"):
        if key in meta:
            check_url(meta[key], ids, errors, f"index.html ({key})")

    for name in ("CAPABILITY-MAP.md", "DECISIONS.md", "DATA-CONTRACT.md", "STANDARDS.md"):
        if not (ROOT / "docs" / name).is_file():
            errors.append(f"docs/{name}: missing required document")
    if not (ROOT / "scripts" / "make_og_image.py").is_file():
        errors.append("scripts/make_og_image.py: missing OG card generator")

    if errors:
        print(f"FAILED: {len(errors)} issue(s)")
        for error in errors:
            print(f"  - {error}")
        return 1

    print(f"OK: checked {len(pages)} HTML files, links, IDs, and metadata")
    return 0


if __name__ == "__main__":
    sys.exit(main())

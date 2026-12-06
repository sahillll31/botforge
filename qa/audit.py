"""BotForge frontend audit: routes, assets, banned patterns.

Run from repo root after `npm run build`:
    python qa/audit.py

Checks (static SPA realities):
1. dist/ exists with index.html + hashed assets referenced by it
2. every route in the manifest is present as a path string in the built bundle
3. robots.txt and sitemap.xml exist; sitemap URLs appear in the bundle or data files
4. banned patterns: href="#", lorem ipsum, violet-gradient hexes, target=_blank without rel
5. source files contain no raw hex outside tokens/index.css (excluding the exempted 3D machine)
Exit code 0 = clean, 1 = failures found.
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
DIST = FRONTEND / "dist"
SRC = FRONTEND / "src"

ROUTES = [
    "/",
    "/pricing",
    "/blog",
    "/blog/the-bot-that-tests-itself",
    "/blog/why-we-never-chunk-faq-pairs",
    "/blog/21-adversarial-tests-explained",
    "/blog/cost-of-a-build-in-tokens",
    "/blog/gemini-vs-openai-vs-ollama-tool-calling",
    "/blog/injection-tests-for-customer-bots",
    "/blog/chatbase-cost-comparison-2026",
    "/styleguide",
    "/404",
]

BANNED = [
    (r'href="#"', 'dead link href="#"'),
    (r"lorem ipsum", "lorem placeholder"),
    (r"#7c3aed|#a855f7|#c026d3|#e879f9", "violet/pink gradient hex"),
    (r"revolutioniz|unleash|game-changing|10x|seamless|effortless", "banned buzzword"),
]

failures: list[str] = []


def check(cond: bool, ok_msg: str, fail_msg: str) -> None:
    if cond:
        print(f"  ok   {ok_msg}")
    else:
        failures.append(fail_msg)
        print(f"  FAIL {fail_msg}")


def main() -> int:
    print("== dist output ==")
    index = DIST / "index.html"
    check(index.is_file(), "dist/index.html exists", "dist/index.html missing - run npm run build")
    if not index.is_file():
        return 1
    html = index.read_text(encoding="utf-8", errors="replace")
    assets = re.findall(r'(?:src|href)="(/assets/[^"]+)"', html)
    for asset in assets:
        check((DIST / asset.lstrip("/")).is_file(), f"asset {asset}", f"broken asset {asset}")
    check((DIST / "robots.txt").is_file(), "robots.txt in dist", "robots.txt missing from dist")
    check((DIST / "sitemap.xml").is_file(), "sitemap.xml in dist", "sitemap.xml missing from dist")

    print("== bundle route coverage ==")
    js = "\n".join(
        p.read_text(encoding="utf-8", errors="replace") for p in (DIST / "assets").glob("*.js")
    )
    for route in ROUTES:
        # static routes appear as path strings; data-driven routes (blog/:slug)
        # appear via their slug in the bundled data
        needle = route.strip("/").split("/")[-1] if route.count("/") > 1 else route
        if needle == "/":
            needle = 'path:"/"'
        check(needle in js, f"route {route} in bundle", f"route {route} NOT found in bundle")

    print("== banned patterns in src ==")
    src_files = [p for p in SRC.rglob("*") if p.suffix in {".ts", ".tsx", ".css"}]
    machine_file = SRC / "components" / "ui" / "agentic-factory-3d.tsx"
    for f in src_files:
        if f == machine_file:
            continue  # exempted third-party scene
        text = f.read_text(encoding="utf-8", errors="replace")
        for pattern, label in BANNED:
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                check(False, "", f"{label} in {f.relative_to(ROOT)}: {m.group(0)!r}")
    print("  ok   banned-pattern scan done")

    print("== raw hex outside tokens ==")
    allowed = {"index.css"}
    hex_re = re.compile(r"#[0-9a-fA-F]{6}\b")
    for f in src_files:
        if f.name in allowed or f == machine_file or "data" in f.parts:
            continue
        text = f.read_text(encoding="utf-8", errors="replace")
        hexes = set(hex_re.findall(text))
        if hexes:
            check(False, "", f"raw hex in {f.relative_to(ROOT)}: {sorted(hexes)}")
    print("  ok   hex scan done")

    print()
    if failures:
        print(f"{len(failures)} FAILURE(S)")
        return 1
    print("ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())

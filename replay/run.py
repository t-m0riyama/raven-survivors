"""Check that a refactoring changed nothing: replay/run.py old.html [new.html]

Plays the same battles and menus on both pages with a fixed clock and fixed random
numbers, and compares canvas calls, sounds, page elements, the stored save and the
battle state. "same" says nothing about code that no battle reaches: list that with
--coverage and check the functions you changed. Key and touch handlers are left to
test_ui.py. Any intended change to the game shows up too, so CI does not run this.

  git show $(git merge-base HEAD origin/main):index.html > /tmp/old.html
  python3 build.py
  uv run --no-project --with playwright python replay/run.py /tmp/old.html
  uv run --no-project --with playwright python replay/run.py index.html --coverage
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

PHONE, WIDE = (390, 844), (844, 390)
# name: hero, battlefield, difficulty, seconds, kills to reach, extras
CASES = {
    "raven": dict(hero=0, kind=0, moon=0, kills=1500, keys=True),
    "wolf, hardest": dict(hero=1, kind=0, moon=2, kills=1500, size=WIDE),
    "morglan, blood moon": dict(hero=2, kind=0, moon=1, kills=1500),
    "corridor": dict(hero=0, kind=1, moon=0, seconds=330, kills=2500),
    "corridor, all blessings": dict(hero=2, kind=1, moon=1, seconds=330, kills=2000, all=True, size=WIDE),
    "boss rush, wolf": dict(hero=1, kind=2, moon=0, kills=3),
    "boss rush, morglan": dict(hero=2, kind=2, moon=2, kills=1),
    "boss rush, all blessings": dict(hero=0, kind=2, moon=1, kills=3, all=True),
    "no healing": dict(hero=0, kind=3, moon=0, seconds=100, kills=300, all=True, soul=2),
    "no awakening": dict(hero=1, kind=4, moon=0, seconds=100, kills=200),
    "one hit point": dict(hero=2, kind=5, moon=0, seconds=100, kills=200),
    "war, raven": dict(hero=0, kind=6, moon=0, kills=800),
    "war, wolf": dict(hero=1, kind=6, moon=1, kills=300, size=WIDE, all=True),
    "war, morglan": dict(hero=2, kind=6, moon=0, kills=800),
    "no upgrades": dict(hero=1, kind=0, moon=0, seconds=120, kills=100, weak=True),
    "reduced motion": dict(hero=0, kind=0, moon=1, seconds=100, kills=100, reduced=True, soul=3, uneven=True),
    "slow phone": dict(hero=2, kind=0, moon=0, seconds=100, kills=100, touch=True, soul=4, frames=True),
    "large text": dict(hero=0, kind=0, moon=1, seconds=100, kills=100, large=True, size=(320, 568)),
    "large text, wide": dict(hero=1, kind=2, moon=2, kills=1, large=True, size=(844, 310)),
    "thunder fusion": dict(hero=1, kind=0, moon=0, seconds=100, kills=100, fusion=[1, 3]),
    "eclipse fusion": dict(hero=0, kind=0, moon=0, seconds=100, kills=100, fusion=[2, 4]),
    "every second life": dict(hero=2, kind=0, moon=0, kills=100, all=True, dying=True),
    "standing still": dict(hero=1, kind=0, moon=1, seconds=330, kills=500, still=True, weak=True),
    "standing still, bosses": dict(hero=0, kind=2, moon=0, seconds=240, kills=1, still=True, weak=True),
    "menus": dict(walk=900),
    "menus, wide": dict(walk=900, size=WIDE, seed=7),
}
# Every screen that interrupts a fight must come up in some battle.
SCREENS = {"up", "pact", "merchant", "blessing", "absorb", "reinforce", "pause", "end"}


def play(page_path, name, coverage=False):
    """Return what happened, the trail of hashes and, on request, unreached characters."""
    case = CASES[name]
    width, height = case.get("size", PHONE)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        context = browser.new_context(
            viewport=dict(width=width, height=height),
            has_touch=True,
            is_mobile=case.get("touch", False),
            reduced_motion="reduce" if case.get("reduced") else "no-preference",
        )
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(e.stack or str(e)))
        page.add_init_script(path=Path(__file__).with_name("probe.js"))
        if coverage:
            cdp = context.new_cdp_session(page)
            cdp.send("Profiler.enable")
            cdp.send("Profiler.startPreciseCoverage", dict(callCount=True, detailed=True))
        page.goto(page_path.resolve().as_uri(), timeout=30000)
        try:
            result = page.evaluate("o => replay.play(o)", case)
        except Exception as e:
            sys.exit(f"{name}: {page_path}: {str(e)[:600]}")
        if errors:
            sys.exit(f"{name}: {page_path}: {errors[0]}")
        if result["kills"] < case.get("kills", 0):
            sys.exit(f"{name}: only {result['kills']} kills by {result['at']}; the battle proves too little")
        trail = result.pop("trail")
        unreached = None
        if coverage:
            scripts = cdp.send("Profiler.takePreciseCoverage")["result"]
            functions = next(s for s in scripts if s["url"].startswith("file:"))["functions"]
            unreached = unreached_in(functions)
        browser.close()
    return result, trail, unreached


def unreached_in(functions):
    """Ranges come nested, outer first: a later range overrides the ones around it."""
    size = max(r["endOffset"] for f in functions for r in f["ranges"])
    flags = bytearray(size)
    for r in sorted((r for f in functions for r in f["ranges"]), key=lambda r: (r["startOffset"], -r["endOffset"])):
        a, b = r["startOffset"], r["endOffset"]
        flags[a:b] = (b"\0" if r["count"] else b"\1") * (b - a)
    return flags


def each(job, jobs):
    with ThreadPoolExecutor(8) as pool:
        return list(pool.map(lambda args: job(*args), jobs))


def compare(old, new):
    if old.read_bytes() == new.read_bytes():
        sys.exit("The two pages are the same file. Did you run build.py?")
    results = each(play, [(page, name) for name in CASES for page in (old, new)])
    failed, seen = False, set()
    for i, name in enumerate(CASES):
        (before, trail, _), (after, other, _) = results[2 * i], results[2 * i + 1]
        seen |= before["seen"].keys()
        first = next((pair for pair in zip(trail, other) if pair[0] != pair[1]), None)
        if first is None and len(trail) == len(other) and before == after:
            print(f"same  {name}: {before['kills']} kills, {before['mode']} at {before['at']}")
            continue
        failed = True
        (at, a), (_, b) = first or (trail[-1], other[-1])
        kinds = ", ".join(k for k in a if a[k] != b[k]) or "length"
        print(f"DIFF  {name}: first at {at} ({kinds}); {before} -> {after}")
    if SCREENS - seen:
        sys.exit(f"no battle reached: {', '.join(sorted(SCREENS - seen))}")
    sys.exit(failed)


def report(page):
    flags = None
    for _, _, missed in each(play, [(page, name, True) for name in CASES]):
        flags = missed if flags is None else bytes(a & b for a, b in zip(flags, missed))
    html = page.read_text(encoding="utf-8")
    script = html[html.index("<script>") + len("<script>") :]
    owner, at = "", 0
    for line in script.split("\n"):
        # Offsets count UTF-16 units, so an emoji takes two.
        units = [c for c in line + "\n" for _ in range(1 + (ord(c) > 0xFFFF))]
        span, at = flags[at : at + len(units)], at + len(units)
        if line.strip().startswith("function "):
            owner = line.strip().split("(")[0][9:]
        missed = "".join(c for c, m in zip(units, span) if m).strip()
        if len(missed) > 3:
            print(f"{owner}: {missed[:110]}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--coverage"]
    if not args:
        sys.exit(__doc__)
    pages = [Path(a) for a in args] + [Path(__file__).parents[1] / "index.html"]
    report(pages[0]) if "--coverage" in sys.argv else compare(pages[0], pages[1])

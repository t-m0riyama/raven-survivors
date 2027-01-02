"""Lint the combined script: python3 lint.py (needs Node.js; npx fetches ESLint).

build.py joins every module into one <script>, so names resolve only there. An
undefined name in a rarely drawn branch would otherwise surface during play.
"""
from pathlib import Path
import json
import re
import subprocess
import sys
import tempfile

ESLINT = "eslint@9.39.5"
BROWSER = """Audio AudioContext Image ResizeObserver addEventListener atob devicePixelRatio document
getComputedStyle innerHeight innerWidth localStorage matchMedia navigator performance
requestAnimationFrame window onblur onkeydown onkeyup onresize console""".split()
CONFIG = {
    "languageOptions": {"ecmaVersion": 2024, "sourceType": "script", "globals": {name: "writable" for name in BROWSER}},
    "rules": {
        **{rule: "error" for rule in ("no-undef", "no-const-assign", "no-dupe-keys", "no-unreachable", "no-self-assign")},
        # Of two functions with one name, the later silently wins, whichever files they are in.
        "no-redeclare": ["error", {"builtinGlobals": False}],
        "raven/names": "error",
    },
}

root = Path(__file__).parent
page = (root / "index.html").read_text(encoding="utf-8")
start = page.index("<script>") + len("<script>")
script = page[start : page.index("</script>", start)]
script = re.sub(r"data:\w+/\w+;base64,[\w+/=]+", "data:", script)

# Point at the source file: modules are pasted in whole, so their lines are unique enough.
sources = [p for p in (root / "game.html", *sorted(root.glob("*.js"))) if p.name != "index.html"]


def origin(number):
    line = script.splitlines()[number - 1]
    for path in sources:
        lines = path.read_text(encoding="utf-8").splitlines()
        if line in lines:
            return f"{path.name}:{lines.index(line) + 1}"
    return f"script:{number}"


with tempfile.TemporaryDirectory() as folder:
    work = Path(folder)
    (work / "game.js").write_text(script, encoding="utf-8")
    (work / "names.mjs").write_text((root / "lint_names.mjs").read_text(encoding="utf-8"), encoding="utf-8")
    (work / "eslint.config.mjs").write_text(
        'import names from "./names.mjs";\n'
        "export default [{ plugins: { raven: { rules: { names } } } }, " + json.dumps(CONFIG) + "]"
    )
    run = subprocess.run(["npx", "--yes", ESLINT, "game.js", "-f", "json"], cwd=work, capture_output=True, text=True)
if run.returncode not in (0, 1):
    sys.exit(run.stderr or run.stdout)
messages = json.loads(run.stdout)[0]["messages"]
for m in messages:
    print(f"{origin(m['line'])}: {m['message']} ({m['ruleId']})")
if messages:
    sys.exit(1)
print("lint ok")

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

# Where each line of the script came from, in the order build.py pasted the files.
origins = []
source = (root / "game.html").read_text(encoding="utf-8").split("\n")
first = next(i for i, line in enumerate(source) if "<script>" in line)
last = next(i for i, line in enumerate(source) if "</script>" in line)
for number, line in enumerate(source[first : last + 1], first + 1):
    module = re.fullmatch(r"\s*/\*([A-Z]+)\*/", line)
    if module:
        name = module[1].lower() + ".js"
        count = len((root / name).read_text(encoding="utf-8").split("\n"))
        origins += [f"{name}:{n + 1}" for n in range(count)]
    else:
        origins.append(f"game.html:{number}")
if len(origins) != len(script.split("\n")):
    sys.exit("index.html does not match its sources. Did you run build.py?")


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
    print(f"{origins[m['line'] - 1]}: {m['message']} ({m['ruleId']})")
if messages:
    sys.exit(1)
print("lint ok")

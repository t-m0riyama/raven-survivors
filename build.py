from pathlib import Path
from base64 import b64encode
import json
import re

root = Path(__file__).parent
assets = root / "assets"
STYLES = {"BASE": "base.css", "UI": "ui.css"}  # every other placeholder /*NAME*/ is the script name.js


def embed(path, mime):
    return f"data:{mime};base64," + b64encode(path.read_bytes()).decode("ascii")


def source(match):
    name = match[1]
    path = root / STYLES.get(name, name.lower() + ".js")
    if not path.exists():
        raise SystemExit(f"game.html has /*{name}*/ but there is no {path.name}")
    used.append(path.name)
    return path.read_text()


used = []
page = re.sub(r"/\*([A-Z]+)\*/", source, (root / "game.html").read_text())
for name in used:
    if used.count(name) > 1:
        raise SystemExit(f"game.html embeds {name} twice")
unused = {*STYLES.values(), *(p.name for p in root.glob("*.js"))} - set(used)
if unused:
    raise SystemExit(f"No placeholder in game.html for {', '.join(sorted(unused))}")

# Assets go in last, so that nothing above searches through megabytes of base64.
images = {p.stem: embed(p, "image/webp") for p in sorted(assets.glob("*.webp"))}
sounds = {p.stem: embed(p, "audio/mpeg") for p in sorted(assets.glob("*.mp3"))}
page = page.replace('"IMAGE_DATA"', json.dumps(images))
page = page.replace("BATTLE_MUSIC", sounds.pop("battle"))
page = page.replace('"SOUND_DATA"', json.dumps(sounds))
(root / "index.html").write_text(page)

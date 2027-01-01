from pathlib import Path
from base64 import b64encode
import json

root = Path(__file__).parent
assets = root / "assets"

def embed(path, mime):
    return f"data:{mime};base64," + b64encode(path.read_bytes()).decode("ascii")

images = {p.stem: embed(p, "image/webp") for p in sorted(assets.glob("*.webp"))}
sounds = {p.stem: embed(p, "audio/mpeg") for p in sorted(assets.glob("*.mp3"))}
page = (root / "game.html").read_text()
page = page.replace("/*UI*/", (root / "ui.css").read_text())
for module in ("combat","field","legion","war","army","warart","boss","events","forge","talent","runs","tempo","settings","morglan","souls","soulart","town","records"):
    page=page.replace("/*"+module.upper()+"*/",(root/(module+".js")).read_text())
page = page.replace("/*MOON*/", (root / "moon.js").read_text())
page = page.replace("/*GEAR*/", (root / "gear.js").read_text())
page = page.replace("/*PARTNER*/", (root / "partner.js").read_text())
page = page.replace("/*PACT*/", (root / "pact.js").read_text())
page = page.replace('"IMAGE_DATA"', json.dumps(images))
page = page.replace("BATTLE_MUSIC", sounds.pop("battle"))
page = page.replace('"SOUND_DATA"', json.dumps(sounds))
(root / "index.html").write_text(page)

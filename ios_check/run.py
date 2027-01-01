"""Play the built page in Safari on an iOS simulator with real touches, then check what happened.

    python3 ios_check/run.py                      # a temporary iPhone 15 Pro, deleted afterwards
    python3 ios_check/run.py --page other.html    # another build, e.g. to compare
    python3 ios_check/run.py --shots DIR          # keep the screenshots

Chromium cannot show these: Safari's real landscape height and safe area, touch
delivery, and audio after the app was in the background. Needs Xcode with an iOS
runtime. Run it alone: under load the simulator times out and reports false failures.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import json
import os
import subprocess
import sys
import tempfile
import threading
import time

here = Path(__file__).parent
parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("--page", type=Path, default=here.parent / "index.html")
parser.add_argument("--device", default="iPhone 15 Pro", help="simulator device type")
parser.add_argument("--shots", type=Path, help="directory for screenshots")
args = parser.parse_args()

page = args.page.read_text(encoding="utf-8")
end = page.rindex("</html>")
page = page[:end] + "<script>" + (here / "probe.js").read_text(encoding="utf-8") + "</script>" + page[end:]
latest, steps, device = {}, {}, None


def simctl(*command, **options):
    return subprocess.run(["xcrun", "simctl", *command], check=True, capture_output=True, text=True, **options).stdout.strip()


class Handler(BaseHTTPRequestHandler):
    def reply(self, body=b"", kind="text/plain"):
        self.send_response(200)
        self.send_header("Content-Type", kind + ";charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            return self.reply(page.encode(), "text/html")
        if not self.path.startswith("/step/"):
            return self.send_error(404)
        # The gesture script names a step; keep the next state the page reports.
        name, seen = self.path[6:], latest.get("n", 0)
        if name == "ready":
            # Load the game only now: it would slow down xcodebuild's start.
            phase("touch")
            simctl("openurl", device, f"http://{self.headers['Host']}/")
            return self.reply()
        deadline = time.monotonic() + 8
        while latest.get("n", 0) < seen + 2 and time.monotonic() < deadline:
            time.sleep(0.05)
        steps[name] = dict(latest) if latest.get("n", 0) > seen else {}
        if args.shots:
            simctl("io", device, "screenshot", str(args.shots / f"{name}.png"))
        self.reply()

    def do_POST(self):
        latest.update(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
        self.reply()

    def log_message(self, *_):
        pass


def phase(name):
    print(f"{time.monotonic() - began:4.0f}s  {name}", flush=True)


def play(work):
    global device
    runtimes = [r for r in json.loads(simctl("list", "runtimes", "-j"))["runtimes"] if r["isAvailable"] and r["name"].startswith("iOS")]
    if not runtimes:
        sys.exit("No iOS simulator runtime. Install one: xcodebuild -downloadPlatform iOS")
    newest = max(runtimes, key=lambda r: [int(n) for n in r["version"].split(".")])
    project = ["-project", str(here / "Gestures.xcodeproj"), "-scheme", "Gestures", "-derivedDataPath", str(work / "build")]
    log = (work / "xcodebuild.log").open("w")
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    # A device of our own: no old tabs or saves, and the user's devices stay untouched.
    device = simctl("create", "raven-ios-check", args.device, newest["identifier"])
    try:
        phase(f"boot and build for {args.device}, {newest['name']}")
        simctl("boot", device)
        subprocess.run(["xcodebuild", "build-for-testing", *project, "-destination", f"id={device}"], check=True, stdout=log, stderr=log)
        phase("finish booting")
        simctl("bootstatus", device, "-b", timeout=240)
        phase("start the test")
        # Passing the .xctestrun file spares minutes that -project spends around the test.
        # xcodebuild hands TEST_RUNNER_* variables to the test without the prefix.
        products = next((work / "build/Build/Products").glob("*.xctestrun"))
        subprocess.run(
            ["xcodebuild", "test-without-building", "-xctestrun", str(products), "-collect-test-diagnostics", "never",
             "-destination", f"platform=iOS Simulator,id={device}"],
            env={**os.environ, "TEST_RUNNER_PAGE": url}, stdout=log, stderr=log, timeout=300,
        )
    finally:
        server.shutdown()
        subprocess.run(["xcrun", "simctl", "shutdown", device], capture_output=True)
        simctl("delete", device)
    return (work / "xcodebuild.log").read_text(errors="replace")


def judge():
    failures = []

    def check(what, test):
        try:
            ok = test()
        except KeyError as missing:
            ok, what = False, f"{what} (no state for {missing})"
        print(("ok    " if ok else "FAIL  ") + what)
        if not ok:
            failures.append(what)

    s = steps
    check("no script errors", lambda: bool(s) and not latest["errors"])
    check("a tap starts the fight with music", lambda: s["start"]["mode"] == "run" and s["drag"]["music"] > s["start"]["music"])
    check("dragging moves the hero", lambda: s["drag"]["x"] > s["start"]["x"] + 5)
    for side in ("portrait", "landscape"):
        before = "drag" if side == "portrait" else "landscape"
        check(f"a second finger dodges while the first steers ({side})", lambda: s[f"two-fingers-{side}"]["dashes"] > s[before]["dashes"])
    check("landscape has a notch inset", lambda: s["landscape"]["inset"][3] > 0 and s["landscape"]["size"][0] > s["landscape"]["size"][1])
    check("the HUD stays clear of it", lambda: abs(s["landscape"]["hudLeft"] - s["landscape"]["inset"][3]) < 1)
    for side in ("start", "landscape"):
        check(f"HUD text is at least 12px ({side}: {s.get(side, {}).get('text')})", lambda: s[side]["text"] >= 11.9)
    check("leaving for the home screen pauses", lambda: s["returned"]["mode"] == "pause")
    check("the fight resumes", lambda: s["resumed"]["mode"] == "run" and s["resumed-later"]["t"] > s["resumed"]["t"])
    check("the music resumes", lambda: s["resumed-later"]["music"] > s["resumed"]["music"] + 1)
    check("BGM offers only on and off", lambda: latest["bgmChoices"] == 2)
    return failures


with tempfile.TemporaryDirectory(prefix="raven-ios-") as folder:
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    began = time.monotonic()
    log = play(Path(folder))
    failures = judge()
    phase("done")
    if failures:
        for name, state in steps.items():
            print(name, json.dumps(state, ensure_ascii=False))
        print(*[line for line in log.splitlines() if "error:" in line][-10:], sep="\n")
        sys.exit(1)

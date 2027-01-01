// Appended to the page by run.py. Poses a quiet fight and reports its state.
(() => {
  const errors = [];
  addEventListener("error", (e) => errors.push(e.message));
  let n = 0,
    dashes = 0,
    lastDash = 0,
    posed = null,
    text = null;
  save.wins = 1;
  save.open.fill(true);
  save.guided = true;
  // The smallest HUD text of the current frame, in real pixels.
  const realText = hudText,
    realHUD = drawHUD;
  hudText = (...a) => {
    realText(...a);
    text = Math.min(text, parseFloat(g.font.match(/([\d.]+)px/)[1]) * U);
  };
  drawHUD = () => {
    text = Infinity;
    realHUD();
  };
  setInterval(() => {
    if (mode !== "run") return;
    if (posed !== p) {
      posed = p;
      foes = [];
      lastDash = 0;
    }
    // No enemies, events or level-ups: only the gestures change the state.
    spawn = nextElite = nextWave = 1e9;
    nextSite = nextRite = 3;
    if (dashReady > lastDash) dashes++;
    lastDash = dashReady;
  }, 20);
  setInterval(() => {
    const inset = getComputedStyle($("#insets"));
    fetch("/state", {
      method: "POST",
      body: JSON.stringify({
        n: ++n,
        mode,
        t: t || 0,
        x: p?.x ?? 0,
        dashes,
        size: [innerWidth, innerHeight],
        inset: ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(inset["padding" + k])),
        hudLeft: hud.x * U,
        text: Number.isFinite(text) ? +text.toFixed(2) : 0,
        music: music.currentTime,
        audio: audio?.state,
        bgmChoices: settingRows.find(([key]) => key === "bgm")[2].length,
        errors,
      }),
    }).catch(() => {});
  }, 400);
})();

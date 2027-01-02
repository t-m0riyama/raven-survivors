// What lies over the battlefield: gauges, map, banner and notices.
const ranks = ["", "GOOD", "GREAT", "EXCELLENT", "RAMPAGE", "LEGENDARY"];
function drawBanner(y) {
  const { hero, label, hostile, finish } = banner;
  const tint = hostile ? "#ff694a" : colors[hero];
  const kind =
    banner.partner !== undefined
      ? banner.grand
        ? "✦ 真・連携奥義 ✦"
        : "✦ 連携奥義 ✦"
      : hostile
        ? warBossName(hero)
        : banner.grand
          ? finish
            ? "✦　真奥義　✦"
            : "✦　真覚醒　✦"
          : finish
            ? "◆　奥　義　◆"
            : "◆　覚　醒　◆";
  if (hud.compact) {
    // A thin strip above the hero; the tall banner would cover the fight.
    const w = Math.min(hud.w - 200, 480),
      x = (hud.w - w) / 2;
    g.save();
    g.globalAlpha = Math.min(1, cut * 5);
    g.translate(x, y + 2);
    box(0, 0, w, 34, "#080916e3");
    box(0, 0, w, 2, banner.grand ? "#ffd587" : tint);
    box(0, 33, w, 1, tint);
    hudText(kind, w * 0.27, 23, 13, tint, w * 0.46);
    hudText(label, w * 0.74, 25, 19, "#fff5dd", w * 0.46);
    g.restore();
    return;
  }
  const W = hud.w - 96;
  const offset = reduced ? 0 : Math.pow(cut, 9) * W * 0.65;
  g.save();
  g.translate(offset, y + 4);
  g.globalAlpha = Math.min(1, cut * 5);
  g.beginPath();
  g.rect(0, 0, W, 83);
  g.clip();
  box(0, 0, W, 83, "#080916e3");
  glow(W * 0.8, 48, 132, tint + "9a");
  seal(W * 0.8, 48, 61, tint + "a0", cut);
  if (banner.partner !== undefined) {
    glow(W * 0.63, 50, 80, colors[banner.partner] + "aa");
    sprite(art[banner.partner], W * 0.65, 87, 150);
  }
  sprite(
    hostile ? bossArt[hero] : art[hero],
    W * (banner.partner !== undefined ? 0.87 : 0.8),
    97,
    185 + cut * 15,
  );
  box(0, 0, W, 2, tint);
  box(0, 81, W, 1, tint);
  if (banner.grand) {
    box(0, 4, W, 1, "#ffd587");
    box(0, 78, W, 1, "#ffd587");
  }
  hudText(kind, W * 0.34, 25, 13, tint, W * 0.6);
  hudText(label, W * 0.34, 60, 25, "#fff5dd", W * 0.6);
  g.restore();
}
const radar = layer(168, 168, () => {});
function minimap() {
  if (t - mapAt >= 0.1 || mapAt < 0) {
    mapAt = t;
    const ctx = radar.getContext("2d");
    ctx.clearRect(0, 0, 168, 168);
    ctx.save();
    ctx.translate(84, 84);
    ctx.fillStyle = "#080e19dc";
    ctx.strokeStyle = "#d7b679";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#b6dfff44";
    ctx.beginPath();
    ctx.arc(0, 0, 41, 0, 7);
    ctx.stroke();
    const scale = 76 / Math.max(550, Math.hypot(W, H) / 2);
    ctx.strokeRect(
      (-W * scale) / 2,
      (-H * scale) / 2,
      W * scale,
      H * scale,
    );
    function dot(a, r, shape) {
      let x = (a.x - p.x) * scale,
        y = (a.y - p.y) * scale;
      const d = Math.hypot(x, y);
      if (d > 76) {
        if (a !== site && !a.b && !a.elite && a.tier === undefined) return;
        x *= 74 / d;
        y *= 74 / d;
      }
      if (!shape) return ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.beginPath();
      if (shape === "round") ctx.arc(x, y, r, 0, 7);
      else {
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y + r);
        ctx.lineTo(x - r, y + r);
      }
      ctx.fill();
    }
    ctx.fillStyle = "#59dbee";
    for (const a of drops) dot(a, 1.5);
    ctx.fillStyle = "#ff6767";
    for (const e of foes) if (!e.b) dot(e, 2.6);
    ctx.fillStyle = "#ff89fb";
    for (const e of foes) if (e.elite) dot(e, 6, "triangle");
    ctx.fillStyle = "#ffd154";
    for (const a of chests) {
      dot(a, 5);
      ctx.fillStyle = "#441b09";
      dot(a, 2);
      ctx.fillStyle = "#ffd154";
    }
    ctx.fillStyle = "#ffd154";
    for (const e of foes) if (e.b) dot(e, 7, "round");
    if (site) {
      ctx.fillStyle = ["#90f8c2", "#ffce77", "#fc7696"][site.k];
      dot(site, 7);
      ctx.fillStyle = "#15101d";
      dot(site, 4);
    }
    if (altar) {
      const angle = Math.atan2(altar.y - p.y, altar.x - p.x),
        r = Math.min(74, dist(altar) * scale);
      ctx.save();
      ctx.translate(Math.cos(angle) * r, Math.sin(angle) * r);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#e29bff";
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = "#561181";
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    if(war)warMap(ctx,dot,scale);
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  g.drawImage(radar, hud.w - 92, 81, 84, 84);
}
// The HUD has its own scale so that a short landscape screen does not shrink
// its text. Origin and size exclude the safe area (notch, home indicator).
// crowded: large text is on and the screen is small, so the text needs more room.
function drawHUD() {
  const { w, h } = hud,
    mid = w / 2,
    crowded = hudScale() > 1.28;
  g.save();
  g.setTransform(U * hud.d, 0, 0, U * hud.d, hud.x * U * hud.d, hud.y * U * hud.d);
  box(-hud.x, -hud.y, innerWidth / U, 75 + hud.y, "#080712be");
  drawVitals(crowded);
  drawSoulHUD();
  drawRewards();
  drawGuide();
  minimap();
  drawPurse(crowded);
  if (id === HERO.MORGLAN) drawSovereignHUD();
  if (ally) drawAllyCharge();
  if (combo >= 2) drawCombo();
  if (war) drawWarHUD();
  else drawBottomRows();
  const y = drawBossBars();
  if (performance.now() < resumeAt)
    hudText("再開", mid, h / 2 - 62, 20, "#fff4d8", 200);
  if (cut > 0 && banner) drawBanner(y);
  else if (notice > 0) drawNotice(y);
  g.restore();
}
// Health, heat or awakening, time, level and experience, along the top.
function drawVitals(crowded) {
  const col = colors[id],
    { w, wide } = hud,
    mid = w / 2;
  bar(12, 12, 122, 15, p.hp / p.max, id === HERO.MORGLAN && p.hp <= p.max / 4 ? "#ff2338" : "#ad2942");
  hudText(Math.ceil(p.hp) + " / " + p.max, 73, 24, 12, "white", 118);
  bar(
    12,
    32,
    122,
    6,
    awake ? awake / awakeDuration : heat / 100,
    awake ? col : "#ff9933",
  );
  hudText(
    awake
      ? (ascended ? "真覚醒" : wake[id]) + " " + Math.ceil(awake) + "秒"
      : "HEAT " + Math.floor(heat) + "%",
    73,
    54,
    12,
    col,
    122,
  );
  const center = wide ? 260 : 108;
  hudText(clock(t), mid, 28, 23, "#fff4d8", center);
  // The biggest text leaves no room for a third row: on a narrow screen the
  // awakening progress then stands in for the level.
  if (!awake || wide || !crowded)
    hudText("Lv." + lv + "　撃破 " + kills, mid, 51, 13, "#eed198", wide ? 180 : center);
  if (awake) {
    bar(12, 57, 122, 5, ascended ? 1 : awakeKills / ascendGoal, "#ffc354");
    hudText(
      ascended ? grandArts[id] : "真 " + awakeKills + "/" + ascendGoal,
      crowded && wide ? mid + 150 : mid,
      crowded ? 51 : 65,
      12,
      "#ffe49b",
      crowded && wide ? 110 : center,
    );
  }
  bar(0, 68, w, 5, xp / (5 + lv * 2), "#52cce8");
}
// Difficulty, gold and bargains, below the map.
function drawPurse(crowded) {
  const { w } = hud;
  const row = (i) => 179 + i * (crowded ? 19 : 16);
  if (moon) hudText("☾ " + moons[moon].name, w - 50, row(0), 12, moons[moon].ink, 92);
  hudText("◆ " + save.gold, w - 50, row(1), 13, "#ffd36e", 92);
  [...deals].forEach((i, j) =>
    hudText(pactLabel(i), w - 52, row(2 + j), 12, bargains[i][3], 96),
  );
}
function drawAllyCharge() {
  const ready = ally.charge === linkGoal;
  box(6, 225, 108, 32, "#090c18c9");
  hudText(
    ready
      ? "連携準備完了"
      : supports[ally.n] + " " + ally.charge + "/" + linkGoal,
    60,
    241,
    12,
    ready ? "#ffe692" : colors[ally.n],
    102,
  );
  bar(
    12,
    248,
    96,
    4,
    ally.charge / linkGoal,
    ready ? "#ffe692" : colors[ally.n],
  );
}
function drawCombo() {
  const tint = [
    "white",
    "#9effd5",
    "#68dfff",
    "#ffe477",
    "#ff9859",
    "#ff7fe4",
  ][rank];
  box(6, 168, 108, 52, "#100d1ab5");
  hudText(
    combo + " HIT",
    60,
    188,
    17 + Math.max(0, 0.25 - (t - lastKill)) * 20,
    tint,
    102,
  );
  hudText(ranks[rank] || "COMBO", 60, 206, 12, tint, 102);
  bar(12, 212, 96, 3, 1 - (t - lastKill) / 3, tint);
}
// Weather, dodge, place and weapons, along the bottom.
function drawBottomRows() {
  const { w, h } = hud,
    mid = w / 2;
  hudText(climate[sky], w - 41, h - 44, 12, "#ffe6c3", 74);
  hudText(
    t < dashReady ? "回避 " + (dashReady - t).toFixed(1) : "回避 ◆",
    46,
    h - 44,
    12,
    t < dashReady ? "#ccc" : "#94f9ff",
    76,
  );
  hudText(
    "◆ " +
      (runKind === RUN.CORRIDOR
        ? "第" +
          (floorIndex + 1) +
          "層 " +
          floorNames[floorIndex % 10] +
          (stage ? " ボス戦" : " " + Math.ceil(75 - t + roundAt) + "秒")
        : t < 90
          ? "滝の遺跡"
          : t < 210
            ? "月蝕の橋"
            : "火山の王座") +
      " ◆",
    mid,
    h - 44,
    13,
    "#efd4a2",
    w - 176,
  );
  hudText(
    L.slice(0, SKILL.POWER)
      .map((l, i) => (l ? (items[i] || weaponName()) + " " + l : ""))
      .filter(Boolean)
      .join("　"),
    mid,
    h - 21,
    14,
    "white",
    w - 16,
  );
}
// Returns the height where the banner or the notice goes, below the bars.
function drawBossBars() {
  const { w, compact, wide } = hud,
    mid = w / 2;
  // Bosses share one row when there is room, so the hero stays uncovered.
  const targets = foes.filter((e) => e.b),
    columns = wide ? Math.max(1, targets.length) : 1,
    span = wide ? Math.min(300, (w - 280) / columns - 16) : w - 112;
  let y = id === HERO.MORGLAN && !wide ? 112 : 94;
  targets.forEach((e, i) => {
    const x = wide
      ? mid + (i - (columns - 1) / 2) * (span + 16)
      : (w - 96) / 2;
    hudText(
      warBossName(e.b) +
        "　" +
        parts[e.b] +
        (e.broken
          ? "破壊"
          : " " +
            Math.floor(
              (((e.fracture || 0) / e.max) * 100) /
                (gifts.has(GIFT.CRUSHER) ? 0.07 : 0.14),
            ) +
            "%"),
      x,
      y,
      14,
      "#fff4d8",
      span,
    );
    const length = span * (wide ? 0.9 : 0.64);
    enemyBar(e, x - length / 2, y + 4, length, 6, "crimson");
    if (!wide) y += 30;
  });
  if (wide && targets.length) y += compact ? 14 : 30;
  return y;
}
function drawNotice(y) {
  const { w, compact } = hud,
    mid = w / 2;
  const tall = compact ? 32 : 42,
    size = compact ? 18 : 22,
    width = compact ? Math.min(w - 200, 480) : w - 96,
    x = compact ? mid - width / 2 : 0;
  box(x, y + 3, width, tall, "#100b16dd");
  hudText(msg, x + width / 2, y + (compact ? 25 : 31), size, "#ffe2a7", width - 12);
}

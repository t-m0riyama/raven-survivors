// The gallery and cut-ins use the same 3 x 2 atlas. World-space ornaments
// follow the hero's pose and leave the enemy's warning rings visible.
menu.style.setProperty("--soul-art", `url("${I.souls.src}")`);
function soulShape(points, fill, outline) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = outline;
  g.stroke();
}
function soulWing(size, tilt, ink) {
  g.save();
  g.rotate(tilt);
  g.scale(size, size);
  g.beginPath();
  g.moveTo(5, 0);
  g.quadraticCurveTo(25, -33, 54, -32);
  g.quadraticCurveTo(40, -17, 44, 5);
  g.quadraticCurveTo(32, -7, 30, 12);
  g.quadraticCurveTo(20, 1, 17, 17);
  g.closePath();
  g.fillStyle = ink + "68";
  g.fill();
  g.strokeStyle = ink;
  g.stroke();
  for (const [x, y] of [
    [30, 12],
    [44, 5],
  ]) {
    g.beginPath();
    g.moveTo(7, 0);
    g.quadraticCurveTo(33, -35, x, y);
    g.stroke();
  }
  g.restore();
}
function drawSoulAura() {
  if (!soul.form) return;
  const { form, stats, absorption } = soul;
  const ink = stats.ink,
    phase = reduced ? 0 : t;
  g.save();
  if (absorption && t - absorption.time < 0.65 && !reduced) {
    const a = Math.min(1, (t - absorption.time) / 0.55);
    for (let i = 0; i < 8; i++) {
      const u = Math.max(0, a - i * 0.04);
      ring(
        absorption.x * (1 - u) + p.x * u,
        absorption.y * (1 - u) + p.y * u - 60 * Math.sin(u * Math.PI),
        6 - i * 0.65,
        ink,
      );
    }
  }
  for (const b of soul.bats) {
    const u = Math.min(1, (t - b.born) / 0.35);
    g.save();
    g.translate(
      b.from.x * (1 - u) + b.target.x * u,
      b.from.y * (1 - u) + b.target.y * u - 12,
    );
    for (const side of [-1, 1]) {
      g.scale(side, 1);
      soulWing(0.24, 0.5 * Math.sin(phase * 36), "#e74477");
    }
    g.restore();
  }
  g.translate(p.x, p.y - 18);
  if (form === FORM.THUNDER_PRISON || form === FORM.ECLIPSE) {
    ring(0, -21, 25, form === FORM.ECLIPSE ? "#310e24" : "#091d3b");
    seal(0, -21, 27, ink, phase * 0.6);
    ring(0, -21, 22, "#ffdb85", false);
  }
  if (form === FORM.FLAME_LORD) seal(0, 34, 31, ink, -phase);
  if (form === FORM.FLAME_LORD || form === FORM.CRIMSON_WING || form === FORM.ECLIPSE) {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      const tilt = Math.sin(phase * 5) * 0.15;
      soulWing(1, tilt, ink);
      if (form === FORM.ECLIPSE) {
        soulWing(0.86, tilt + 0.53, "#c074ff");
        soulWing(0.65, tilt + 1.04, "#ffd689");
      }
      g.restore();
    }
  }
  g.restore();
}
function drawSoulArmor(stride) {
  if (!soul.form) return;
  const { form, stats } = soul,
    ink = stats.ink;
  g.save();
  g.translate(p.x, p.y - 19);
  if (form === FORM.FLAME_LORD || form === FORM.ECLIPSE)
    soulShape(
      [
        [-11, -21],
        [-15, -37],
        [-6, -29],
        [0, -42],
        [6, -29],
        [15, -37],
        [11, -21],
      ],
      "#22112d",
      "#ffdb78",
    );
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    if (form === FORM.THUNDER_BEAST || form === FORM.THUNDER_PRISON) {
      soulShape(
        [
          [6, -21],
          [13, -35],
          [26, -41],
          [16, -28],
          [12, -16],
        ],
        "#0b2c55",
        ink,
      );
      const offset = reduced ? 0 : 4 * Math.sin(32 * t);
      soulShape(
        [
          [12, 2],
          [24 + offset, -12],
          [22, 0],
          [33, 0],
          [14, 22],
          [21, 5],
        ],
        ink,
        "#effcff",
      );
    }
    if (form === FORM.STEEL_TITAN || form === FORM.THUNDER_PRISON) {
      g.translate(0, side * stride * 3);
      soulShape(
        [
          [5, -7],
          [18, -15],
          [30, -5],
          [26, 7],
          [11, 4],
        ],
        "#302938",
        ink,
      );
      soulShape(
        [
          [14, 6],
          [27, 9],
          [30, 23],
          [16, 26],
          [11, 16],
        ],
        "#4b3b3c",
        ink,
      );
      soulShape(
        [
          [16, 7],
          [24, 15],
          [19, 15],
          [23, 23],
        ],
        ink,
        ink,
      );
    }
    g.restore();
  }
  g.restore();
}
// Fills the battlefield, so it is drawn before the HUD scale is applied.
function drawRageEdge() {
  if (soul.form && soul.rage) {
    const edge = g.createRadialGradient(
      W / 2,
      H / 2,
      0,
      W / 2,
      H / 2,
      Math.hypot(W, H) / 2,
    );
    edge.addColorStop(0.53, "#36114d00");
    edge.addColorStop(1, "#550072b0");
    box(0, 0, W, H, edge);
  }
}
function drawSoulHUD() {
  if (!soul.form) return;
  const { rage, release, form, stats, cutin } = soul;
  const ink = rage ? "#ff8498" : stats.ink;
  const status = rage
    ? (release ? "月蝕解放" : "暴走") + Math.ceil(rage) + "秒"
    : "侵食 " + Math.floor(soul.corruption) + "%";
  box(6, 262, 108, 47, "#0a0819d9");
  hudText(stats.name, 60, 277, 12, ink, 102);
  hudText(status, 60, 294, 12, "#fff4cc", 102);
  bar(12, 300, 96, 4, rage ? rage / 8 : soul.corruption / 100, ink);
  if (!cutin || !I.souls.naturalWidth) return;
  const atlas = I.souls,
    w = atlas.naturalWidth / 3;
  g.save();
  g.globalAlpha = reduced ? 1 : Math.min(1, cutin * 3);
  // On a wide screen the centre belongs to the hero; use the right side.
  if (hud.wide) g.translate(hud.w - 150, war ? 237 : 272);
  else g.translate(hud.w / 2, Math.min(hud.h * 0.72, rewardTop() - 56));
  box(-143, -36, 286, 72, "#0b0617ee");
  box(-143, -36, 286, 1, ink);
  box(-143, 35, 286, 1, ink);
  g.drawImage(
    atlas,
    ((form - 1) % 3) * w,
    form > FORM.STEEL_TITAN ? w : 0,
    w,
    w,
    -142,
    -35,
    70,
    70,
  );
  hudText(release ? "月蝕解放" : "魂 融 合", 35, -7, 13, "#ffdc94", 200);
  hudText(stats.name, 35, 19, 21, stats.ink, 200);
  g.restore();
}

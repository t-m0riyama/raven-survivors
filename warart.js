const commandBar = $("#command");
let commandHeight = 70;
function measureCommand() {
  if (!commandBar.hidden)
    commandHeight =
      (innerHeight - commandBar.getBoundingClientRect().top) / U - hud.bottom;
}
new ResizeObserver(measureCommand).observe(commandBar);
addEventListener("resize", measureCommand);
const warPanel = () =>
  hud.compact ? commandHeight : Math.max(70, commandHeight);
const standardColors = ["#ffda7a", "#67dcff", "#d59aff"];
const crests = ["♜", "ϟ", "♛"];
commandBar.addEventListener("click", (event) => {
  const b = event.target.closest("[data-formation]");
  if (b) formation(+b.dataset.formation);
});
function warBrief() {
  const effects = [
    "なし",
    "攻速＋15%",
    "攻撃時に魔炎",
    "被ダメージ−15%",
    "20体ごとにHP3%回復",
    "攻速＋20%・被ダメージ−15%",
    "20体ごとに2人復活",
  ];
  const roster = divisions.map((unit, k) => {
    const n = war.units.reduce((s, q) => s + (q.k === k ? q.count : 0), 0);
    return (id === HERO.MORGLAN ? unit.undead : unit.name) + " " + n;
  });
  return `<small>⚑ ${banners[id]}　${formations[war.formation]}<br>${roster.join(" ・ ")}<br>魂の加護　${effects[soul.form]}<br>円陣で守備、鋒矢で攻城、鶴翼で側面展開<br>士気100で「${orders[id]}」発動</small>${warReport()}`;
}
function warMap(ctx, dot, scale) {
  ctx.fillStyle = "#5bc8ff";
  for (const q of war.units) if (q.count) dot(q, 2);
  for (const f of war.forts) {
    ctx.fillStyle = f.captured ? "#73ffe0" : "#be84ff";
    dot(f, 5);
  }
  const f = war.fort;
  const a = shielded(f) ? f.towers.find((x) => x.hp > 0) : f;
  if (dist(f) * scale > 76) {
    const dir = angle(p, f);
    ctx.fillStyle = "#be84ff";
    ctx.fillRect(62 * Math.cos(dir) - 3, 62 * Math.sin(dir) - 3, 6, 6);
  }
  if (shielded(f)) {
    ctx.fillStyle = "#d6a9ff";
    for (const tower of f.towers) if (tower.hp > 0) dot(tower, 4);
  }
  ctx.save();
  ctx.rotate(angle(p, a));
  ctx.fillStyle = "#ffdf7f";
  ctx.beginPath();
  ctx.moveTo(78, 0);
  ctx.lineTo(65, -6);
  ctx.lineTo(65, 6);
  ctx.fill();
  ctx.restore();
}
function standard(x, y, own = true, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const ink = own ? standardColors[id] : "#ff7d58";
  box(-1, -78, 2, 78, "#d2ae71");
  box(0, -76, 29, 36, own ? ["#181523", "#142d62", "#361552"][id] : "#631023");
  box(0, -76, 29, 2, ink);
  box(0, -42, 29, 2, ink);
  text(own ? crests[id] : "⚔", 15, -51, 20, ink);
  g.restore();
}
function fortSprite(i, x, y, size, height = size) {
  const img = I.forts;
  if (!img.naturalWidth) return;
  const w = img.naturalWidth / 3,
    h = img.naturalHeight / 2;
  g.drawImage(
    img,
    (i % 3) * w,
    i < 3 ? 0 : h,
    w,
    i < 3 ? h * 0.92 : h,
    x - size / 2,
    y - height,
    size,
    height,
  );
}
function drawWarField() {
  const f = war.fort;
  for (const x of [-355, 355]) box(x, p.y - H, 3, H * 2, "#d9bd8777");
  for (let j = -4; j <= 4; j++) {
    const y = Math.round(p.y / 150) * 150 + j * 150;
    if (y < f.y || y > 100) continue;
    for (const s of [-1, 1]) {
      box(s * 94, y, 2, 62, "#c6af774d");
      if (y % 600 === 0) standard(110 * s, y, y > f.y + 1200, 0.55);
    }
  }
  if (visible(0, 0, 180)) standard(-54, 53);
  for (const fort of war.forts) {
    if (!visible(0, fort.y, 360)) continue;
    const y = fort.y;
    if (fort.captured) {
      for (const s of [-1, 1])
        standard(92 * s, y + 55 * Math.max(0, 1 - (t - fort.takenAt) * 2));
      text("⚑ " + fortNames[fort.i] + "　制圧", 0, y - 46, 15, "#89efd7");
      continue;
    }
    if (fort !== f) continue;
    for (const side of [-1, 1]) {
      box(side === 1 ? 84 : -360, y - 19, 276, 30, "#292531");
      for (let j = 0; j < 12; j++)
        box(side * (100 + 22 * j) - 8, y - 29, 16, 16, "#5e5153");
    }
    const height = f.gate.hp
      ? 170
      : 170 * Math.max(0, 1 - (t - f.collapse) * 2);
    if (height) fortSprite(f.i, 0, y + 22, 202, height);
    if (!f.guard || t - f.collapse < 0.45)
      standard(
        -104,
        y + 5 + (f.guard ? 120 * (t - f.collapse) : 0),
        false,
        0.85,
      );
    for (const b of f.parts) {
      if (!b.hp) continue;
      const gate = b === f.gate;
      if (!gate)
        fortSprite(
          b.kind === "弓塔" ? 3 : b.kind === "魔力塔" ? 4 : 5,
          b.x,
          b.y + 12,
          94,
        );
      const by = b.y - (gate ? 145 : 88);
      const locked = gate && shielded(f);
      text(locked ? "障壁" : b.kind, b.x, by - 6, 12, "#ffebc8");
      bar(b.x - 36, by, 72, 5, b.hp / b.max, locked ? "#8c7cff" : "#ff6555");
      if (b.flash > t) ring(b.x, b.y, 18, "#fff1b448");
    }
    if (shielded(f)) {
      box(-115, y - 50, 230, 80, "#8654ff59");
      seal(0, y - 20, 42, "#d5a4ff", reduced ? 0 : t);
    }
  }
  for (const shot of war.shots) {
    ring(shot.x, shot.y, shot.radius, "#ff422441");
    ring(shot.x, shot.y, shot.radius, "#ff6948", false);
    ring(
      shot.x,
      shot.y,
      shot.radius * Math.min(1, (shot.at - t) / 1.7),
      "#ffd390",
      false,
    );
  }
}
const soldiers = new Map();
function troopTile(k, leader) {
  const key = leader * 5 + k;
  if (soldiers.has(key)) return soldiers.get(key);
  const tile = layer(64, 80, (ctx) => {
    ctx.scale(2, 2);
    ctx.translate(16, 25);
    const gold = standardColors[leader],
      cloth = ["#222334", "#145590", "#552478"][leader],
      steel = leader === HERO.MORGLAN ? "#d9c8bb" : "#bddfea";
    function path(color, ...points) {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#080b1a";
      ctx.stroke();
    }
    const rect = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    if (k === TROOP.CAVALRY) {
      path(
        cloth,
        [-14, 1],
        [9, -3],
        [14, 3],
        [12, 13],
        [8, 7],
        [-8, 6],
        [-13, 13],
      );
      path(steel, [4, 1], [7, -11], [15, -6], [13, -3], [11, -4], [10, 5]);
    } else {
      rect(-5, 3, 3, 6, steel);
      rect(1, 3, 3, 6, steel);
    }
    path(cloth, [-5, -7], [5, -7], [7, 5], [0, 8], [-7, 5]);
    rect(-4, -4, 8, 2, gold);
    path(steel, [-5, -7], [-5, -13], [0, -17], [5, -13], [5, -7], [0, -5]);
    rect(-4, -11, 8, 3, "#0b1021");
    rect(-2, -10, 1, 1, gold);
    rect(2, -10, 1, 1, gold);
    if (k === TROOP.MAGE) path(cloth, [-7, -11], [0, -23], [6, -11]);
    else rect(-1, -19, 2, 6, gold);
    if (k === TROOP.SHIELD) {
      path(gold, [-10, -5], [0, -7], [2, 2], [-4, 8], [-10, 3]);
      rect(-7, -3, 5, 6, cloth);
    }
    if (k === TROOP.BOW) {
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(3, -7, 10, -1.35, 1.35);
      ctx.stroke();
    } else {
      rect(8, -16, 2, 17, gold);
      if (k === TROOP.MAGE) path("#ba86ff", [5, -17], [9, -23], [13, -17], [9, -13]);
      else path(steel, [7, -6], [8, -19], [10, -23], [11, -6]);
    }
  });
  soldiers.set(key, tile);
  return tile;
}
function drawTroops() {
  const compact = detail === 1 || reduced;
  for (const q of war.units) {
    if (!q.count || !visible(q.x, q.y, 65)) continue;
    const tile = troopTile(q.k, id);
    const step = compact ? 0 : Math.sin(t * 10 + q.x * 0.03);
    for (let i = 0; i < q.count; i++) {
      const x = q.x + ((i % 3) - 1) * 14,
        y = q.y + (i < 3 ? -6 : 6) + (i % 2 ? step : -step);
      if (!compact) ring(x, y + 4, 6, "#08132799");
      g.drawImage(tile, x - 9, y - 16 - (q.swing > t - 0.17 ? 3 : 0), 18, 23);
    }
    bar(q.x - 14, q.y + 12, 28, 2, q.hp / (6 * soldierHP(q.k)), "#57cdff");
  }
  const bearer = war.units.find((q) => q.count);
  if (bearer) standard(bearer.x - 22, bearer.y, true, 0.7);
}
function drawWarHUD() {
  const W = hud.w,
    y = hud.h - 48 - warPanel();
  box(W / 2 - 170, y, 340, 41, "#080c19ed");
  hudText(
    "⚑ " +
      fortNames[war.fort.i] +
      "　" +
      warGoal() +
      "　／　" +
      (t < dashReady ? "回避 " + (dashReady - t).toFixed(1) : "回避 ◆"),
    W / 2,
    y + 14,
    12,
    "#ffe099",
    330,
  );
  hudText(
    "兵力 " +
      troopCount() +
      "/120　軍魂 " +
      war.stock +
      "/60　士気 " +
      Math.min(100, Math.floor(war.morale)) +
      "%",
    W / 2,
    y + 31,
    12,
    "#e0f4ff",
    330,
  );
  bar(W / 2 - 158, y + 36, 316, 3, war.morale / 100, standardColors[id]);
  for (const b of commandBar.children) {
    const active = +b.dataset.formation === war.formation;
    if (b.getAttribute("aria-pressed") !== String(active))
      b.setAttribute("aria-pressed", active);
    if (b.disabled !== war.ready > t) b.disabled = war.ready > t;
  }
  if (t < war.glory && !(hud.wide && soul.cutin)) {
    g.save();
    g.globalAlpha = Math.min(1, (war.glory - t) * 3);
    const x = hud.wide ? W - 150 : W / 2,
      top = hud.wide ? 202 : hud.h * 0.32;
    box(x - 142, top, 284, 64, "#101026ec");
    sprite(art[id], x - 95, top + 32, 64);
    hudText(banners[id], x + 25, top + 21, 13, "#e6dcce", 200);
    hudText(orders[id], x + 25, top + 48, 22, standardColors[id], 200);
    g.restore();
  }
}

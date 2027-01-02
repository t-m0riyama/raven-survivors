// The battlefield and the title picture. draw() lists everything from back to front.
function weather(time, stage) {
  g.save();
  const rain = stage === "bg",
    fire = stage === "throne";
  g.globalCompositeOperation = "lighter";
  for (let j = 0; j < 58; j++) {
    const speed = ((j % 5) + 3) * (rain ? 90 : 10);
    const x =
      (((j * 137.13 + Math.sin(time + j) * 18 - (rain ? time * 93 : 0)) %
        W) +
        W) %
      W;
    const y = (j * 57.7 + time * speed) % H;
    if (rain) {
      g.strokeStyle = "#9dbfff53";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 4, y + 17);
      g.stroke();
    } else
      ring(
        x,
        H - y,
        (j % 3) * 0.52 + 0.65,
        fire ? "#ff7028aa" : "#88dfff73",
      );
  }
  g.restore();
}
const mobs = [];
function mobTile(k) {
  if (!I.enemies.naturalWidth) return null;
  // The lower pair begins just above the atlas midpoint.
  const y = k < 2 ? 0 : 213,
    h = k < 2 ? 213 : 235;
  return (mobs[k] ??= layer(112, 112, (ctx) => {
    ctx.drawImage(I.enemies, (k % 2) * 224, y, 224, h, 0, 0, 112, 112);
  }));
}
function warning(e) {
  const pct = 1 - e.warn / moves[e.k].wind;
  g.save();
  g.translate(e.x, e.y);
  g.rotate(e.dir);
  g.lineWidth = 1.5;
  g.strokeStyle = "#ffb497";
  g.fillStyle = "#ff372f4a";
  if (e.k === MOB.SKELETON) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 68, -1.12, 1.12);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (e.k === MOB.BAT) {
    box(0, -16, 195, 32, "#fe263c42");
    box(0, -1, 195 * pct, 2, "#ff915a");
  } else if (e.k === MOB.ARMORED) {
    ring(0, 0, 104, "#ff502232");
    ring(0, 0, 104, "#ffa068", false);
    ring(0, 0, 104 * pct, "#ffdeb5", false);
  } else if (e.volley) {
    for (let j = -1; j <= 1; j++) {
      g.save();
      g.rotate(j * 0.29);
      box(0, -1, 260, 2, "#d493ff99");
      g.restore();
    }
  } else {
    const r = dist(e, e.target);
    ring(r, 0, 48, "#c629745c");
    ring(r, 0, 48 * pct, "#ffa0ed", false);
  }
  g.restore();
}
const gem = layer(40, 44, (ctx) => {
  ctx.shadowColor = "#36cfff";
  ctx.shadowBlur = 9;
  ctx.fillStyle = "#41dcee";
  ctx.beginPath();
  ctx.moveTo(20, 6);
  ctx.lineTo(29, 21);
  ctx.lineTo(20, 36);
  ctx.lineTo(11, 21);
  ctx.fill();
  ctx.fillStyle = "#deffff";
  ctx.beginPath();
  ctx.moveTo(20, 6);
  ctx.lineTo(20, 23);
  ctx.lineTo(11, 21);
  ctx.fill();
});
function landscape(key, home) {
  const img = I[key];
  if (!img.naturalWidth) return;
  if (backdrop?.img !== img || backdrop.home !== home) {
    const scale = Math.max(c.width / img.width, c.height / img.height);
    const w = img.width * scale,
      h = img.height * scale;
    backdrop = {
      img,
      home,
      tile: layer(c.width, c.height, (ctx) => {
        ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
        if (!home) {
          ctx.fillStyle = "#060711ac";
          ctx.fillRect(0, 0, c.width, c.height);
        }
      }),
    };
  }
  g.drawImage(backdrop.tile, 0, 0, W, H);
}
// Anchor each finisher to the position where its damage was applied.
function finisher() {
  const { hero, x, y } = banner;
  const age = 1 - cut;
  g.save();
  g.translate(x, y);
  if (banner.grand) {
    g.scale(1.3, 1.3);
    seal(0, 0, 48 + age * 220, "#ffcc677a", -age * 1.8);
  }
  g.globalCompositeOperation = "lighter";
  for (let j = 0; j < (hero === HERO.RAVEN ? 3 : 9); j++) {
    const u = (age - j * (hero === HERO.RAVEN ? 0.18 : 0.055)) / 0.55;
    if (u <= 0 || u >= 1) continue;
    g.save();
    g.globalAlpha = Math.sin(u * Math.PI) * 0.86;
    if (hero === HERO.RAVEN) {
      const r = 45 + u * 265;
      g.rotate(j * 2.094 + u * 0.93);
      g.beginPath();
      g.arc(0, 0, r, -1.85, 1.85);
      g.bezierCurveTo(
        r * 1.15,
        r * 0.6,
        r * 1.15,
        -r * 0.6,
        r * Math.cos(1.85),
        -r * Math.sin(1.85),
      );
      g.fillStyle = "#1377ac";
      g.fill();
      g.strokeStyle = "#acffff";
      g.lineWidth = 2;
      g.stroke();
      for (let h = 0; h < 24; h++) {
        const a = (h - 12) * 0.145,
          d = r + u * (8 + (h % 5) * 6);
        ring(d * Math.cos(a), d * Math.sin(a), 1 + (h % 3), "#79dfff");
      }
    } else {
      const dx = Math.sin(j * 2.4) * (75 + j * 16),
        dy = Math.cos(j * 2.4) * (70 + j * 17);
      g.translate(dx, dy);
      if (hero === HERO.WOLF) {
        g.beginPath();
        g.moveTo(0, 0);
        for (let h = 1; h < 20; h++)
          g.lineTo(
            Math.sin(h * 6.75 + j) * 18 + Math.sin(h * 8) * 11,
            -h * 31,
          );
        g.strokeStyle = "#125fff88";
        g.lineWidth = 12;
        g.stroke();
        g.strokeStyle = "#c5eeff";
        g.lineWidth = 2;
        g.stroke();
        glow(0, 0, 54, "#258affdd");
      } else {
        glow(0, 0, 52 + u * 47, "#a5ed3977");
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.moveTo(k * 9 - 13, 0);
          g.quadraticCurveTo(
            k * 16 - 5,
            -39,
            k * 22 + 10,
            -(1 - u) * (117 - Math.abs(k) * 26),
          );
          g.quadraticCurveTo(k * 15 + 12, -24, k * 9 + 12, 0);
          g.fillStyle = k === 0 ? "#ffd45c" : "#ff450685";
          g.fill();
        }
      }
    }
    g.restore();
  }
  g.restore();
}
const walkSprites = [];
function drawWalker(stride) {
  const source = I[art[id]];
  if (!source.naturalWidth) return;
  const img = (walkSprites[id] ??= layer(
    Math.round((180 * source.width) / source.height),
    180,
    (ctx) => ctx.drawImage(source, 0, 0, ctx.canvas.width, 180),
  ));
  const h = id === HERO.MORGLAN ? 76 : 72,
    w = (h * img.width) / img.height;
  g.save();
  g.translate(p.x, p.y + 23);
  g.scale(id === HERO.RAVEN ? face : -face, 1);
  if (id === HERO.MORGLAN) {
    g.translate(-stride * 2, Math.sin(t * 3) * 2);
    g.rotate(0.04 * stride);
    g.drawImage(img, -w / 2, -h, w, h);
  } else {
    // Separate left and right boot pivots below the coat.
    const split = id === HERO.RAVEN ? 0.78 : 0.84;
    const sh = img.height * split,
      leg = h * (1 - split);
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * stride);
      g.save();
      g.translate(side * w * 0.18, -leg);
      g.rotate(side * stride * 0.37);
      g.drawImage(
        img,
        side === 1 ? img.width / 2 : 0,
        sh,
        img.width / 2,
        img.height - sh,
        (side === 1 ? -0.18 : -0.32) * w,
        -1,
        w / 2,
        leg + 1 - lift * 3,
      );
      g.restore();
    }
    g.drawImage(img, 0, 0, img.width, sh, -w / 2, -h, w, h * split);
  }
  g.restore();
}
function drawBlade() {
  const rapier = id === HERO.WOLF,
    katana = !rapier && awake > 0;
  const length = rapier ? 56 : katana ? 53 : 45;
  const steel = g.createLinearGradient(-3, 0, 3, 0);
  for (const [pos, color] of [
    [0, "#394660"],
    [0.34, "#f7fdff"],
    [0.56, "#a8c1db"],
    [0.7, "#516583"],
    [1, "#ffffff"],
  ])
    steel.addColorStop(pos, color);
  g.save();
  g.fillStyle = steel;
  g.beginPath();
  if (katana) {
    g.moveTo(-2, 0);
    g.quadraticCurveTo(-2, -33, 7, -length);
    g.quadraticCurveTo(9, -50, 7, -44);
    g.quadraticCurveTo(2, -28, 2, 0);
  } else {
    const r = rapier ? 1.6 : 3.5;
    g.moveTo(-r, 0);
    g.lineTo(-r * 0.63, -length + 8);
    g.lineTo(0, -length);
    g.lineTo(r * 0.63, -length + 8);
    g.lineTo(r, 0);
  }
  g.closePath();
  g.strokeStyle = awake ? colors[id] : "#172439";
  g.lineWidth = 1.5;
  g.stroke();
  g.fill();
  g.strokeStyle = "#effcff";
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(0, -2);
  g.quadraticCurveTo(0, -30, katana ? 7 : 0, -length);
  g.stroke();
  box(-2, 0, 4, 13, "#4a2418");
  for (let j = 0; j < 4; j++) box(-2, j * 3 + 2, 4, 1, "#ad8054");
  ring(0, 13, 2.6, "#eac28a");
  const brass = g.createLinearGradient(0, -3, 0, 5);
  brass.addColorStop(0, "#fff4bb");
  brass.addColorStop(1, "#78401e");
  g.strokeStyle = brass;
  g.lineWidth = 2;
  g.beginPath();
  if (rapier) {
    g.moveTo(-8, 0);
    g.bezierCurveTo(-3, 9, 6, 8, 8, 0);
    g.bezierCurveTo(13, 7, 6, 14, 0, 13);
    g.moveTo(-8, 0);
    g.lineTo(9, 0);
  } else if (katana) g.ellipse(0, 0, 6, 2, 0, 0, 7);
  else {
    g.moveTo(-10, 3);
    g.quadraticCurveTo(0, -4, 10, 3);
  }
  g.stroke();
  ring(0, 0, 2.2, awake ? colors[id] : "#bd3232");
  if (awake && rapier) {
    g.beginPath();
    g.moveTo(0, 0);
    for (let j = 1; j <= 12; j++)
      g.lineTo(Math.sin(Math.floor(t * 20) + j * 4) * 5, -j * 4.7);
    g.strokeStyle = "#146bff";
    g.lineWidth = 3;
    g.stroke();
    g.strokeStyle = "#b4efff";
    g.lineWidth = 1;
    g.stroke();
  }
  if (katana)
    for (let j = 0; j < 8; j++) {
      const u = (t * 1.8 + j / 8) % 1;
      ring(
        7 * u * u + Math.sin(j * 7 + t * 5) * 6,
        -u * 56,
        1.6 - u,
        "#8dfaff",
      );
    }
  g.restore();
}
// Canvas settings such as lineWidth carry over from one step to the next: keep the order.
function draw() {
  const home = [
    "title",
    "select",
    "shop",
    "gear",
    "partners",
    "moons",
    "hub",
  ].includes(mode);
  landscape(stageImage(home), home);
  if (home) {
    if (mode === "title") drawTitle();
    return;
  }

  // The battlefield, from the ground up.
  g.save();
  if (!reduced && sky) weather(t, sky === 3 ? "throne" : "bg");
  const jitter = shakeOn() ? shake * 17 : 0;
  g.translate(
    W / 2 - p.x + jitter * Math.sin(t * 133),
    H / 2 - p.y + jitter * Math.cos(t * 107),
  );
  drawField();
  if(war)drawWarField();
  drawHalo();
  drawGroundMarks();
  if (cut > 0 && banner?.finish && !reduced) {
    finisher();
    drawLink();
  }
  drawZones();
  for (let f of feathers) text("➶", f.x, f.y, 22, "#cea4ff");
  for (let a of drops) {
    if (visible(a.x, a.y)) g.drawImage(gem, a.x - 10, a.y - 11, 20, 22);
  }
  drawSite();
  drawAltar();
  drawChests();
  drawBolts();
  g.lineWidth = 1;
  for (let e of foes) drawFoe(e);
  drawEliteLabels();
  if (id === HERO.MORGLAN) drawJudgment();
  if(war)drawTroops();
  drawSoulAura();
  drawOmens();
  trail();
  drawPartner();
  drawHero();
  if (L[SKILL.MOON_RING])
    for (let j = 0; j < 3; j++) {
      let a = point(p, 68, t * 3 + j * 2.094);
      text("☽", a.x, a.y, 22);
    }
  drawSparks();
  drawEffects();
  g.restore();

  // The screen itself.
  if (inv > 0.32) drawHurtEdge();
  drawRageEdge();
  drawHUD();
  if (stick) drawStick();
}
// The picture behind everything, as a key of I.
function stageImage(home) {
  if (home) return "bg";
  if (war) return ["quarry","bg","throne"][war.fort.i];
  if (runKind === RUN.CORRIDOR)
    return [
      "quarry",
      "bg",
      "throne",
      "bg",
      "throne",
      "quarry",
      "bg",
      "throne",
      "quarry",
      "throne",
    ][floorIndex % 10];
  return t < 90 ? "quarry" : t < 210 ? "bg" : "throne";
}
function drawTitle() {
  const time = reduced ? 0 : performance.now() / 1000;
  const radius = Math.min(W * 0.26, H * 0.16);
  glow(W / 2, H * 0.42, radius * 1.67, "#ff3815dc");
  ring(
    W / 2,
    H * 0.42,
    radius,
    moon === 2 ? "#991ede" : moon === 1 ? "#ff3641" : "#b62222",
  );
  ring(W / 2, H * 0.42, radius * 0.95, "#300e19");
  seal(W / 2, H * 0.42, radius * 1.1, "#ffbe7977", time * 0.09);
  weather(time, "throne");
  sprite("h", W / 2, H * 0.53, H * 0.45);
}
// Seals and light around the hero, on the ground.
function drawHalo() {
  if (ascended) {
    const phase = reduced ? 0 : t;
    seal(p.x, p.y, 65, "#edc477ad", -phase * 0.9);
    for (let j = 0; j < 12; j++) {
      const q = point(p, 61, phase * 1.9 + (j * Math.PI) / 6);
      ring(q.x, q.y, j % 3 ? 1.6 : 3, colors[id]);
    }
  }
  if (awake > 0) {
    glow(p.x, p.y, 96, colors[id] + "4d");
    seal(p.x, p.y, 47 + Math.sin(t * 5) * 3, colors[id] + "91", t * 0.65);
  }
  if (cut > 0 && banner && !banner.hostile) {
    const radius = 35 + (1 - cut) * (banner.finish ? 390 : 170);
    seal(p.x, p.y, radius, colors[id] + (cut > 0.5 ? "79" : "39"), cut);
  }
}
function drawGroundMarks() {
  for (let i = -Math.ceil(W / 144); i <= Math.ceil(W / 144); i++)
    for (let j = -Math.ceil(H / 144); j <= Math.ceil(H / 144); j++)
      box(
        (Math.floor(p.x / 72) + i) * 72,
        (Math.floor(p.y / 72) + j) * 72,
        3,
        3,
        "#e4cc9955",
      );
}
function drawZones() {
  for (let z of zones) {
    let col = z.bad ? "#ff2544" : z.green ? "#96e336" : "#ff9b2f";
    ring(z.x, z.y, z.r, col + "44");
    ring(z.x, z.y, z.r, col, false);
    if (z.bad) seal(z.x, z.y, z.r * 0.92, "#ff9b87ad", -t);
    else
      for (let j = 0; j < 10; j++) {
        const phase = (t * 1.8 + j * 0.37) % 1;
        const q = point(
          z,
          z.r * (0.25 + (j % 4) * 0.2),
          j * 2.4 + t * 0.42,
        );
        ring(
          q.x,
          q.y - phase * 24,
          3 * (1 - phase),
          z.green ? "#a8f542bb" : "#ffc560dc",
        );
      }
  }
}
function drawChests() {
  for (const a of chests) {
    if (!visible(a.x, a.y, 100)) continue;
    const col = hues[a.tier],
      x = a.x,
      y = a.y + Math.sin(t * 4) * 2;
    const beam = g.createLinearGradient(x, y - 96, x, y);
    beam.addColorStop(0, col + "00");
    beam.addColorStop(1, col + "b0");
    box(x - 10, y - 96, 20, 96, beam);
    box(x - 15, y - 12, 30, 23, col);
    box(x - 13, y - 10, 26, 7, "#5b2b21");
    box(x - 13, y, 26, 9, "#6b362a");
    box(x - 3, y - 4, 6, 9, col);
  }
}
function drawBolts() {
  for (const q of bolts) {
    const tail = point(q, -19, q.dir);
    g.strokeStyle = "#b347ff";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(q.x, q.y);
    g.lineTo(tail.x, tail.y);
    g.stroke();
    ring(q.x, q.y, 7, "#a344ff");
    ring(q.x, q.y, 4, "#ffeaff");
  }
}
function drawFoe(e) {
  const { x, y, k, b } = e;
  if (!b && e.warn > 0) warning(e);
  else if (e.warn > 0) bossWarning(e);
  if (!visible(x, y, b ? 88 : 34)) return;
  if (e.role) drawRole(e);
  if(e.rider)g.drawImage(troopTile(TROOP.CAVALRY, HERO.MORGLAN),x-22,y-24,44,54);
  const beat = Math.sin(t * (k === MOB.BAT ? 19 : 9) + e.max);
  const recoil = Math.max(0, ((e.flash || 0) - t) / 0.14);
  const lunge = Math.sin(
    Math.PI * Math.min(1, (t - (e.strike ?? -1)) / 0.25),
  );
  const dir = Math.sign(p.x - x);
  g.save();
  g.translate(
    x + dir * (lunge * 10 - recoil * 6),
    y + beat * (k === MOB.BAT ? 5 : 2),
  );
  if (e.role === ROLE.ASSASSIN && e.spell - t < 1.3 && e.spell > t)
    g.globalAlpha = 0.2;
  g.rotate(0.09 * beat + dir * 0.27 * lunge);
  g.translate(-x, -y);
  if (e.poison > 0) ring(x, y, 17, "#9cee4377");
  if (b) drawBossBody(e);
  else drawMobBody(e, dir);
  if (recoil) {
    g.globalAlpha = recoil * 0.75;
    ring(x, y, b ? 30 : 13, "#fff5db");
    if (b || e.elite || fx.length < 55)
      for (let j = 0; j < 6; j++) {
        const q = point(e, 12 + 22 * (1 - recoil), j * 1.047 + t);
        ring(q.x, q.y, 2, "#ffca71");
      }
  }
  g.restore();
}
function bossWarning(e) {
  const { x, y, b } = e;
  if (b === BOSS.MORGLAN && !e.broken)
    for (let j = 0; j < (e.rage ? 8 : 4); j++) {
      let q = point(e, 130, (j * Math.PI) / (e.rage ? 4 : 2));
      ring(q.x, q.y, 42, "#ff6754", false);
    }
  if (b === BOSS.WOLF) {
    g.save();
    g.translate(x, y);
    g.rotate(e.dir);
    box(0, -20, 270, 40, "#ff294875");
    g.restore();
  } else {
    ring(
      e.target.x,
      e.target.y,
      b === BOSS.GALD
        ? e.broken
          ? 70
          : 105
        : b === BOSS.VESPER
          ? 58
          : b && e.rage
            ? 84
            : 48,
      "#ff254475",
    );
    text("!", e.target.x, e.target.y, 26);
  }
}
function drawBossBody(e) {
  const { x, y, b } = e;
  g.save();
  g.translate(x, y + 23);
  g.scale(1, 0.4);
  seal(0, 0, 52, e.rage ? "#ffb749" : "#fc536a", t * 0.85);
  g.restore();
  ring(x, y, 37, e.rage ? "#ff41098a" : "#fe124250");
  sprite(b === BOSS.GALD && e.rage ? "lava" : bossArt[b], x, y - 10, 94);
  if (e.rage)
    // colors are for heroes: later bosses have none.
    text(b === BOSS.WOLF ? "ϟ" : "♨", x, y - 54, 28, colors[b] || "#ffaa64");
}
// dir is the side the hero is on: -1, 0 or 1.
function drawMobBody(e, dir) {
  const { x, y, k } = e;
  const tile = e.rider ? null : mobTile(k),
    size = [49, 46, 60, 52][k];
  g.translate(x, y);
  g.scale(dir > 0 ? -1 : 1, 1);
  if (e.elite) {
    const c = [
      "",
      "#ff4141",
      "#77e38a",
      "#c699ff",
      "#ffcf40",
      "#ff672b",
    ][e.elite];
    ring(0, 0, 32, c + "55");
    ring(0, 0, 32, c, false);
  }
  const sz =
    size * (e.small ? 0.66 : e.elite === ELITE.OVERLORD ? 1.8 : e.elite ? 1.35 : 1);
  if (tile) g.drawImage(tile, -sz / 2, -sz * 0.59, sz, sz);
  if (e.warn > 0) ring(0, -size * 0.57, 3, "#ff916d");
  g.scale(dir > 0 ? -1 : 1, 1);
  g.translate(-x, -y);
}
// Name and health above every enemy, so that a crowd cannot hide them.
function drawEliteLabels() {
  for (const e of foes)
    if (e.elite && visible(e.x, e.y, 70)) {
      text(eliteNames[e.elite], e.x, e.y - 55, 12, "#ffdf99");
      enemyBar(e, e.x - 25, e.y - 50, 50, 4, "#ff5983");
    }
}
function drawHero() {
  const progress = Math.min(1, (t - (p.strike ?? -1)) / 0.24);
  const slash = Math.sin(progress * Math.PI);
  const stride = Math.sin(p.step) * p.pace;
  g.save();
  g.translate(p.x, p.y + 21);
  g.scale(1, 0.27);
  ring(0, 0, 22, "#06040aba");
  g.restore();
  g.save();
  g.translate(
    p.x + slash * face * (id === HERO.WOLF ? 13 : 5),
    p.y - Math.abs(stride) * 3.4 + Math.sin(t * 2.8) * (1 - p.pace),
  );
  g.rotate(
    face *
      (slash * 0.22 +
        (stride * 0.035 + face * p.vx * 0.00062) -
        Math.max(0, inv - 0.36) * 1.5),
  );
  g.translate(-p.x, -p.y);
  let col = colors[id];
  ring(p.x, p.y, 22, awake ? col : "#92deff", false);
  if (awake) {
    if (id === HERO.WOLF) sprite("pact", p.x, p.y - 42, 50);
    if (id === HERO.RAVEN) drawWings();
  }
  g.globalAlpha = inv > 0 ? 0.6 : 1;
  drawWalker(stride);
  drawSoulArmor(stride);
  g.globalAlpha = 1;
  drawWeapon(progress, slash, stride);
  g.restore();
}
function drawWings() {
  for (let s of [-1, 1])
    for (let j = 0; j < 6; j++) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(
        s * (0.64 + j * 0.17 + Math.sin(t * 5 + j * 0.23) * 0.12),
      );
      const length = 75 - j * 5;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-s * 16, -length * 0.62, s * 4, -length);
      g.quadraticCurveTo(s * 8, -length * 0.48, 0, 0);
      g.fillStyle = "#050b19";
      g.fill();
      g.strokeStyle = "#68e6ff9f";
      g.stroke();
      g.restore();
    }
}
function drawWeapon(progress, slash, stride) {
  g.save();
  g.translate(
    p.x + face * ([15, 11, 16][id] - stride),
    p.y + [-6, -9, 1][id] + stride,
  );
  g.rotate(
    progress < 1
      ? p.aim + Math.PI / 2 + (id === HERO.RAVEN ? face * (progress - 0.5) * 3 : 0)
      : face * (0.87 - stride * 0.18),
  );
  if (id !== HERO.MORGLAN) g.translate(0, -6 - (id === HERO.WOLF ? slash * 6 : 0));
  if (id === HERO.MORGLAN) {
    glow(0, -10, 24, "#ff6000de");
    ring(0, -10, 6, "#ffcf6e");
    for (let i = 0; i < 6; i++)
      ring(
        Math.sin(i * 5 + t * 6) * 5,
        -12 - ((i * 3 + t * 29) % 19),
        3 - i * 0.35,
        "#ff7a1a",
      );
  } else drawBlade();
  g.restore();
}
function drawSparks() {
  g.save();
  g.globalCompositeOperation = "lighter";
  g.lineWidth = 1.8;
  for (const q of sparks) {
    g.globalAlpha = Math.min(1, q.life * 4);
    g.strokeStyle = q.color;
    g.beginPath();
    g.moveTo(q.x, q.y);
    g.lineTo(q.x - q.dx * 0.038, q.y - q.dy * 0.038);
    g.stroke();
  }
  g.restore();
}
function drawEffects() {
  // Limit overlapping feedback during area attacks, keeping warnings intact.
  let labelsLeft = 32;
  for (let f of fx) {
    if (
      typeof f.txt === "number" &&
      (!save.settings.numbers || --labelsLeft < 0)
    )
      continue;
    if (fx.length > 80 && f.col === "#ffd995") continue;
    if (!f.b && !visible(f.x, f.y, f.r + 50)) continue;
    g.globalAlpha = f.life / 0.28;
    g.strokeStyle = f.col;
    g.lineWidth = 3;
    if (f.txt)
      text(
        f.txt,
        f.x,
        f.y - 45 + f.life * 90,
        f.txt >= 300 ? 20 : 14,
        f.txt >= 300 ? "#ffe169" : f.col,
      );
    else if (f.b) drawStroke(f);
    else ring(f.x, f.y, f.r * (1 - f.life * 2), f.col, false);
  }
}
// A slash (arc), a bolt of lightning or a line from f to f.b.
function drawStroke(f) {
  let a = angle(f, f.b);
  g.beginPath();
  if (f.arc) {
    const sweep = 1 - f.life / 0.28;
    const end = a - f.arc + 2 * f.arc * Math.min(1, 0.28 + sweep * 2.2);
    const start = a - f.arc + f.arc * sweep * 0.8;
    const radius = f.r * (0.84 + 0.21 * sweep);
    g.arc(f.x, f.y, radius, start, end);
    g.save();
    g.lineWidth = 12;
    g.globalAlpha *= 0.28;
    g.stroke();
    g.restore();
    const tip = point(f, radius, end);
    glow(tip.x, tip.y, 23, f.col + "dd");
    g.strokeStyle = "#fffbf2";
  } else {
    g.moveTo(f.x, f.y);
    if (f.col === colors[HERO.WOLF])
      for (let j = 1; j < 6; j++)
        g.lineTo(
          f.x + ((f.b.x - f.x) * j) / 6 + Math.sin(j * 4) * 10,
          f.y + ((f.b.y - f.y) * j) / 6,
        );
    g.lineTo(f.b.x, f.b.y);
  }
  if (f.col === colors[HERO.WOLF]) {
    g.strokeStyle = "#095fff77";
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = "#82cfff";
    g.lineWidth = 2;
  }
  g.stroke();
  if (f.col === colors[HERO.RAVEN])
    for (let j = 0; j < 12; j++) {
      let q = point(f, f.r + j * 2, a + Math.sin(j) * f.arc);
      ring(q.x, q.y, 2, f.col);
    }
}
function drawHurtEdge() {
  const shade = g.createRadialGradient(
    W / 2,
    H / 2,
    32,
    W / 2,
    H / 2,
    Math.hypot(W, H) / 2,
  );
  shade.addColorStop(0, "transparent");
  shade.addColorStop(1, "rgba(234,16,25," + (inv - 0.32) * 3 + ")");
  box(0, 0, W, H, shade);
}
function drawStick() {
  ring(stick.x, stick.y, 43, "#ffffff66", false);
  let a = point(
    stick,
    Math.min(40, Math.hypot(stick.u, stick.v)),
    Math.atan2(stick.v, stick.u),
  );
  ring(a.x, a.y, 17, "#ffffff77");
}

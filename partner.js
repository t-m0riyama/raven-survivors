// Partner preferences persist per leader. All combat counters reset at sortie.
const supports = ["黒羽一閃", "迅雷斬", "疫炎弾"];
const aidText = [
  "敵の列を水刃で貫く",
  "青い雷で最大4体を貫く",
  "魔炎で周囲に疫病を付与",
];
const links = ["", "双極月蝕", "蒼炎月蝕", "雷獄葬炎"];
const linkGoal = 5;
let ally = null;
function canPair(n) {
  return Number.isInteger(n) && n !== id && !!save.open[n];
}
function partnerButton() {
  if (!save.open[id]) return "";
  const n = save.partners[id];
  return names.some((_, j) => canPair(j))
    ? `<button class="pair" onclick="choosePartner()">相棒　${canPair(n) ? names[n] : "単独出撃"}　›</button>`
    : "<small>ボスを撃破すると相棒を選べます</small>";
}
function choosePartner() {
  if (mode !== "select" || !save.open[id]) return;
  const options = names
    .map((name, n) =>
      canPair(n)
        ? `<button class="card" data-ally="${n}" style="border-color:${colors[n]}"><img height="76" src="${I[art[n]].src}"><b>${name}</b><small>${supports[n]} ／ ${aidText[n]}<br>連携奥義　${links[n + id]}</small></button>`
        : "",
    )
    .join("");
  screen(
    "partners",
    `<section class="party"><h2>${names[id]}の相棒</h2><small>援護が${linkGoal}回命中すると、次の奥義で自動連携<br>真覚醒中は追撃の威力が倍増</small>${options}<div><button data-ally="-1">単独出撃</button><button data-nav="select">戻る</button></div></section>`,
  );
  menu.scrollTop = 0;
}
menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-ally]");
  if (mode !== "partners" || !button) return;
  const n = Number(button.dataset.ally);
  if (n !== -1 && !canPair(n)) return;
  save.partners[id] = n;
  persist();
  selectHero(id);
});
function summon() {
  const n = save.partners[id];
  ally = canPair(n)
    ? {
        n,
        x: p.x - 50,
        y: p.y + 24,
        wait: 0.6,
        charge: 0,
        count: 0,
        casts: 0,
        strike: -1,
        dir: 1,
      }
    : null;
  if (ally) {
    burst(ally, colors[n], 22);
    cue("steel", 0.24, 1.35, 0.17, "summon");
  }
}
function aid(dt) {
  if (!ally) return;
  const a = ally,
    n = a.n;
  // Keep the support on the trailing flank without flipping on every strike.
  const follow = 1 - Math.exp(-dt * 7);
  a.x += (p.x - 48 - p.vx * 0.12 - a.x) * follow;
  a.y += (p.y + 32 - p.vy * 0.12 - a.y) * follow;
  if ((a.wait -= dt) > 0) return;
  a.wait = 0.12;
  let target,
    best = Infinity;
  for (const e of nearby(a, 285)) {
    const score = dist(e, a) - (e.b ? 500 : e.elite ? 300 : 0);
    if (score < best) {
      target = e;
      best = score;
    }
  }
  if (!target) return;
  a.wait = (awake ? 1.2 : 1.8) * (gifts.has(13) ? 0.65 : 1);
  a.dir = target.x >= a.x ? 1 : -1;
  a.strike = t;
  const power =
    (15 + 4 * L[0]) * (1 + 0.1 * village.build[2]) * (ascended ? 1.5 : 1);
  if (n === 0) {
    const dir = angle(a, target);
    effect(a, colors[n], 0, point(a, 310, dir));
    for (const e of nearby(a, 310)) {
      const theta = angle(a, e) - dir;
      if (Math.cos(theta) > 0 && Math.abs(Math.sin(theta) * dist(a, e)) < 23) {
        element(e, 0);
        hit(e, power);
      }
    }
  } else if (n === 1) chain(target, power, 4, a);
  else {
    effect(a, "#ff853f", 0, target);
    area(target, 74, power, "#ff6f35", true);
  }
  cue(["tide", "steel", "thunder"][n], 0.17, 1.35, 0, "support");
  a.casts++;
  if (a.charge < linkGoal && ++a.charge === linkGoal) {
    effect(a, "#ffd780", 32, null, "連携準備完了");
    cue("steel", 0.33, 1.65, 0.12, "ready");
  }
}
function linkedFinish(boost) {
  if (!ally || ally.charge < linkGoal) return;
  const a = ally;
  a.charge = 0;
  a.count++;
  a.strike = t;
  banner.partner = a.n;
  banner.label = links[id + a.n];
  msg = banner.label;
  // Preserve the leader's normal finisher, including its elemental effects.
  const radius = ascended ? 530 : 450;
  const bonus = (id === 0 ? 291 : 290) * boost * (ascended ? 1 : 0.5);
  area(p, radius, bonus, colors[a.n], a.n === 2);
  burst(a, colors[a.n], 36);
  cue(["tide", "thunder", "kick"][a.n], 0.47, 0.92, 0.24, "link");
}
function partnerStatus() {
  return ally
    ? `<br>相棒　${names[ally.n]} ／ ${supports[ally.n]} ${ally.casts}回<br>${links[id + ally.n]}　${ally.count}回`
    : "";
}
const allySprites = [];
function drawPartner() {
  if (!ally) return;
  const a = ally,
    n = a.n,
    ink = colors[n];
  const swing = Math.max(0, 1 - (t - a.strike) / 0.3),
    ready = a.charge === linkGoal;
  g.save();
  g.translate(a.x, a.y);
  g.lineWidth = 1;
  ring(0, 0, 17, ready ? "#ffd36a" : ink, false);
  if (ready) seal(0, 0, 21, "#ffd36aba", reduced ? 0 : -t);
  g.globalAlpha = 0.86;
  const img = I[art[n]];
  if (img.naturalWidth) {
    const tile = (allySprites[n] ??= layer(
      Math.round((96 * img.width) / img.height),
      96,
      (ctx) => ctx.drawImage(img, 0, 0, ctx.canvas.width, 96),
    ));
    g.save();
    g.translate(a.dir * swing * 8, -8 + (reduced ? 0 : Math.sin(t * 6) * 2));
    g.scale(n === 0 ? a.dir : -a.dir, 1);
    g.drawImage(tile, -tile.width / 4, -24, tile.width / 2, 48);
    g.restore();
  }
  g.globalAlpha = 1;
  text("◆", 0, -34, 10, ink);
  g.restore();
}
function drawLink() {
  const n = banner.partner;
  if (n === undefined || reduced) return;
  g.save();
  g.translate(banner.x, banner.y);
  g.globalAlpha = Math.min(1, cut * 3);
  const r = 40 + (1 - cut) * 285;
  for (let j = 0; j < 6; j++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    if (n === 0) g.arc(0, 0, r, cut, cut + 0.92);
    else if (n === 1) {
      g.moveTo(0, 0);
      for (let k = 1; k <= 10; k++)
        g.lineTo((r * k) / 10, Math.sin(k * 5 + j) * 13);
    } else glow(r, 0, 50, "#ff651fcc");
    g.strokeStyle = colors[n];
    g.lineWidth = 3;
    g.stroke();
  }
  g.restore();
}

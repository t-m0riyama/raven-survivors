// All pact state belongs to a single expedition.
// Numbers of bargains.
const DEAL = {
  BLOOD: 0,
  DEMON: 1,
  UNDYING: 2,
  GREED: 3,
};
const bargains = [
  [
    "血の契約",
    "与えるダメージ ×1.8",
    "最大HPが半分。現在HPも上限まで低下",
    "#ff8787",
  ],
  ["悪魔の契約", "攻撃の発動頻度 ×2", "毎秒HP −1。残り1で停止", "#dd9aff"],
  [
    "不死の契約",
    "HP50%で一度復活。永続強化と併用可",
    "獲得経験値 −30%",
    "#8ce9ff",
  ],
  ["強欲の契約", "以降の獲得金貨 ×3", "通常敵の出現頻度 ×1.5", "#ffd579"],
];
const altarTimes = [45, 125, 215];
let deals, altar, nextRite, secondLife, drainAt;
function resetPacts() {
  deals = new Set();
  altar = null;
  nextRite = 0;
  secondLife = false;
  drainAt = Infinity;
}
function hpGain() {
  return soulMax(soul.baseHP + 25) - p.max;
}
function tickPacts() {
  if (t >= drainAt) {
    if (p.hp > 1) p.hp = Math.max(1, p.hp - 1);
    drainAt += 1;
  }
  if (altar && t >= altar.until) altar = null;
  if (deals.size >= 2) return;
  while (nextRite < altarTimes.length && t >= altarTimes[nextRite]) {
    const until = altarTimes[nextRite++] + 45;
    if (t >= until) continue;
    const dir = Math.hypot(p.vx, p.vy) > 15 ? Math.atan2(p.vy, p.vx) : -0.7;
    altar = { ...point(p, 145, dir), until };
    announce("悪魔の祭壇　◆　接近で契約");
    cue("thunder", 0.3, 0.66, 0, "altar");
    mapAt = -1;
  }
}
function pactLabel(i) {
  return bargains[i][0] + (i === DEAL.UNDYING && secondLife ? "（使用済）" : "");
}
function pactSummary(verbose = false) {
  return [...deals]
    .map(
      (i) =>
        pactLabel(i) +
        (verbose ? "　" + bargains[i][1] + " ／ " + bargains[i][2] : ""),
    )
    .join(verbose ? "<br>" : "・");
}
function offerPacts() {
  const cards = bargains
    .map(([name, gain, cost, color], i) =>
      deals.has(i)
        ? ""
        : `<button class="card" data-pact="${i}" style="border-left-color:${color}"><b style="color:${color}">${name}</b><small>${gain}<br><span style="color:#ffa599">代償　${cost}</span></small></button>`,
    )
    .join("");
  screen(
    "pact",
    `<section class="shrine"><h2>悪魔の祭壇</h2><small>この戦闘のみ・解除不可　契約 ${deals.size}/2<br>${pactSummary() || "力を求めるなら、代償を選べ"}</small>${cards}<button data-pact="-1">契約せず立ち去る</button></section>`,
  );
  menu.scrollTop = 0;
}
function signPact(i) {
  if (
    mode !== "pact" ||
    !altar ||
    deals.size >= 2 ||
    deals.has(i) ||
    !(i === -1 || bargains[i])
  )
    return;
  altar = null;
  mapAt = -1;
  if (i >= 0) {
    deals.add(i);
    if (i === DEAL.BLOOD) {
      p.max = soulMax(soul.baseHP);
      p.hp = Math.min(p.hp, p.max);
    }
    if (i === DEAL.DEMON) drainAt = t + 1;
    burst(p, bargains[i][3], 38);
    cue("thunder", 0.52, 0.7, 0, "pact");
    cue("steel", 0.32, 0.75, 0.1, "oath");
    announce(bargains[i][0] + "　成立");
  }
  rejoin();
}
menu.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-pact]");
  if (btn) signPact(Number(btn.dataset.pact));
});
function drawAltar() {
  if (!altar || !visible(altar.x, altar.y, 90)) return;
  const { x, y } = altar,
    phase = reduced ? 0 : t;
  g.save();
  glow(x, y - 18, 76, "#9b32dca6");
  seal(x, y, 45, "#e2afff", phase * 0.65);
  box(x - 23, y - 3, 46, 8, "#796180");
  box(x - 15, y - 25, 30, 22, "#2c1e38");
  box(x - 20, y - 28, 40, 5, "#c5a277");
  sprite("pact", x, y - 47 + 3 * Math.sin(phase * 3), 40);
  text("◆ 祭壇 " + Math.ceil(altar.until - t) + "秒", x, y + 26, 13, "#ffe8ff");
  g.restore();
}

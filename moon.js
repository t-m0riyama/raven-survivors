// The selected moon is fixed for a run. Older saves contain normal runs only.
const moons = [
  {
    name: "通常",
    ink: "#f5d69d",
    hp: 1,
    power: 1,
    speed: 1,
    gold: 1,
    pattern: "標準の敵とボス　／　通常の装備抽選",
  },
  {
    name: "血月",
    ink: "#ff887e",
    hp: 1.65,
    power: 1.35,
    speed: 1.12,
    gold: 1.5,
    pattern: "王の三連撃　／　装備を2回抽選し上位を獲得",
  },
  {
    name: "冥月",
    ink: "#ce9fff",
    hp: 2.4,
    power: 1.65,
    speed: 1.25,
    gold: 2,
    pattern: "三連撃・追撃突進・冥蝕　／　装備は3回抽選",
  },
];
const emptyScore = () => ({ wins: 0, best: 0, time: 0, record: 0 });
save.scores ??= [
  { wins: save.wins, best: save.best, time: save.time, record: save.record },
  emptyScore(),
  emptyScore(),
];
function availableMoon(n) {
  return n === 0 || n === 1 || (n === 2 && save.scores[1].wins > 0);
}
let moon = availableMoon(save.moon) ? save.moon : 0;
let omens = [],
  nextEclipse = 60;
function moonStats(n) {
  const v = save.scores[n];
  return `生存 ${clock(v.time)}　最多撃破 ${v.best}　勝利 ${v.wins}`;
}
function moonMenu() {
  if (!["title", "end"].includes(mode)) return;
  screen(
    "moons",
    `<section class="moons"><h2>月を選ぶ</h2><small>難易度別の戦績　／　装備・金貨・仲間は共通</small>
    ${moons
      .map(
        (
          m,
          n,
        ) => `<button class="card" style="border-color:${m.ink}" data-moon="${n}" ${availableMoon(n) ? "" : "disabled"}>
    <b style="color:${m.ink}">☾　${m.name} ${n === moon ? "・選択中" : ""}</b><strong>金貨 ×${m.gold}</strong>
    <small>敵HP ×${m.hp}　攻撃 ×${m.power}　移動 ×${m.speed}<br>${m.pattern}<br>${availableMoon(n) ? moonStats(n) : "血月クリアで解放"}</small></button>`,
      )
      .join("")}
    <button data-nav="home">タイトルへ戻る</button></section>`,
  );
  menu.scrollTop = 0;
}
menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-moon]");
  if (mode !== "moons" || !button) return;
  const n = Number(button.dataset.moon);
  if (!availableMoon(n)) return;
  moon = save.moon = n;
  persist();
  title();
});
function recordMoon(win) {
  const score = save.scores[moon];
  score.best = Math.max(score.best, kills);
  score.time = Math.max(score.time, t);
  score.record = Math.max(score.record, peak);
  if (win) score.wins++;
}
function resetMoon() {
  omens = [];
  nextEclipse = 60;
}
// Each strike locks the player's position only once, at the start of its warning.
function markStrike(delay, radius, damage, eclipse = false) {
  omens.push({
    start: t + delay,
    radius,
    damage,
    eclipse,
    wind: eclipse ? 1.2 : 0.88,
  });
}
function tickMoon() {
  if (!moon) return;
  if (moon === 2 && t >= nextEclipse) {
    nextEclipse = (Math.floor(t / 60) + 1) * 60;
    for (let j = 0; j < 3; j++) markStrike(j * 0.8, 65, 13, true);
    announce("冥蝕　足元から離れろ");
  }
  for (const q of omens) {
    if (t < q.start) continue;
    if (q.x === undefined) {
      q.x = p.x;
      q.y = p.y;
    }
    if (t < q.start + q.wind) continue;
    const color = q.eclipse ? "#cd82ff" : "#ff694a";
    burst(q, color, 12);
    effect(q, color, q.radius);
    if (dist(q) <= q.radius) hurt(q.damage);
    cue("thunder", 0.26, 0.82, 0, "moon");
    q.done = true;
  }
  omens = omens.filter((q) => !q.done);
}
function drawOmens() {
  for (const q of omens) {
    if (q.x === undefined) continue;
    const ink = q.eclipse ? "#da96ff" : "#ff7357";
    ring(q.x, q.y, q.radius, ink + "40");
    ring(q.x, q.y, q.radius, ink, false);
    ring(
      q.x,
      q.y,
      q.radius * Math.min(1, (t - q.start) / q.wind),
      "#fff6ce",
      false,
    );
    text(q.eclipse ? "冥蝕" : "王撃", q.x, q.y - q.radius + 16, 12, "#fff6ce");
  }
}

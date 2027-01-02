save.training ??= names.map(() => ({ xp: 0, levels: [0, 0, 0], rune: -1 }));
function training(change = -1, rune = -1) {
  const a = save.training[id],
    points = () => Math.floor(a.xp / 100) - a.levels.reduce((x, y) => x + y, 0);
  if (change === 3) a.levels.fill(0);
  else if (change >= 0 && points() > 0 && a.levels[change] < 2)
    a.levels[change]++;
  if (rune >= 0 && a.xp >= 100 * (rune + 1))
    a.rune = a.rune === rune ? -1 : rune;
  persist();
  const render = () => screen(
    "hub",
    `<section class="hub"><h2>${names[id]}の修練</h2><small>熟練度 ${a.xp}　残り ${points()} pt<br>100体ごとに1 pt</small>
 ${["攻撃 ＋6%", "防御・HP ＋15", "覚醒時間 ＋1秒"].map((v, i) => `<button onclick="training(${i})" ${points() && a.levels[i] < 2 ? "" : "disabled"}>${v}　${a.levels[i]}/2</button>`).join("")}
 <button onclick="training(3)">振り直す</button><h3>ルーン ・ 1枠</h3>
 ${[["潮騒・移動＋10%", "青雷・攻速＋10%", "疫王・HP＋25"][id], "月光・経験値＋15%", "残響・ヒート＋20%"].map((v, i) => `<button onclick="training(-1,${i})" ${a.xp < 100 * (i + 1) ? "disabled" : ""}>${a.rune === i ? "◆ " : ""}${v}　${100 * (i + 1)}体</button>`).join("")}
 <button data-nav="select">戻る</button></section>`,
  );
  change < 0 && rune < 0 ? render() : refresh(render);
}
function applyTraining() {
  const { levels, rune } = save.training[id];
  gearStats[STAT.POWER] += levels[0] * 6;
  gearStats[STAT.MAX_HP] += levels[1] * 15 + save.village.build[1] * 5;
  gearStats[STAT.AWAKENING] += levels[2];
  if (rune === 0) gearStats[[STAT.MOVE, STAT.HASTE, STAT.MAX_HP][id]] += [10, 10, 25][id];
  if (rune === 1) gearStats[STAT.XP] += 15;
  if (rune === 2) gearStats[STAT.HEAT] += 20;
}

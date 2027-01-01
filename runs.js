let runKind = 0,
  floorIndex = 0,
  nextBoss = 1;
const modes = [
  "通常戦",
  "無限回廊",
  "ボスラッシュ",
  "呪い・回復禁止",
  "呪い・覚醒禁止",
  "呪い・最大HP1",
  "⚔ 冥界大戦",
];
const WAR=6;
function warUnlocked(){return save.wins>0 || save.scores.some(s=>s.wins>0)}
save.challenges ??= modes.map(() => ({ wins: 0, best: 0 }));
save.challenges[WAR] ??= {wins:0,best:0};
function routes() {
  screen(
    "hub",
    `<section class="hub"><h2>戦場を選択</h2><small>難易度　☾ ${moons[moon].name}（タイトルで変更）</small>${modes.map((v, i) => i===WAR&&!warUnlocked() ? '<button disabled>⚔ 冥界大戦<small>通常戦を1回クリアで解放</small></button>' : `<button onclick="prepare(${i},'routes')">${v}<small>${i === 1 ? "最高到達層 " + (combineRecords(1, -1, -1).best.floor?.v ?? "—") : i === 2 && combineRecords(2, -1, -1).best.fast ? "最速 " + valueText("fast", combineRecords(2, -1, -1).best.fast.v) : i ? save.challenges[i].wins + "勝 ・ 最多撃破 " + save.challenges[i].best : "5分後に王が出現"}</small></button>`).join("")}<button data-nav="home">戻る</button></section>`,
  );
}
function noHeal() {
  return runKind === 3;
}
function heal(n) {
  if (!noHeal()) {
    const before = p.hp;
    p.hp = Math.min(p.max, p.hp + n);
    healed += p.hp - before;
  }
}
function scaling() {
  return 1.3 ** floorIndex;
}
function spawning() {
  if(war)return false;
  return runKind === 1 ? !stage : runKind !== 2 && t < 300;
}
function advanceStages() {
  if(war)return fortTick();
  if (runKind === 1) return corridor();
  if (runKind === 2) {
    if (stage < 4 && t >= nextBoss && !foes.some((e) => e.b)) {
      enemy([3, 1, 4, 2][stage++]);
      nextBoss = Infinity;
    }
    return;
  }
  if (stage === 0 && t >= 150 + floorIndex * 300) {
    enemy(middleBoss());
    stage++;
  }
  if (stage === 1 && t >= 300 + floorIndex * 300) {
    enemy(2);
    stage++;
  }
}

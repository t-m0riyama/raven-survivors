let runKind = 0,
  floorIndex = 0,
  nextBoss = 1;
// Numbers of modes, kept in saves: only ever append.
const RUN = {
  NORMAL: 0,
  CORRIDOR: 1,
  BOSS_RUSH: 2,
  NO_HEAL: 3,
  NO_AWAKENING: 4,
  ONE_HP: 5,
  WAR: 6,
};
const modes = [
  "通常戦",
  "無限回廊",
  "ボスラッシュ",
  "呪い・回復禁止",
  "呪い・覚醒禁止",
  "呪い・最大HP1",
  "⚔ 冥界大戦",
];
const WAR = RUN.WAR;
function warUnlocked(){return save.wins>0 || save.scores.some(s=>s.wins>0)}
save.challenges ??= modes.map(() => ({ wins: 0, best: 0 }));
save.challenges[WAR] ??= {wins:0,best:0};
function routes() {
  screen(
    "hub",
    `<section class="hub"><h2>戦場を選択</h2><small>難易度　☾ ${moons[moon].name}（タイトルで変更）</small>${modes.map((v, i) => i===WAR&&!warUnlocked() ? '<button disabled>⚔ 冥界大戦<small>通常戦を1回クリアで解放</small></button>' : `<button onclick="prepare(${i},'routes')">${v}<small>${i === RUN.CORRIDOR ? "最高到達層 " + (combineRecords(RUN.CORRIDOR, -1, -1).best.floor?.v ?? "—") : i === RUN.BOSS_RUSH && combineRecords(RUN.BOSS_RUSH, -1, -1).best.fast ? "最速 " + valueText("fast", combineRecords(RUN.BOSS_RUSH, -1, -1).best.fast.v) : i ? save.challenges[i].wins + "勝 ・ 最多撃破 " + save.challenges[i].best : "5分後に王が出現"}</small></button>`).join("")}<button data-nav="home">戻る</button></section>`,
  );
}
function noHeal() {
  return runKind === RUN.NO_HEAL;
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
  return runKind === RUN.CORRIDOR ? !stage : runKind !== RUN.BOSS_RUSH && t < 300;
}
function advanceStages() {
  if(war)return fortTick();
  if (runKind === RUN.CORRIDOR) return corridor();
  if (runKind === RUN.BOSS_RUSH) {
    if (stage < 4 && t >= nextBoss && !foes.some((e) => e.b)) {
      enemy([BOSS.GALD, BOSS.WOLF, BOSS.VESPER, BOSS.MORGLAN][stage++]);
      nextBoss = Infinity;
    }
    return;
  }
  if (stage === 0 && t >= 150 + floorIndex * 300) {
    enemy(middleBoss());
    stage++;
  }
  if (stage === 1 && t >= 300 + floorIndex * 300) {
    enemy(BOSS.MORGLAN);
    stage++;
  }
}

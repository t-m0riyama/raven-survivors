// Numbers of bosses, kept in saves and shared with the basic forms (FORM). The first two
// become playable and have the same number as a HERO.
const BOSS = {
  WOLF: 1,
  MORGLAN: 2,
  GALD: 3,
  VESPER: 4,
};
const bosses = ["", "アイン・ウォルフ", "モルグラン", "ガルド", "ヴェスパー"];
const bossArt = ["", "a", "m", "golem", "vampire"];
const phases = ["", "魔角覚醒", "王冠崩壊", "溶岩化", "吸血女王"];
const parts = ["", "魔角", "王冠", "岩の拳", "翼"];
function middleBoss() {
  return !save.open[HERO.WOLF] ? BOSS.WOLF : [BOSS.WOLF, BOSS.GALD, BOSS.VESPER][Math.floor(Math.random() * 3)];
}
function breakPart(e, n) {
  if (e.broken) return;
  // Break by attacking a boss during a telegraphed move.
  if (e.warn > 0 || e.dash > 0) e.fracture = (e.fracture || 0) + n;
  if (e.fracture >= e.max * (gifts.has(GIFT.CRUSHER) ? 0.07 : 0.14)) {
    e.broken = true;
    e.exposed = t + 3;
    burst(e, "#ffd674", 26);
    effect(e, "#ffea9a", 50, null, parts[e.b] + "破壊");
  }
}
function bossCast(e) {
  if (e.b === BOSS.GALD) {
    const r = e.broken ? 70 : 105;
    if (dist(e.target) < r) hurt(23, e);
    effect(e.target, "#ff9b5c", r);
    burst(e.target, "#ff754a", 24);
    if (e.rage && !e.broken) zone(e.target, r, true);
  } else {
    if (dist(e.target) < 58) {
      const hp = p.hp;
      hurt(15, e);
      if (!e.broken) e.hp = Math.min(e.max, e.hp + (hp - p.hp) * 5);
    }
    if (!e.broken) Object.assign(e, point(p, 135, rand()));
    const count = e.broken ? 1 : e.rage ? 5 : 3;
    for (let j = 0; runKind !== RUN.BOSS_RUSH && j < count && foes.length < (war?120:165); j++) {
      const q = point(e, 46, (j * 6.28) / count);
      recruit(ROLE.ASSASSIN, q.x, q.y);
    }
  }
}

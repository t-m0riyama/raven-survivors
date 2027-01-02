// Numbers of kinds, the special enemies; undefined is an ordinary MOB.
const ROLE = {
  NECROMANCER: 1,
  BOMBER: 2,
  SHIELD: 3,
  ASSASSIN: 4,
  COMMANDER: 5,
};
const kinds = ["", "死霊術師", "火薬鬼", "盾兵", "暗殺者", "司令官"];
let nextWave, corpses, leaders;
function resetWave() {
  nextWave = 24;
  corpses = [];
  leaders = [];
}
function recruit(role, x, y) {
  enemy();
  const e = foes.at(-1);
  Object.assign(e, {
    role,
    x,
    y,
    k: [0, MOB.MAGE, MOB.SKELETON, MOB.ARMORED, MOB.BAT, MOB.ARMORED][role],
    s: [0, 52, 85, 41, 94, 45][role],
    spell: t + 2,
  });
  e.hp = e.max =
    (role === ROLE.COMMANDER ? 180 : role === ROLE.NECROMANCER ? 95 : 52) *
    growth(difficulty()) *
    moons[moon].hp *
    scaling();
  return e;
}
function waveTick() {
  leaders = foes.filter((e) => e.role === ROLE.COMMANDER && e.hp > 0);
  if (t < nextWave || !spawning()) return;
  const wave = Math.floor(t / 24);
  nextWave = (wave + 1) * 24;
  const dir = rand();
  for (let j = 0; j < 10 + Math.min(8, floorIndex) && foes.length < (war?119:165); j++) {
    const q = point(p, 235, wave % 2 ? dir + j * 0.628 : dir + (j - 5) * 0.18);
    recruit(1 + ((wave + j) % 5), q.x, q.y);
  }
  announce(wave % 2 ? "包囲陣　司令官を討て" : "突撃陣　死霊術師を狙え");
}
function tactics(e, d) {
  if (e.role === ROLE.SHIELD && (!e.turn || e.turn < t)) {
    e.guard = angle(e, p);
    e.turn = t + 1.5;
  }
  if (e.role === ROLE.NECROMANCER && e.spell < t && corpses.length && foes.length < (war?119:165)) {
    const body = corpses.pop();
    e.spell = t + 4;
    enemy();
    Object.assign(foes.at(-1), { ...body, raised: true, master: e });
    effect(e, "#bd78ff", 0, body);
  }
  if (e.master && e.master.hp <= 0) e.hp = 0;
  if (e.role === ROLE.BOMBER && d < 75 && !e.fuse) {
    e.fuse = t + 0.88;
    e.warn = 0;
  }
  if (e.fuse && t >= e.fuse) {
    e.hp = 0;
    effect(e, "#ff762e", 96);
    burst(e, "#ff7221", 20);
    if (d < 96) hurt(mobDamage(14), e);
    for (const q of foes) if (q !== e && dist(q, e) < 96) hit(q, 80);
  }
  if (e.role === ROLE.ASSASSIN && e.spell < t && d < 240 && !e.warn) {
    e.spell = t + 6;
    Object.assign(e, point(p, 95, Math.atan2(p.vy, p.vx) + Math.PI));
    e.warn = 0.8;
    e.dir = angle(e, p);
    e.target = { x: p.x, y: p.y };
  }
  if (!e.b) e.commanded = leaders.some((f) => f !== e && dist(f, e) < 135);
}
function drawRole(e) {
  const { x, y, role } = e;
  if (role === ROLE.COMMANDER) ring(x, y, 135, "#ffb84658", false);
  if (e.fuse) ring(x, y, 96, "#ff531457");
  if (role === ROLE.SHIELD) {
    const q = point(e, 19, e.guard);
    text("⬟", q.x, q.y + 5, 19, "#d5dfef");
  }
  if (role)
    text(
      e.rider ? "黒騎兵" : kinds[role],
      x,
      y - 36,
      11,
      ["", "#d7a3ff", "#ff9378", "#b4dfff", "#ffb6ef", "#ffe682"][role],
    );
}

// A fort owns its buildings. Buildings are indexed for attacks, never placed in
// foes: destroying a gate must not award a kill, experience, or a boss soul.
const fortDistance = 10600;
const fortNames = ["鉄壁城", "黒翼城", "冥王城"];
const banners = ["黒羽騎士団", "蒼雷騎兵団", "不死の冥王軍"];
const orders = ["黒羽総攻撃", "雷神突撃", "死者の行進"];
// Numbers of formations and of the data-formation buttons.
const FORMATION = {
  CIRCLE: 0,
  ARROW: 1,
  CRANE: 2,
};
const formations = ["円陣", "鋒矢", "鶴翼"];
const reinforcements = [
  [
    "重装歩兵隊｜盾兵12人・全軍HP＋15%",
    "王国弓兵隊｜弓兵12人・射程＋20%",
    "精鋭騎兵隊｜騎兵12人・突撃＋30%",
  ],
  [
    "剣士隊｜剣士12人・全軍攻撃力＋15%",
    "魔術師隊｜魔術師12人・魔法範囲＋25%",
    "補給部隊｜最大24人復活・全軍HP30%回復",
  ],
];
let war = null;
function warBossName(b) {
  return war && id === HERO.MORGLAN && b === BOSS.MORGLAN ? "月蝕の影・モルグラン" : bosses[b];
}
function makeFort(i) {
  const y = -fortDistance * (i + 1);
  const building = (kind, x, dy, life) => {
    const max = Math.round(life * (1 + (moons[moon].hp - 1) * 0.55));
    return { kind, x, y: y + dy, hp: max, max, building: true, next: 0 };
  };
  const gate = building("城門", 0, 0, [8100, 18500, 30000][i]);
  const towers = [-1, 1].map((s) =>
    building(i ? "魔力塔" : "弓塔", s * 158, 64, [1000, 2400, 5000][i]),
  );
  const parts = [gate, ...towers];
  if (i === 1) parts.push(building("投石機", 0, 170, 1800));
  return { x: 0, y, i, gate, towers, parts, captured: false, guard: false };
}
function resetWar() {
  war = null;
  if (runKind !== WAR) return;
  const forts = fortNames.map((_, i) => makeFort(i));
  war = {
    forts,
    fort: forts[0],
    taken: 0,
    units: [],
    stock: 0,
    reserve: 0,
    cycle: 0,
    formation: FORMATION.CIRCLE,
    ready: 0,
    morale: 0,
    orders: 0,
    until: 0,
    peak: 0,
    deaths: 0,
    kills: 0,
    perks: new Set(), // reinforcements taken, as fort * 3 + choice; unrelated to PERK
    heading: -Math.PI / 2,
    think: 0,
    wave: 0,
    spawn: 0,
    raid: 0,
    shots: [],
    defeated: false,
    counter: false,
    charge: false,
    glory: 0,
  };
  addTroops(TROOP.SHIELD, 6);
  addTroops(TROOP.SWORD, 6);
  announce(banners[id] + "　北へ進軍");
}
function warGoal() {
  const f = war.fort;
  if (f.captured) return "制圧";
  if (f.guard) return "守将を討て";
  if (dist(f) > 400) return "北へ " + Math.ceil(dist(f) / 10) + "m";
  if (shielded(f))
    return "魔力塔を破壊 " + f.towers.filter((q) => q.hp <= 0).length + "/2";
  return "城門 " + Math.ceil((100 * f.gate.hp) / f.gate.max) + "%";
}
function shielded(f) {
  return f.i === 2 && f.towers.some((q) => q.hp > 0);
}
function warLimit(q) {
  q.x = Math.max(-355, Math.min(355, q.x));
  const f = war.fort;
  const edge = f.y + (f.gate.hp > 0 ? 35 : -200);
  q.y = Math.max(edge, Math.min(150, q.y));
}
function warDifficulty() {
  return Math.min(
    1,
    (war.taken +
      Math.min(1, Math.max(0, 1 - (p.y - war.fort.y) / fortDistance))) /
      3,
  );
}
function warSpawn() {
  if (foes.length >= 119) return;
  const lane = war.taken;
  if (t >= war.spawn) {
    war.spawn = t + [0.42, 0.3, 0.22][lane];
    enemy();
    const e = foes.at(-1);
    Object.assign(e, {
      x: p.x + Math.random() * 420 - 210,
      y: p.y - (Math.random() < 0.85 ? 310 : -220),
    });
    warLimit(e);
  }
  if (t < war.wave) return;
  war.wave = t + 14;
  war.raid++;
  for (let j = 0; j < 8 + lane * 2 && foes.length < 119; j++) {
    const role = j === 0
        ? ROLE.COMMANDER
        : lane === 0
          ? ROLE.SHIELD
          : [ROLE.NECROMANCER, ROLE.ASSASSIN, ROLE.SHIELD, ROLE.BOMBER][j % 4];
    const e = recruit(
      role,
      p.x + ((j % 7) - 3) * 40,
      p.y - 290 - 38 * Math.floor(j / 7),
    );
    if (lane && j % 4 === 1) {
      e.rider = true;
      e.s = 122;
      e.k = MOB.BAT;
    }
    warLimit(e);
  }
  if (war.raid % 3 === 0 && foes.length < 119) elite(1 + (war.raid % 5));
}
function fortTick() {
  const f = war.fort;

  warSpawn();
  for (const part of f.parts) {
    if (part.hp <= 0 || part === f.gate || dist(part) > 360 || part.next > t)
      continue;
    const heavy = part.kind === "投石機",
      arrow = part.kind === "弓塔";
    part.next = t + (heavy ? 4 : arrow ? 2.2 : 3);
    const target = war.units.find((q) => q.count && dist(q, part) < 240) || p;
    if (arrow) {
      const dir = angle(part, target);
      bolts.push({
        x: part.x,
        y: part.y,
        dir,
        life: 3,
        speed: 175,
        source: part,
      });
    } else
      war.shots.push({
        x: target.x,
        y: target.y,
        at: t + (heavy ? 1.7 : 1.2),
        radius: heavy ? 92 : 54,
        damage: heavy ? 19 : 12,
      });
  }
  for (const shot of war.shots)
    if (t >= shot.at) {
      if (dist(shot) < shot.radius) hurt(shot.damage);
      for (const q of war.units)
        if (q.count && dist(shot, q) < shot.radius) wound(q, shot.damage * 3);
      effect(shot, "#ff7b56", shot.radius);
      burst(shot, "#ff8531", 10);
    }
  war.shots = war.shots.filter((a) => a.at > t);
}
function indexBuildings(closest, min) {
  const f = war.fort;
  for (const b of f.parts) {
    if (b.hp <= 0 || (b === f.gate && shielded(f))) continue;
    const d = dist(b);
    if (d > 600) continue;
    const key = cell(b.x, b.y);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(b);
    if (d < min || (d < 108 && b === f.gate)) {
      closest = b;
      min = d;
    }
  }
  return closest;
}
function siegeHit(b, power, army) {
  if (b.hp <= 0 || (b === war.fort.gate && shielded(war.fort))) return;
  // Siege damage is separate from weapon damage so equipment cannot skip a siege.
  const damage = army ? power : Math.min(60, power * attackFactor() * 0.45);
  b.hp = Math.max(0, b.hp - damage);
  b.flash = t + 0.1;
  if (!b.hp) {
    burst(b, "#ffc555", 36);
    effect(b, "#ffd782", 82);
    announce(b.kind + "　破壊");
    if (b === war.fort.gate) {
      war.morale += 20;
      war.fort.collapse = t;
    }
  }
}
function releaseGuard() {
  const f = war.fort;
  if (f.gate.hp > 0 || f.guard) return;
  f.guard = true;
  // Reserve a place for the guard even if a splitting elite filled the last slot.
  if (foes.length >= 120) foes.pop();
  enemy([BOSS.GALD, BOSS.VESPER, BOSS.MORGLAN][f.i]);
  const e = foes.at(-1);
  Object.assign(e, { x: 0, y: f.y - 65 });
  e.hp = e.max = Math.round([14500, 31000, 73000][f.i] * moons[moon].hp);
}
function captureFort() {
  const f = war.fort;
  f.captured = true;
  f.takenAt = t;
  war.taken++;
  war.defeated = false;
  foes = [];
  bolts = [];
  omens = [];
  zones = [];
  feathers = [];
  corpses = [];
  war.shots = [];
  for (const q of war.units) q.target = null;
  if (id === HERO.MORGLAN) judgment.flames = [];
  for (const d of drops) d.pull = true;
  for (const c of chests) Object.assign(c, { x: p.x, y: p.y });
  mapAt = -1;
  announce(fortNames[f.i] + "　制圧");
  if (f.i === 2) {
    loot(3, true, 200);
    end(true);
  } else offerSoul();
}
function offerReinforcements() {
  const f = war.fort;
  screen(
    "reinforce",
    `<section class="hub muster"><small>${banners[id]}　／　${troopCount()}人</small>
  <h2>⚑ ${fortNames[f.i]} 制圧</h2><p>増援を選択</p>
  <div class="cards">${reinforcements[f.i].map((s, i) => `<button class="card" data-force="${i}">${s.split("｜")[0]}<small>${s.split("｜")[1]}</small></button>`).join("")}</div>
  <small>制圧報酬　金貨 ${[50, 100][f.i]} ＋ 上位宝箱<br>兵力上限120人。満員でも能力強化は有効。</small></section>`,
  );
}
menu.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-force]");
  if (mode !== "reinforce" || !b || !menu.contains(b)) return;
  const n = +b.dataset.force,
    i = war.fort.i;
  war.perks.add(i * 3 + n);
  if (i === 0 && n === 0) for (const q of war.units) q.hp *= 1.15;
  if (i === 1 && n === 2) {
    reviveTroops(24);
    healTroops(0.3);
  } else
    addTroops(
      [
        [TROOP.SHIELD, TROOP.BOW, TROOP.CAVALRY],
        [TROOP.SWORD, TROOP.MAGE],
      ][i][n],
      12,
    );
  loot(2, false, [50, 100][i]);
  war.fort = war.forts[war.taken];
  war.wave = t + 5;
  rejoin();
  announce("次の目標　" + fortNames[war.taken]);
});
function warStats() {
  return {
    strength: war.peak,
    armyKills: war.kills,
    forts: war.taken,
    commands: war.orders,
    losses: war.deaths,
    survivors: troopCount(),
  };
}
function warReport(r = warStats()) {
  return `<small>制圧 ${r.forts}/3　最大兵力 ${r.strength}人　軍団撃破 ${r.armyKills}<br>号令 ${r.commands}回　戦死 ${r.losses}人　生存 ${r.survivors}人</small>`;
}

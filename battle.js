// The fight: enemies, attacks, damage and update(), which advances it by one step.
// Numbers of eliteNames; 0 or undefined is an ordinary enemy.
const ELITE = {
  BLOOD_MOON: 1,
  SPLITTER: 2,
  UNDYING: 3,
  GOLDEN_WING: 4,
  OVERLORD: 5,
};
const eliteNames = [
  "",
  "血月種",
  "分裂種",
  "不死種",
  "金翼の希少種",
  "覇王種",
];
const ascendGoal = 50;
const ascensions = ["蒼翼・水月", "蒼雷・魔角", "疫炎の覇王"];
const grandArts = ["天海月蝕", "蒼雷断罪陣", "滅界疫炎"];
let ascended, awakeKills, ascents, awakeDuration;
function awakenKill() {
  if (!awake) {
    heat = Math.min(100, heat + 4 * (1 + 0.2 * L[SKILL.HEAT] + gearStats[STAT.HEAT] / 100));
    return;
  }
  if (ascended || ++awakeKills < ascendGoal) return;
  ascended = true;
  ascents++;
  awake += 6;
  awakeDuration = awake;
  cd[0] = 0;
  spectacle(id, ascensions[id]);
  cue("steel", 0.38, 1.26, 0.19, "ascend");
}
function elite(type) {
  enemy();
  const e = foes.at(-1);
  e.elite = type;
  e.max *= type === ELITE.OVERLORD ? 12 : 6;
  e.hp = e.max;
  if (type === ELITE.OVERLORD) {
    e.k = MOB.ARMORED;
    e.s = 35;
  }
  if (type === ELITE.GOLDEN_WING) e.s = 109;
  announce(eliteNames[type] + "　出現");
}
function tally(e) {
  combo = t - lastKill <= 3 ? combo + 1 : 1;
  lastKill = t;
  peak = Math.max(peak, combo);
  const next = [10, 30, 50, 100, 200].filter((n) => combo >= n).length;
  if (next > rank) {
    cue("steel", 0.3, 0.85 + next * 0.19, 0, "combo");
    burst(p, "#ffcf64", 12);
  }
  rank = next;
  if (!e.b && !e.elite && ++normalKills % 10 === 0) earn(1);
  if (e.elite === ELITE.SPLITTER)
    for (let j = 0; j < 3 && (!war || foes.length<120); j++) {
      enemy();
      Object.assign(foes.at(-1), point(e, 32, j * 2.094), {
        k: e.k,
        small: true,
        hp: e.max / 18,
        max: e.max / 18,
      });
    }
  if (e.elite || (!war && runKind !== RUN.CORRIDOR && e.b && e.b !== BOSS.MORGLAN))
    chests.push({
      x: e.x,
      y: e.y,
      tier: e.b ? 2 : [0, 0, 0, 1, 2, 3][e.elite],
    });
}
function announce(s) {
  msg = s;
  notice = 2;
}
let bolts = [];
const difficulty = () => war ? warDifficulty() : Math.min(1, t / 300);
const mobDamage = (n) => Math.round(n * (1 + difficulty()));
// How an enemy looks and attacks (k), in the order of moves. Bosses are BOSS here and have no entry there.
const MOB = {
  SKELETON: 0,
  BAT: 1,
  ARMORED: 2,
  MAGE: 3,
  BOSS: 4,
};
const moves = [
  { range: 65, wind: 0.46, delay: 1.65 },
  { range: 165, wind: 0.56, delay: 3.4 },
  { range: 91, wind: 0.85, delay: 3 },
  { range: 290, wind: 1, delay: 4.6 },
];
function mobAttack(e, d, a) {
  const power = difficulty();
  e.strike = t;
  if (e.k === MOB.SKELETON) {
    effect(e, "#ff8760", 68, point(e, 68, e.dir), "", 1.12);
    if (d < 68 && Math.cos(a - e.dir) > Math.cos(1.12))
      hurt(mobDamage(9), e);
  } else if (e.k === MOB.BAT) {
    e.dash = 0.42;
  } else if (e.k === MOB.ARMORED) {
    effect(e, "#ff9c39", 104);
    burst(e, "#ffae51", 16);
    friendly(e, 104);
    if (d < 104) hurt(mobDamage(15), e);
  } else if (e.volley) {
    for (let j = -1; j <= 1 && bolts.length < 42; j++) {
      const dir = e.dir + j * 0.29;
      bolts.push({
        x: e.x,
        y: e.y,
        dir,
        life: 2.7,
        speed: 115 + 60 * power,
        source: e,
      });
    }
  } else {
    zone(e.target, 48, true);
    zones.at(-1).caster = e;
  }
  cue(["steel", "tide", "kick", "thunder"][e.k], 0.16, 1, 0, "mob", 0.25);
}
function enemy(b = 0) {
  let k = b
      ? MOB.BOSS
      : Math.floor(
          Math.random() * (war ? Math.min(4,2+war.taken) : t > 210 ? 4 : t > 90 ? 3 : t > 45 ? 2 : 1),
        ),
    hp = b
      ? bossHealth(b)
      : [14, 10, 48, 22][k] * growth(difficulty()) * scaling();
  hp *= moons[moon].hp;
  foes.push({
    ...point(p, b ? 170 : Math.hypot(W, H) / 2 + 15, rand()),
    k,
    b,
    hp,
    max: hp,
    s: [37, 79, 29, 41, 57][k] + (b ? Math.min(300, t) * 0.067 : 0),
    born: t,
    growth: difficulty(),
    timer: b ? 1 : Math.random() * 0.65,
    poison: 0,
  });
  if (b) spectacle(b, "襲来", true);
}
let feathers = [],
  grid;
function cell(x, y) {
  return Math.floor(x / 96) + 65536 * Math.floor(y / 96);
}
function nearby(a, r) {
  let out = [];
  for (let x = a.x - r; x <= a.x + r + 96; x += 96)
    for (let y = a.y - r; y <= a.y + r + 96; y += 96) {
      let list = grid.get(cell(x, y));
      if (list)
        for (let e of list) if (e.hp > 0 && dist(a, e) < r) out.push(e);
    }
  return out;
}
function effect(a, col, r, b = null, txt = "", arc = 0) {
  fx.push({
    x: a.x,
    y: a.y,
    col,
    r,
    b: b && { x: b.x, y: b.y },
    txt,
    arc,
    life: 0.28,
  });
}
function hit(e, n) {
  if (e.hp <= 0) return;
  if(e.building)return siegeHit(e,n,false);
  n *= attackFactor();
  if (e.b) n *= [1, 0.74, 0.9][id];
  if (gifts.has(GIFT.GIANT_SLAYER) && (e.b || e.elite)) n *= 1.4;
  if (e.exposed > t) n *= 1.5;
  if (unique.has(RELIC.SIEGE_RING) && (e.b || e.elite)) n *= 1.25;
  if (e.role === ROLE.SHIELD && Math.cos(angle(e, p) - e.guard) > 0.3) n *= 0.38;
  if (e.b) breakPart(e, n);
  sortie.damage = Math.max(sortie.damage, Math.ceil(n));
  if (gifts.has(GIFT.EXECUTIONER) && !e.b && !e.elite && e.hp - n <= 0.15 * e.max)
    n = Math.max(n, e.hp);
  totalDamage += Math.min(e.hp, n);
  e.hp -= n;
  e.flash = t + 0.14;
  cue(e.k === MOB.ARMORED ? "kick" : "punch", 0.17, 1.15, 0.034, "hit", 0.14);
  if (!visible(e.x, e.y, 50)) return;
  if (e.lastHit === t) {
    e.damageText.txt += Math.ceil(n);
    return;
  }
  if (fx.length < 65) effect(e, "#ffd995", 16);
  effect(e, "#fff2bb", 5, null, Math.ceil(n));
  e.lastHit = t;
  e.damageText = fx.at(-1);
}
function area(a, r, n, col, infect = false) {
  if (soul.form === FORM.FLAME_LORD) r *= 1.15;
  effect(a, col, r);
  for (let e of nearby(a, r)) {
    if (col === "#ff6824" || col === "#ff6f35") element(e, ELEMENT.FIRE);
    hit(e, n);
    if (infect) e.poison = 3;
  }
}
function zone(a, r, bad = false, green = false) {
  if (!bad && soul.form === FORM.FLAME_LORD) r *= 1.15;
  zones.push({ x: a.x, y: a.y, r, bad, green, time: bad ? 3 : 2, tick: 0 });
}
function chain(e, n, num, origin = p, applyElement = true) {
  let prev = origin,
    seen = new Set();
  while (e && num--) {
    effect(prev, "#408fff", 0, e);
    if (applyElement) element(e, ELEMENT.THUNDER);
    hit(e, n);
    seen.add(e);
    prev = e;
    e = nearby(e, 130).find((v) => !seen.has(v));
  }
}
function hurt(n, source) {
  if (dodge() || inv > 0 || t < graceUntil) return;
  if (t >= guardAt) {
    guardAt = t + 15;
    effect(p, "#ffe183", 45, null, "鉄壁");
    inv = 0.55;
    return;
  }
  n = Math.round(n * moons[moon].power * 1.1 ** floorIndex);
  if (source?.commanded) n *= 1.3;
  if (source?.elite) n = Math.round(n * 1.5);
  if (source?.elite === ELITE.BLOOD_MOON) source.hp = Math.min(source.max, source.hp + n);
  if (soul.stats.armor || soul.rage) n = Math.round(n * (soul.stats.armor || 1) * (soul.rage ? 1.5 : 1));
  p.hp -= Math.max(1, n - L[SKILL.ARMOR] - save.perks[PERK.ARMOR]);
  inv = 0.55;
  cue("kick", 0.72, 0.8, 0, "hurt");
  cue("steel", 0.22, 0.72, 0.025, "armor");
  shake = 0.19;
  effect(
    p,
    "#ff7265",
    48,
    null,
    "−" + Math.max(1, n - L[SKILL.ARMOR] - save.perks[PERK.ARMOR]),
  );
}
function attack(i, e) {
  let a = e ? angle(p, e) : 0,
    l = L[i],
    n = 17 + 6 * l,
    r = 108 + l * 7,
    reach = soul.form === FORM.FLAME_LORD ? 1.15 : 1,
    on = awake > 0;
  if (i === SKILL.MOON_RING) {
    for (let j = 0; j < 3; j++)
      area(point(p, 68, t * 3 + j * 2.094), 21, l * 3 + 3, "#f6d696");
    return;
  }
  if (!e) return false;
  if (i === SKILL.FEATHER) {
    for (let v of nearby(p, 330).slice(0, l + 1))
      feathers.push({ ...p, target: v, life: 1.5 });
  }
  if (i === SKILL.WATER_BLADE || (!i && id === HERO.RAVEN && (on || evolved))) {
    for (const direction of !i && ascended
      ? [a, a - 0.48, a + 0.48]
      : [a]) {
      let end = point(p, 350 * reach, direction);
      effect(p, colors[HERO.RAVEN], 0, end);
      for (let v of nearby(p, 350 * reach))
        if (
          Math.cos(angle(p, v) - direction) > 0 &&
          Math.abs(Math.sin(angle(p, v) - direction) * dist(v)) < 27
        ) {
          element(v, ELEMENT.WATER);
          hit(v, n);
        }
    }
  }
  if (i === SKILL.THUNDER) chain(e, n, l + 1);
  if (i === SKILL.HELLFIRE) zone(e, 54 + l * 6);
  if (i === SKILL.PLAGUE) zone(e, 60 + l * 6, false, true);
  if (i) return;
  if (
    dist(e) > (id === HERO.MORGLAN ? 300 : r + (on ? 60 : 0)) * reach &&
    !((on || evolved) && id === HERO.RAVEN)
  )
    return false;
  face = Math.cos(a) > 0 ? 1 : -1;
  swings++;
  soulStrike(e);
  if (gifts.has(GIFT.SHADOW_CLONE)) {
    hit(e, n * 0.3);
    effect(p, "#bfbfff", 0, e);
  }
  relicStrike(e, n);
  setAttack(e, n);
  p.strike = t;
  p.aim = a;
  burst(
    id === HERO.MORGLAN ? e : point(p, 29, a),
    on ? colors[id] : id === HERO.MORGLAN ? "#ff701a" : "#ffedc2",
    on ? 16 : 8,
  );
  weaponSound();
  if (id === HERO.MORGLAN) {
    effect(p, "#ff6824", 0, e);
    area(
      e,
      (on ? 125 : r * 0.55) * (evolved ? 1.5 : 1) * 1.15,
      n * 1.2,
      "#ff6824",
      on || evolved,
    );
    zone(e, (on ? 110 : 50) * (evolved ? 1.5 : 1));
    if (on) zone(e, 130, false, true);
    if (ascended)
      for (const side of [-1, 1]) {
        const origin = point(e, 115, a + (side * Math.PI) / 2);
        area(origin, 88, n * 0.7, "#ff852a", true);
        zone(origin, 86, false, true);
      }
  } else {
    let radius = (r + (on ? 60 : 0)) * reach,
      width = id === HERO.RAVEN ? 1.55 : 0.36,
      multi = id === HERO.RAVEN ? 2 : swings % 3 === 0 ? 3 : 1;
    for (let j = 0; j < multi; j++)
      effect(
        p,
        on ? colors[id] : "#fff4dc",
        radius - j * 9,
        point(p, radius, a + 0.08 * j),
        "",
        width,
      );
    for (let v of nearby(p, radius))
      if (Math.cos(angle(p, v) - a) > Math.cos(width))
        hit(v, n * multi * (id === HERO.RAVEN ? 0.68 : 0.75));
    if (id === HERO.WOLF && (on || evolved))
      chain(e, n, ascended ? 10 : on ? 6 : 5);
    if (id === HERO.RAVEN && p.hp < p.max * 0.3) {
      heal(5);
      effect(p, "#9cff84", 24, null, "吸命斬");
    }
  }
}
// One step of the fight. The order matters: later steps read what earlier ones left.
function update(dt) {
  t += dt;
  tickCorruption(dt);
  guideTick();
  if (id === HERO.MORGLAN) drainSovereign();
  if (!war && runKind !== RUN.BOSS_RUSH) {
    tickPacts();
    siteTick(dt);
  }
  if (t - lastKill > 3) combo = rank = 0;
  callElite();
  inv -= dt;
  tickMoon();
  notice -= dt;
  cut -= dt;
  shake = Math.max(0, shake - dt);
  moveSparks(dt);
  movePlayer(dt);
  fieldTick();
  if(war)warLimit(p);
  moveBolts(dt);
  advanceStages();
  spawnEnemy(dt);
  waveTick();
  const closest = updateFoes(dt);
  if (war) armyTick(dt);
  tickSoulAttacks(dt);
  if (id === HERO.MORGLAN) tickJudgment(dt);
  else aid(dt);
  tickAwakening(dt, closest);
  fireWeapons(dt, closest);
  moveFeathers(dt, closest);
  tickZones(dt);
  if (resolveDeaths(dt)) return;
  trailHealth(dt);
  collectDrops(dt);
  fx = fx.filter((a) => (a.life -= dt) > 0).slice(-180);
  const chest = chests.findIndex((a) => dist(a) < 47);
  reviveHero();
  handleNextEvent(chest);
}
function callElite() {
  if (!war && runKind !== RUN.CORRIDOR && runKind !== RUN.BOSS_RUSH && t >= nextElite && nextElite < 300) {
    if (nextElite !== 150) {
      const r = Math.random();
      elite(
        r < 0.3
          ? ELITE.BLOOD_MOON
          : r < 0.55
            ? ELITE.SPLITTER
            : r < 0.8
              ? ELITE.UNDYING
              : r < 0.95
                ? ELITE.GOLDEN_WING
                : ELITE.OVERLORD,
      );
    }
    nextElite += 30;
  }
}
function moveSparks(dt) {
  sparks = sparks.filter((q) => (q.life -= dt) > 0);
  for (const q of sparks) {
    q.x += q.dx * dt;
    q.y += q.dy * dt;
    q.dy += 260 * dt;
  }
}
function movePlayer(dt) {
  let u = stick
      ? stick.u
      : (keys.KeyD || keys.ArrowRight || 0) -
        (keys.KeyA || keys.ArrowLeft || 0),
    v = stick
      ? stick.v
      : (keys.KeyS || keys.ArrowDown || 0) -
        (keys.KeyW || keys.ArrowUp || 0);
  let speed =
    ([151, 172, 133][id] * (soul.stats.move || 1) *
      (1 + L[SKILL.MOVE] * 0.1 + save.perks[PERK.MOVE] * 0.03 + gearStats[STAT.MOVE] / 100) *
      (war ? .85 : 1) * dt) /
    Math.max(stick ? 22 : 1, Math.hypot(u, v));
  // Smooth acceleration and braking independently of the refresh rate.
  const response = 1 - Math.exp(-dt * (u || v ? 19 : 31));
  p.vx += ((speed / dt) * u - p.vx) * response;
  p.vy += ((speed / dt) * v - p.vy) * response;
  const velocity = Math.hypot(p.vx, p.vy);
  p.pace = Math.min(1, velocity / 135);
  p.step += velocity * dt * 0.084;
  if (Math.abs(p.vx) > 12 && !(t - p.strike < 0.24)) face = Math.sign(p.vx);
  if (t < dashUntil) {
    p.vx = 580 * Math.cos(dashAngle);
    p.vy = 580 * Math.sin(dashAngle);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}
function moveBolts(dt) {
  bolts = bolts.filter((q) => {
    Object.assign(q, point(q, q.speed * dt, q.dir));
    if(war && interceptBolt(q))return false;
    if (dist(q) < 14) {
      hurt(mobDamage(8), q.source);
      burst(q, "#ca86ff", 7);
      return false;
    }
    return (q.life -= dt) > 0;
  });
}
function spawnEnemy(dt) {
  if ((spawn -= dt) <= 0 && spawning() && foes.length < 160) {
    enemy();
    spawn =
      (runKind === RUN.CORRIDOR && t - roundAt >= 15 && t - roundAt < 30
        ? 0.36
        : 0.56) /
      (deals.has(DEAL.GREED) ? 1.5 : 1) /
      (1 + Math.min(t, 300) / 62) /
      (t > 270 ? 1.5 : 1);
  }
}
// Rebuild the grid and move every enemy. Returns the target for the weapons, if any is near:
// the closest enemy, or in the war perhaps a building.
// Finish one enemy before the next: each is pushed away from those already in the grid.
// Enemies called up during the loop join it, so keep for...of over foes itself.
function updateFoes(dt) {
  grid = new Map();
  // Keep simultaneous windups readable in large waves.
  let slots = 3 + Math.floor(difficulty() * 3);
  for (const e of foes) if (!e.b && e.warn > 0) slots--;
  let closest,
    min = 335;
  for (let e of foes) {
    let d = dist(e),
      a = angle(e, p),
      rage = e.hp <= e.max * 0.7 || e.champion;
    village.seen[species(e)] = true;
    tactics(e, d);
    if (e.hp <= 0) continue;
    if (e.b) advancePhase(e, rage);
    else growFoe(e);
    if (actFoe(e, d, a, rage, slots > 0, dt)) slots--;
    settleFoe(e, d, a, dt);
    indexFoe(e, dt);
    if (d < min) {
      min = d;
      closest = e;
    }
  }
  return war ? indexBuildings(closest, min) : closest;
}
function advancePhase(e, rage) {
  if (rage && !e.rage) {
    e.rage = true;
    spectacle(e.b, "激昂", true);
  }
  if (!e.finalPhase && e.hp <= e.max * 0.35) {
    e.finalPhase = true;
    spectacle(e.b, phases[e.b], true);
    markStrike(1, 75, 19, true);
  }
}
// Enemies already on the field keep up with the rising difficulty.
function growFoe(e) {
  if (difficulty() > e.growth) {
    const ratio = growth(difficulty()) / growth(e.growth);
    e.hp *= ratio;
    e.max *= ratio;
    e.growth = difficulty();
  }
}
// d and a are the distance and direction to the hero before the move.
// Returns whether an enemy other than a boss began to wind up.
function actFoe(e, d, a, rage, mayWindUp, dt) {
  if (e.stun > t || e.fuse || (war && engageSquad(e,dt))) return false;
  if (e.elite === ELITE.GOLDEN_WING && d < 175) {
    Object.assign(e, point(e, -dt * e.s, a));
  } else if (e.dash > 0) {
    e.dash -= dt;
    if (e.dash <= 0) friendly(e, 62);
    if (e.dash <= 0 && e.repeat) {
      e.repeat = false;
      e.warn = 0.68;
      e.dir = a;
      e.target = { x: p.x, y: p.y };
    }
    Object.assign(e, point(e, dt * (e.b ? 570 : 465), e.dir));
  } else if (e.warn > 0) {
    if ((e.warn -= dt) <= 0) {
      if (!e.b) mobAttack(e, d, a);
      else bossStrike(e, d, a, rage);
    }
  } else if (
    !e.b &&
    (e.timer -= dt) <= 0 &&
    mayWindUp &&
    d < moves[e.k].range
  ) {
    e.warn = moves[e.k].wind;
    e.dir = a;
    e.target = { x: p.x, y: p.y };
    e.volley = e.k === MOB.MAGE && !e.volley;
    e.timer =
      moves[e.k].delay *
      (1 - Math.min(0.35, 0.26 * difficulty() + 0.015 * floorIndex));
    return true;
  } else if (e.b && (e.timer -= dt) <= 0 && d < 310) {
    if (e.finalPhase || e.champion) markStrike(1.3, 60, 15, true);
    e.warn = 0.92;
    if (e.b === BOSS.WOLF && moon === 2) e.repeat = true;
    if (e.b === BOSS.MORGLAN && moon) {
      markStrike(0.72, 58, 16);
      markStrike(1.49, 64, 18);
    }
    e.dir = a;
    e.target = { ...p };
    e.timer = e.finalPhase ? 1 : rage ? 1.3 : 2.3;
  } else if (d > (e.k === MOB.MAGE ? 133 : 12))
    Object.assign(
      e,
      point(
        e,
        dt *
          (e.chill > t ? 0.45 : 1) *
          moons[moon].speed *
          Math.min(
            e.s * 1.5,
            (e.s + (e.b ? 0 : 24 * difficulty())) *
              (1 + 0.025 * floorIndex),
          ),
        a,
      ),
    );
  return false;
}
function bossStrike(e, d, a, rage) {
  e.strike = t;
  cue(
    e.b === BOSS.WOLF ? "tide" : "thunder",
    e.b ? 0.4 : 0.15,
    e.b === BOSS.WOLF ? 1.25 : 0.94,
    0,
    "enemy",
    0.42,
  );
  if (e.b !== BOSS.WOLF) effect(e, "#ff5938", 0, e.target);
  if (e.b >= BOSS.GALD) bossCast(e);
  else if (e.b === BOSS.WOLF) {
    e.dash = e.broken ? 0.24 : 0.47;
    for (let j = -1; j <= 1; j++) {
      let tip = point(e, 92, e.dir + j * 0.45);
      effect(e, rage ? colors[HERO.WOLF] : "#ffffff", 92, tip, "", 0.35);
    }
    if (d < 92 && Math.cos(a - e.dir) > 0.65) hurt(18);
    if (rage && !e.broken) zone(e.target, 55, true);
  } else {
    zone(e.target, rage && e.b ? 84 : 48, true, !!e.b && rage);
    if (e.b && !e.broken)
      for (let j = 0; j < (rage ? 8 : 4); j++)
        zone(
          point(e, 130, (j * Math.PI) / (rage ? 4 : 2)),
          42,
          true,
        );
  }
}
// Contact damage, and keeping enemies within reach. d and a are still from before the move.
function settleFoe(e, d, a, dt) {
  if (!(e.warn > 0) && d < (e.b ? 32 : 18) && inv <= 0 && t >= graceUntil) {
    e.strike = t;
    effect(e, "#ff4e4e", 35, p, "", 1);
    hurt(e.b ? 19 : mobDamage(e.dash > 0 ? 11 : 6), e);
  }
  if (e.b && d > 140 && !(e.warn > 0) && !(e.dash > 0))
    Object.assign(e, point(e, dt * 165, a));
  if (!e.b && !e.elite && d > Math.hypot(W, H) * 0.75)
    Object.assign(e, point(p, Math.hypot(W, H) / 2, rand()));
  if(war)warLimit(e);
}
// Enter the grid, after stepping away from those already in the same cell.
function indexFoe(e, dt) {
  let k = cell(e.x, e.y);
  if (!grid.has(k)) grid.set(k, []);
  let list = grid.get(k);
  for (let f of list) {
    if (dist(e, f) < 20) Object.assign(e, point(e, dt * 33, angle(f, e)));
  }
  list.push(e);
}
function tickAwakening(dt, closest) {
  if (awake > 0) {
    if ((awake -= dt) <= 0) {
      awake = 0;
      spectacle(id, ascended ? grandArts[id] : ult[id], false, true);
      const boost = (ascended ? 1.75 : 1) * (gifts.has(GIFT.ULTIMATE) ? 1.75 : 1);
      const finisher = [97, 290, ascended ? 580 : 435][id];
      for (let j = 0; j < (id === HERO.RAVEN ? 3 : 1); j++)
        area(
          p,
          (ascended ? 530 : 450) - j * 55,
          finisher * boost,
          colors[id],
          id === HERO.MORGLAN,
        );
      if (id === HERO.MORGLAN) zone(p, ascended ? 480 : 370, false, true);
      if (id === HERO.WOLF && closest) chain(closest, 120 * boost, 18);
      linkedFinish(boost);
      ascended = false;
      awakeKills = 0;
    }
  } else if (runKind !== RUN.NO_AWAKENING && heat >= 100) {
    heat = 0;
    awakeKills = 0;
    sortie.wake++;
    awakeDuration = awake =
      15 +
      (gifts.has(GIFT.RESONANCE) ? 5 : 0) +
      L[SKILL.AWAKENING] * 2 +
      save.perks[PERK.AWAKENING] +
      gearStats[STAT.AWAKENING];
    if (unique.has(RELIC.NIGHT_CLOAK)) heal(p.max * 0.15);
    spectacle(id, wake[id]);
  }
}
function fireWeapons(dt, closest) {
  for (let i = 0; i < SKILL.POWER; i++)
    if (L[i] && (cd[i] -= dt) <= 0) {
      let delay = i
        ? [0, 0.8, 0.18, 1, 1.25, 1.8, 2][i]
        : [0.54, 0.34, 0.7][id] * (ascended ? 0.5 : awake ? 0.65 : 1);
      cd[i] = attack(i, closest) === false ? 0.06 : delay / speedFactor();
    }
}
function moveFeathers(dt, closest) {
  feathers = feathers.filter((f) => {
    if ((f.life -= dt) <= 0) return false;
    if (f.target.hp <= 0) f.target = closest;
    if (!f.target || f.target.hp <= 0) return false;
    if (dist(f, f.target) < 12) {
      hit(f.target, 17);
      return false;
    }
    Object.assign(f, point(f, dt * 410, angle(f, f.target)));
    return true;
  });
}
// Reactions add zones during the loop, so keep for...of over zones itself.
function tickZones(dt) {
  for (let z of zones) {
    z.time -= dt;
    if ((z.tick -= dt) <= 0) {
      z.tick = 0.32;
      if (z.bad) {
        if (dist(z) < z.r) hurt(z.caster ? mobDamage(8) : 12, z.caster);
      } else
        for (let e of nearby(z, z.r)) {
          element(e, z.green ? ELEMENT.POISON : ELEMENT.FIRE);
          hit(e, 6 + (z.green ? L[SKILL.PLAGUE] : L[SKILL.HELLFIRE]) * 2);
          if (z.green) e.poison = 3;
        }
    }
  }
  zones = zones.filter((z) => z.time > 0);
}
// Poison, revivals and rewards. Returns whether the last boss fell and ended the battle.
// A splitting elite adds to foes here too, so keep for...of over foes itself.
function resolveDeaths(dt) {
  const settled = new Set();
  for (const e of foes) {
    tickPoison(e, dt);
    if (settleDeath(e, settled)) return true;
  }
  // A chain blast can kill enemies that the loop above has already passed. Its
  // victims never blast again, so one more pass finds them all.
  for (const e of foes) if (settleDeath(e, settled)) return true;
  foes = foes.filter((e) => e.hp > 0);
  return false;
}
// Revives or rewards a dead enemy, once. Returns whether this ended the battle.
function settleDeath(e, settled) {
  if (e.hp > 0 || settled.has(e)) return false;
  if (e.elite === ELITE.UNDYING && !e.returned) {
    e.armyKill = false;
    e.returned = true;
    e.hp = e.max / 2;
    effect(e, "#acff75", 40, null, "復活");
    return false;
  }
  settled.add(e);
  rewardKill(e);
  return e.b ? rewardBoss(e) : false;
}
function tickPoison(e, dt) {
  if (e.poison > 0) {
    e.poison -= dt;
    if ((e.dot = (e.dot || 0) - dt) <= 0) {
      e.dot = 0.6;
      hit(e, 9);
      for (let f of nearby(e, 57))
        if (!f.infected) {
          f.infected = true;
          f.poison = 2;
        }
    }
  }
}
function rewardKill(e) {
  if (!e.b && !e.raised) {
    corpses.push({ x: e.x, y: e.y });
    if (corpses.length > 12) corpses.shift();
  }
  tally(e);
  burst(e, e.poison > 0 ? "#baff64" : "#ffb050", e.b ? 42 : 5);
  effect(e, "#ffa949", 19);
  kills++;
  if (gifts.has(GIFT.VAMPIRISM) && kills % 20 === 0) heal(0.03 * p.max);
  if (
    gifts.has(GIFT.CHAIN_BLAST) &&
    !e.b &&
    !e.elite &&
    !e.blast &&
    Math.random() < 0.15
  ) {
    effect(e, "#ffaa52", 88);
    for (const other of nearby(e, 88)) {
      hit(other, 55);
      if (other.hp <= 0) other.blast = true;
    }
  }

  logKill(e);
  soulKill();
  if(war)warKill(e);
  if (runKind !== RUN.NO_AWAKENING) awakenKill();
  drops.push({ x: e.x, y: e.y, n: e.b ? 25 : 1 });
}
// Returns whether this ended the battle.
function rewardBoss(e) {
  sortie.boss++;
  collectSoul(e);
  bossLog.push(
    (runKind === RUN.CORRIDOR ? "第" + (floorIndex + 1) + "層 " : "") +
      warBossName(e.b) +
      " " +
      (t - e.born).toFixed(1) +
      "秒",
  );
  // These two bosses have the same number as the hero they unlock.
  if (e.b <= BOSS.MORGLAN) save.open[e.b] = true;
  persist();
  announce(warBossName(e.b) + "　撃破");
  if (runKind === RUN.BOSS_RUSH) {
    nextBoss = t + 3;
    xp += 35;
  }
  if (war)war.defeated=true;
  else if (runKind === RUN.CORRIDOR) {
    pendingChoice = true;
  } else if (e.b === BOSS.MORGLAN) {
    loot(3, true);
    end(true);
    return true;
  }
  return false;
}
// The pale bar behind a health bar, which catches up after a blow.
function trailHealth(dt) {
  for (const e of foes)
    if (e.b || e.elite) e.shadowHP = Math.max(e.hp / e.max, (e.shadowHP ?? 1) - dt * 0.72);
}
function collectDrops(dt) {
  for (let a of drops) {
    let d = dist(a);
    if (d < 85 + 25 * L[SKILL.PICKUP] + gearStats[STAT.PICKUP] || drops.length > 280)
      a.pull = true;
    if (a.pull) Object.assign(a, point(a, dt * 460, angle(a, p)));
    if (d < 18) {
      xp +=
        a.n *
        (gifts.has(GIFT.GREED) ? 1.3 : 1) *
        (deals.has(DEAL.UNDYING) ? 0.7 : 1) *
        (1 +
          0.05 * save.perks[PERK.XP] +
          gearStats[STAT.XP] / 100 +
          [0, 0.05, 0.15, 0.2, 0.25, 0.4][rank]);
      a.n = 0;
    }
  }
  drops = drops.filter((a) => a.n);
}
function reviveHero() {
  if (p.hp <= 0 && extraLife) {
    extraLife = false;
    p.hp = p.max * 0.3;
    inv = 2;
    announce("不屈");
  } else if (p.hp <= 0 && deals.has(DEAL.UNDYING) && !secondLife) {
    secondLife = true;
    p.hp = p.max / 2;
    inv = 2;
    announce("不死の契約　復活");
  } else if (p.hp <= 0 && save.perks[PERK.REVIVE] && !revived) {
    revived = true;
    p.hp = p.max / 2;
    inv = 2;
    announce("復活");
  }
}
// Handle one event per step, the most urgent first; most of them open a screen.
// chest is the index of the chest in reach, or -1.
function handleNextEvent(chest) {
  if (p.hp <= 0) end(false);
  else if(war?.defeated)captureFort();
  else if(war && !war.fort.guard && war.fort.gate.hp<=0)releaseGuard();
  else if (soul.pending.length && (!pendingChoice || !foes.some(e => e.b))) offerSoul();
  else if (chest >= 0) loot(chests.splice(chest, 1)[0].tier);
  else if (xp >= 5 + lv * 2) {
    for (let j = 0; j < 8 && mode === "run" && xp >= 5 + lv * 2; j++)
      upgrade();
  } else if (altar && dist(altar) < 45) offerPacts();
  else visitMerchant();
}
let sparks = [],
  shake = 0,
  banner = null;
function burst(origin, color, count) {
  for (let j = 0; j < count && sparks.length < 150; j++) {
    const a = rand(),
      speed = 55 + Math.random() * 158;
    sparks.push({
      x: origin.x,
      y: origin.y,
      dx: Math.cos(a) * speed,
      dy: Math.sin(a) * speed - 55,
      color,
      life: 0.18 + Math.random() * 0.3,
    });
  }
}
// For a hostile banner, hero is the number of a boss.
function spectacle(hero, label, hostile = false, finish = false) {
  banner = {
    hero,
    label,
    hostile,
    finish,
    grand: ascended && !hostile,
    x: p.x,
    y: p.y,
  };
  cut = 1;
  const tint = hostile ? "#ff7045" : colors[hero];
  shake = finish ? 0.26 : 0.16;
  burst(p, tint, 38);
  cue("thunder", 0.54, finish ? 0.72 : 1, 0, "drama");
  cue(hero === HERO.RAVEN ? "tide" : "steel", 0.42, 0.74, 0.09, "drama2");
  announce((hostile ? warBossName(hero) + "　" : "") + label);
}

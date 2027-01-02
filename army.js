// Numbers of divisions (k of a squad).
const TROOP = {
  SHIELD: 0,
  SWORD: 1,
  BOW: 2,
  MAGE: 3,
  CAVALRY: 4,
};
const divisions = [
  {
    name: "盾兵",
    undead: "骸骨盾兵",
    hp: 150,
    damage: 12,
    delay: 1.2,
    range: 53,
  },
  {
    name: "剣士",
    undead: "骸骨兵",
    hp: 100,
    damage: 20,
    delay: 0.9,
    range: 67,
  },
  {
    name: "弓兵",
    undead: "亡霊弓兵",
    hp: 65,
    damage: 18,
    delay: 1.3,
    range: 265,
  },
  {
    name: "魔術師",
    undead: "死霊術師",
    hp: 55,
    damage: 32,
    delay: 2.2,
    range: 220,
  },
  {
    name: "騎兵",
    undead: "黒騎兵",
    hp: 120,
    damage: 28,
    delay: 1.5,
    range: 95,
  },
];
function troopCount() {
  return war.units.reduce((n, q) => n + q.count, 0);
}
function soldierHP(k) {
  return divisions[k].hp * (id === HERO.RAVEN ? 1.2 : 1) * (war.perks.has(0) ? 1.15 : 1);
}
function replenish(q, n) {
  const gained = Math.min(n, 6 - q.count);
  if (!q.count) {
    q.x = p.x;
    q.y = p.y + 100;
  }
  q.hp += gained * soldierHP(q.k);
  q.count += gained;
  return gained;
}
function addTroops(k, n) {
  // Named reinforcements form their own squads first. Earned troops refill gaps.
  const fresh = () => {
    while (n > 0 && war.units.length < 20) {
      const q = { k, x: p.x, y: p.y + 100, hp: 0, count: 0, wait: 0 };
      war.units.push(q);
      n -= replenish(q, n);
    }
  };
  if (k !== null) fresh();
  for (const q of war.units) {
    if (!n) break;
    const filled = replenish(q, n);
    n -= filled;
  }
  if (n > 0 && war.units.length < 20) {
    war.reserve += n;
    if (war.reserve >= 6) {
      k = [TROOP.SWORD, TROOP.BOW, TROOP.SHIELD, TROOP.CAVALRY, TROOP.MAGE][war.cycle++ % 5];
      n = 6;
      war.reserve -= 6;
      fresh();
    }
  }
  war.peak = Math.max(war.peak, troopCount());
}
function reviveTroops(n) {
  for (const q of war.units) {
    if (n <= 0) break;
    n -= replenish(q, n);
  }
}
function healTroops(ratio) {
  for (const q of war.units)
    if (q.count)
      q.hp = Math.min(
        q.count * soldierHP(q.k),
        q.hp + 6 * soldierHP(q.k) * ratio,
      );
}
function wound(q, damage) {
  const defense =
    war.formation === FORMATION.CIRCLE
      ? id === HERO.RAVEN
        ? 0.55
        : 0.65
      : war.formation === FORMATION.ARROW
        ? 1.15
        : 1;
  q.hp = Math.max(
    0,
    q.hp -
      damage *
        defense *
        moons[moon].power *
        ([FORM.STEEL_TITAN, FORM.THUNDER_PRISON].includes(soul.form) ? 0.85 : 1) *
        (soul.rage ? 1.2 : 1),
  );
  const left = Math.min(q.count, Math.ceil(q.hp / soldierHP(q.k)));
  war.deaths += q.count - left;
  q.count = left;
}
function warKill(e) {
  if (e.armyKill) war.kills++;
  war.stock = Math.min(
    120,
    war.stock + (e.b ? 50 : e.elite ? 10 : e.role === ROLE.COMMANDER ? 20 : e.role ? 3 : 1),
  );
  war.morale += 0.5 + (e.role === ROLE.COMMANDER ? 15 : 0);
  if (id === HERO.MORGLAN && kills % 10 === 0) {
    if (troopCount() < war.units.length * 6) reviveTroops(1);
    else war.stock = Math.min(120, war.stock + 1);
  }
  if (kills % 20 === 0) {
    if (soul.form === FORM.CRIMSON_WING) healTroops(0.03);
    if (soul.form === FORM.ECLIPSE) reviveTroops(2);
  }
}
function issueOrder() {
  if (war.morale < 100 || t < war.until || (!troopCount() && id !== HERO.MORGLAN)) return;
  war.morale = 0;
  war.orders++;
  war.until = t + 8;
  if (id === HERO.MORGLAN) reviveTroops(24);
  else war.charge = true;
  war.glory = t + 1.6;
  cue("steel", 0.45, 0.8, 0.2, "rally");
  burst(p, "#ffe1a0", 25);
}
function formation(n) {
  if (!war || mode !== "run" || n === war.formation || t < war.ready) return;
  war.formation = n;
  war.ready = t + 2;
  war.think = 0;
  cue("steel", 0.24, 1.3, 0.1, "formation");
  announce(["円陣　盾で迎撃", "鋒矢　攻城力上昇", "鶴翼　側面展開"][n]);
}
function formationSlot(q, i) {
  const a = war.heading,
    front = q.k < TROOP.BOW || q.k === TROOP.CAVALRY,
    side = i % 2 ? 1 : -1;
  let x, y;
  if (war.formation === FORMATION.CIRCLE) {
    const radius = q.k === TROOP.SHIELD ? 130 : front ? 95 : 52;
    const dir = i * 2.39996;
    x = radius * Math.cos(dir);
    y = radius * Math.sin(dir);
  } else if (war.formation === FORMATION.ARROW) {
    x = (front ? 152 : 0) - Math.floor(i / 2) * 16;
    y = side * (15 + Math.floor(i / 2) * 13);
  } else {
    y = side * (55 + Math.floor(i / 2) * 15);
    x = (front ? 15 : -80) + Math.abs(y) * 0.6;
  }
  return point(point(p, x, a), y, a + Math.PI / 2);
}
function planSquads() {
  if (Math.hypot(p.vx, p.vy) > 18) war.heading = Math.atan2(p.vy, p.vx);
  const priority = [2, 1, 3, 4, 0];
  const active = war.units
    .filter((q) => q.count)
    .sort((a, b) => priority[a.k] - priority[b.k]);
  active.forEach((q, i) => {
    const slot = formationSlot(q, i);
    q.goal = slot;
    q.target = null;
    const ranged = q.k === TROOP.BOW || q.k === TROOP.MAGE;
    q.range =
      divisions[q.k].range *
      (ranged && war.formation === FORMATION.CRANE ? 1.3 : 1) *
      (q.k === TROOP.BOW && war.perks.has(1) ? 1.2 : 1);
    let best = Infinity;
    for (const e of nearby(q, ranged ? q.range : 175)) {
      const score =
        dist(q, e) -
        (e.building
          ? war.formation === FORMATION.ARROW
            ? 220
            : 45
          : e.b
            ? 80
            : e.role === ROLE.COMMANDER
              ? 40
              : 0);
      if (score < best) {
        best = score;
        q.target = e;
      }
    }
    const e = q.target;
    if (
      !ranged &&
      e &&
      dist(e) < 235 &&
      dist(e, slot) < (war.formation === FORMATION.CIRCLE ? 95 : 205)
    ) {
      const flank = war.formation === FORMATION.CRANE ? (i % 2 ? 1 : -1) * 1.4 : 0;
      q.goal = point(e, 30, angle(e, p) + flank);
    }
  });
  // Choose a defender periodically instead of searching every animation frame.
  for (const e of foes) {
    if (e.b) continue;
    e.opponent = null;
    let best = Math.min(dist(e) + 15, 145);
    for (const q of active) {
      const d = Math.hypot(e.x - q.x, e.y - q.y);
      if (d < best) {
        best = d;
        e.opponent = q;
      }
    }
  }
}
function engageSquad(e, dt) {
  const q = e.opponent;
  if (!q?.count || e.warn > 0 || e.dash > 0 || e.fuse || e.stun > t)
    return false;
  const d = dist(q, e);
  if (d > 165 || dist(e) < 18) return false;
  if (d > 33) Object.assign(e, point(e, e.s * dt, angle(e, q)));
  else if (!(e.nextBlow > t)) {
    e.nextBlow = t + 1.25;
    e.strike = t;
    wound(q, (e.elite ? 21 : e.rider ? 17 : 9) * (e.commanded ? 1.3 : 1));
  }
  return true;
}
function interceptBolt(b) {
  for (const q of war.units)
    if (q.count && dist(b, q) < 19) {
      if (q.k !== TROOP.SHIELD || war.formation !== FORMATION.CIRCLE) wound(q, 12);
      return true;
    }
  return false;
}
function troopHit(e, n) {
  if (e.hp <= 0) return;
  if (e.building) {
    siegeHit(
      e,
      n * (war.formation === FORMATION.ARROW && e === war.fort.gate ? 1.5 : 1),
      true,
    );
    return;
  }
  if (
    e.role === ROLE.SHIELD &&
    Math.cos(angle(e, p) - e.guard) > 0.3 &&
    war.formation !== FORMATION.CRANE
  )
    n *= 0.38;
  if (e.b) breakPart(e, n);
  totalDamage += Math.min(n, e.hp);
  e.hp -= n;
  e.flash = t + 0.09;
  if (e.hp <= 0) e.armyKill = true;
}
function strikeSquad(q, e, charge = false) {
  const k = q.k,
    unit = divisions[k];
  const power =
    ((unit.damage * q.count) / 6) *
    (war.formation === FORMATION.ARROW ? 1.25 : 1) *
    (war.perks.has(3) ? 1.15 : 1) *
    (id === HERO.WOLF && k === TROOP.CAVALRY ? 1.3 : 1) *
    (id === HERO.MORGLAN && t < war.until ? 1.4 : 1) *
    (ascended ? 1.4 : awake ? 1.2 : 1) *
    (soul.rage ? 1.3 : 1) *
    (charge && war.perks.has(2) ? 1.3 : 1) *
    (charge ? 2 : 1);
  q.swing = t;
  const fire = soul.form === FORM.FLAME_LORD && Math.random() < 0.1;
  if (fx.length < 70)
    effect(q, fire ? "#ff701f" : k === TROOP.MAGE ? "#b498ff" : "#97e4ff", 0, e);
  troopHit(e, power);
  const radius = fire
    ? 52
    : k === TROOP.MAGE
      ? 74 * (war.perks.has(4) ? 1.25 : 1)
      : k === TROOP.SWORD
        ? 48
        : 0;
  if (radius) {
    if (fx.length < 70) effect(e, fire ? "#ff761e" : "#adbfff", radius);
    for (const other of nearby(e, radius))
      if (other !== e) troopHit(other, power * 0.65);
  }
}
function armyTick(dt) {
  if (war.stock >= 60 && troopCount() < 120) {
    const before = troopCount();
    war.stock -= 60;
    addTroops(null, 6);
    if (troopCount() > before)
      effect(p, "#a2efff", 15, null, "増援 ＋" + (troopCount() - before));
    burst(point(p, 80, war.heading + Math.PI), "#89dcff", 10);
  }
  issueOrder();
  if (t >= war.think) {
    war.think = t + 0.1;
    planSquads();
  }
  for (const q of war.units) {
    if (!q.count || !q.goal) continue;
    if (dist(q) > 390) Object.assign(q, point(p, 100, war.heading + Math.PI));
    const speed =
      (q.k === TROOP.CAVALRY ? 310 : 260) *
      (id === HERO.WOLF ? 1.25 : 1) *
      [0.85, 1, 1.15][war.formation];
    Object.assign(
      q,
      point(
        q,
        Math.min(speed * dt, dist(q.goal, q) * dt * 7),
        angle(q, q.goal),
      ),
    );
    warLimit(q);
    if (war.counter && dist(q) < 170)
      for (const e of nearby(q, 95).slice(0, 4)) strikeSquad(q, e);
    if (war.charge && (id === HERO.RAVEN ? q.k < TROOP.BOW || q.k === TROOP.CAVALRY : q.k === TROOP.CAVALRY)) {
      const a = q.target ? angle(q, q.target) : war.heading;
      const start = { x: q.x, y: q.y };
      Object.assign(q, point(q, 145, a));
      warLimit(q);
      effect(start, "#9bdbff", 0, q);
      for (const e of nearby(start, 170)) {
        if (Math.cos(angle(start, e) - a) > 0.7) strikeSquad(q, e, true);
      }
      if (id === HERO.WOLF && war.glory > t) {
        let prev = q;
        for (const e of nearby(q, 180).slice(0, 6)) {
          effect(prev, "#63ddff", 0, e);
          troopHit(e, 48);
          prev = e;
        }
      }
    }
    q.wait -=
      dt *
      (id === HERO.RAVEN && t < war.until ? 1.5 : 1) *
      (soul.form === FORM.THUNDER_BEAST ? 1.15 : soul.form === FORM.THUNDER_PRISON ? 1.2 : 1);
    if (q.wait <= 0 && q.target?.hp > 0 && dist(q.target, q) <= q.range) {
      q.wait = divisions[q.k].delay;
      strikeSquad(q, q.target, q.k === TROOP.CAVALRY);
    }
  }
  war.counter = war.charge = false;
}

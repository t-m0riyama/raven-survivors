let dashUntil = 0,
  dashReady = 0,
  dashAngle = 0,
  perfect = false,
  slowUntil = 0,
  graceUntil = 0;
function resetCombat() {
  dashUntil = dashReady = slowUntil = graceUntil = 0;
  perfect = false;
}
function dash(x, y) {
  if (mode !== "run" || t < dashReady) return;
  dashAngle = x || y ? Math.atan2(y, x) : face > 0 ? 0 : Math.PI;
  if(war && id===HERO.WOLF)war.charge=true;
  dashUntil = t + 0.18;
  dashReady = t + soulDashTime(gifts.has(GIFT.SWIFT_SHADOW) ? 1.44 : 2.4);
  soul.lastDash = dashUntil;
  perfect = false;
  cue("tide", 0.42, 1.35);
}
function dodge() {
  if (t >= dashUntil) return false;
  if (!perfect) {
    perfect = true;
    if(war){war.morale+=5;if(id===HERO.RAVEN)war.counter=true}
    sortie.evade++;
    if (gifts.has(GIFT.TIME_CONTROL))
      for (const e of foes) if (!e.b && !e.elite) e.stun = t + 2;
    slowUntil = t + 0.19;
    dashReady = t + soulDashTime(gifts.has(GIFT.SWIFT_SHADOW) ? 0.45 : 0.75);
    if (!soul.rage) soul.corruption = Math.max(0, soul.corruption - 10);
    soul.perfect = true;
    effect(p, "#fce8ab", 60, null, "見切り");
    cue("steel", 0.4, 1.8);
    for (const e of foes) if (dist(e) < 125) hit(e, 60);
  }
  return true;
}
const ELEMENT = {
  WATER: 0,
  THUNDER: 1,
  FIRE: 2,
  POISON: 3,
};
// Keys are the two ELEMENT numbers, smaller first; element() compares them as text.
const reactions = {
  "01": "感電",
  "02": "蒸気爆発",
  "03": "腐敗水域",
  12: "雷炎爆発",
  13: "神経毒",
  23: "瘴気爆発",
};
function element(e, k) {
  if (e.hp <= 0 || e.cool > t) return;
  if (sky === 1 && e.mark === undefined && k !== ELEMENT.WATER) {
    e.mark = ELEMENT.WATER;
    e.expiry = t + 1;
  }
  if ((sky === 2 && k === ELEMENT.THUNDER) || (sky === 3 && k === ELEMENT.FIRE)) hit(e, 5);
  const old = e.mark;
  e.mark = k;
  if (!(e.expiry > t) || old === k) {
    e.expiry = t + 2;
    return;
  }
  const key = [old, k].sort().join("");
  e.cool = t + 1.2;
  e.expiry = 0;
  effect(e, "#ffdeb5", 28, null, reactions[key]);
  if (key === "01") chain(e, 26, 5, p, false);
  else if (key === "13") {
    e.stun = t + (e.b ? 0.2 : 0.85);
    hit(e, 28);
  } else if (key === "03") {
    zone(e, 74, false, true);
    e.chill = t + 2;
  } else {
    area(
      e,
      key === "12" ? 112 : 84,
      key === "12" ? 53 : 36,
      "#fe954a",
      key === "23",
    );
    if (key === "02") e.chill = t + 1.8;
  }
}
function friendly(e, r) {
  for (const f of foes)
    if (dist(e, f) < r && f !== e && !f.b) hit(f, mobDamage(18));
}
function trail() {
  if (t >= dashUntil || reduced) return;
  g.save();
  for (let j = 1; j <= 4; j++) {
    const q = point(p, -j * 15, dashAngle);
    g.globalAlpha = 0.45 - j * 0.09;
    sprite(art[id], q.x, q.y - 9, 68, face);
  }
  g.restore();
}

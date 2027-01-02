let gifts,
  roundAt,
  roundStep,
  guardAt,
  extraLife,
  totalDamage,
  bossLog,
  rewards,
  recentLoot,
  healed,
  pendingChoice;
const floorNames = [
  "亡者の墓地",
  "血塗られた森",
  "灼熱の採掘場",
  "疫病の沼地",
  "月蝕の城",
  "雷鳴の峡谷",
  "死者の軍勢",
  "魔炎の深淵",
  "終末の戦場",
  "冥王の玉座",
];
const floorRoles = [
  ROLE.SHIELD,
  ROLE.ASSASSIN,
  ROLE.BOMBER,
  ROLE.NECROMANCER,
  ROLE.COMMANDER,
  ROLE.ASSASSIN,
  ROLE.NECROMANCER,
  ROLE.BOMBER,
  ROLE.COMMANDER,
  ROLE.SHIELD,
];
// Numbers of blessings. MIGHT and later can be taken again and fill up a short offer.
const GIFT = {
  BERSERKER: 0,
  SHADOW_CLONE: 1,
  EXECUTIONER: 2,
  GIANT_SLAYER: 3,
  CRUSHER: 4,
  CHAIN_BLAST: 5,
  VAMPIRISM: 6,
  IRON_WALL: 7,
  UNYIELDING: 8,
  TIME_CONTROL: 9,
  SWIFT_SHADOW: 10,
  RESONANCE: 11,
  ULTIMATE: 12,
  ALLY_BOOST: 13,
  GREED: 14,
  MIGHT: 15,
  VITALITY: 16,
  HASTE: 17,
};
const blessings = [
  "狂戦士の魂",
  "影分身",
  "処刑人",
  "巨人殺し",
  "破砕",
  "連鎖爆発",
  "吸血",
  "鉄壁",
  "不屈",
  "時間支配",
  "瞬影",
  "覚醒共鳴",
  "奥義解放",
  "共闘強化",
  "強欲の祝福",
  "剛力",
  "生命",
  "迅速",
];
const benefits = [
  "失ったHPの割合に応じ攻撃力＋最大60%",
  "固有攻撃に30%の追撃",
  "残りHP15%以下の通常敵を処刑",
  "ボス・精鋭に＋40%",
  "部位破壊に必要な威力半減",
  "雑魚撃破時15%で爆発",
  "20体撃破ごとにHP3%回復",
  "15秒ごとに被弾1回無効",
  "HP30%で一度復活",
  "見切りで通常敵を2秒停止",
  "ダッシュ待ち時間−40%",
  "覚醒＋5秒",
  "奥義威力＋75%",
  "相棒の攻撃間隔−35%",
  "経験値・金貨＋30%",
  "攻撃力＋15%",
  "最大HP＋10%",
  "攻撃速度＋10%",
];
function resetTempo() {
  gifts = new Set();
  roundAt = roundStep = totalDamage = healed = 0;
  guardAt = Infinity;
  extraLife = pendingChoice = false;
  bossLog = [];
  rewards = [];
  recentLoot = [];
}
function rewardNote(label, rare = false) {
  rewards.unshift(clock(t) + "　" + label);
  rewards.length = Math.min(30, rewards.length);
  recentLoot = recentLoot.filter((x) => x.until > t);
  recentLoot.push({ label, rare, until: t + (rare ? 2.3 : 1.5) });
  if (rare) burst(p, "#ffd358", 14);
  if (rare) cue("tide", 0.45, 1.6);
}
// Two rows fit between the hero and the war panel, even on a short screen.
const rewardTop = () =>
  hud.h - (war ? warPanel() + (hud.compact ? 78 : 99) : 110);
function drawRewards() {
  recentLoot = recentLoot.filter((x) => x.until > t);
  const rows = recentLoot.slice(-2);
  if (!rows.length) return;
  // On a short screen leave the right side to a fusion or command cut-in.
  const aside =
    hud.compact && hud.wide && (soul.cutin || (war && t < war.glory));
  const x = aside ? (hud.w - 179) / 2 : hud.w / 2,
    room = aside ? hud.w - 425 : hud.compact ? 250 : hud.w - 16;
  g.save();
  rows.forEach(({ label, rare, until }, i) => {
    g.globalAlpha = Math.min(1, (until - t) * 3);
    hudText(
      (!i && recentLoot.length > 2
        ? "+" + (recentLoot.length - 2) + "　"
        : "") + label,
      x,
      rewardTop() + i * 21,
      rare ? 15 : 13,
      rare ? "#ffd252" : "#adffea",
      Math.min(room, 320),
    );
  });
  g.restore();
}
function enemyBar(e, x, y, w, h, color) {
  const q = e.hp / e.max;
  e.shadowHP = Math.max(q, (e.shadowHP ?? 1) - 0.012);
  bar(x, y, w, h, e.shadowHP, "#e4b36e");
  box(x, y, w * Math.max(0, q), h, color);
}
function giftNames() {
  return Array.from(gifts, (x) => blessings[x]).join("・") || "なし";
}
function pauseHistory() {
  return (
    '<details class="logbook"><summary>獲得履歴・能力</summary><small>攻撃＋' +
    Math.round((attackFactor() - 1) * 100) +
    "%　攻速＋" +
    Math.round((speedFactor() - 1) * 100) +
    "%<br>" +
    L.map((l, i) => (l ? (items[i] || weaponName()) + " Lv." + l : ""))
      .filter(Boolean)
      .join(" ／ ") +
    "<br>加護 " +
    giftNames() +
    "<br>回復 " +
    Math.round(healed) +
    "　金貨 " +
    earned +
    "<br>" +
    rewards.join("<br>") +
    "</small>" +
    found.map((x) => "<p>" + details(x) + "</p>").join("") +
    "</details>"
  );
}
function combatReport() {
  return (
    "<details class='logbook'><summary>総ダメージ " +
    Math.round(totalDamage).toLocaleString() +
    " ・ 平均DPS " +
    Math.round(totalDamage / Math.max(0.01, t)) +
    "</summary>最大単発 " +
    sortie.damage +
    "<br>" +
    bossLog.join("<br>") +
    (runKind === RUN.CORRIDOR
      ? "<br>第" + (floorIndex + 1) + "層　加護 " + giftNames()
      : "") +
    "</details>"
  );
}
function attackFactor() {
  return (
    (1 +
      0.15 * L[SKILL.POWER] +
      save.perks[PERK.POWER] * 0.05 +
      gearStats[STAT.POWER] / 100 +
      [0, 0.05, 0.1, 0.15, 0.2, 0.3][rank]) *
    (soul.stats.damage || 1) * (soul.rage ? 1.6 : 1) *
    (deals.has(DEAL.BLOOD) ? 1.8 : 1) *
    (gifts.has(GIFT.BERSERKER) ? 1 + 0.6 * (1 - Math.max(0, p.hp) / p.max) : 1)
  );
}
function speedFactor() {
  return (
    soulSpeed() * (deals.has(DEAL.DEMON) ? 2 : 1) *
    (1 + 0.12 * L[SKILL.HASTE] + save.perks[PERK.HASTE] * 0.03 + gearStats[STAT.HASTE] / 100)
  );
}
function growth(x) {
  const v = [1, 1.75, 2.5, 3.25, 4, 5, 6, 7.5, 9, 10.5, 12];
  const j = Math.min(9, Math.floor(x * 10));
  return v[j] + (v[j + 1] - v[j]) * (x * 10 - j);
}
function bossHealth(b) {
  if (runKind === RUN.CORRIDOR) return (floorIndex % 10 === 8 ? 5500 : 9000) * scaling();
  return [0, 9000, 54000, 14000, 11000][b] * (runKind === RUN.BOSS_RUSH ? 0.7 : 1);
}
function corridor() {
  const age = t - roundAt + 1e-8,
    k = floorIndex % 10;
  if (stage) return;
  if (age >= 75) roundStep = 5;
  if (age < roundStep * 15) return;
  const step = roundStep++;
  if (step === 5) {
    stage = 1;
    const guards = [
      [BOSS.WOLF],
      [BOSS.VESPER],
      [BOSS.GALD],
      [BOSS.MORGLAN],
      [BOSS.WOLF],
      [BOSS.GALD],
      [BOSS.VESPER],
      [BOSS.MORGLAN],
      [BOSS.GALD, BOSS.WOLF],
      [BOSS.MORGLAN],
    ];
    for (const b of guards[k]) {
      enemy(b);
      const e = foes.at(-1);
      if (k >= 4) e.champion = true;
      if (k === 8 && b === BOSS.WOLF)
        Object.assign(e, point(p, 180, angle(p, foes.at(-2)) + Math.PI));
    }
    return;
  }
  if (step === 0) announce("第" + (floorIndex + 1) + "層　" + floorNames[k]);
  if (step === 2 || (step === 3 && k === 4))
    elite(1 + ((floorIndex + step) % 5));
  if (step === 3 || (floorIndex >= 10 && step === 1)) {
    const theme = (k + (step === 1 ? Math.floor(floorIndex / 10) : 0)) % 10;
    announce(
      [
        "骸骨の包囲",
        "吸血の群れ",
        "火薬鬼襲来",
        "疫病地帯",
        "精鋭部隊",
        "雷鳴",
        "死霊の儀式",
        "魔炎の環",
        "軍団襲来",
        "冥蝕",
      ][theme],
    );
    if (theme === 6)
      for (let j = 0; j < 4; j++) corpses.push(point(p, 135, j * 1.57));
    if ([1, 4, 8].includes(theme)) elite(theme === 8 ? ELITE.OVERLORD : ELITE.BLOOD_MOON);
    if ([3, 7].includes(theme))
      for (let i = 0; i < 6; i++)
        zone(point(p, 145, (i * Math.PI) / 3), 55, true, theme === 3);
    if ([5, 9].includes(theme))
      for (let i = 1; i <= 4; i++) markStrike(i * 0.65, 64, 14, true);
  }
  const count = [5, 15, 6, 10, 18][step];
  for (let j = 0; j < count && foes.length < 160; j++) {
    const q = point(p, 245, (j * 2 * Math.PI) / count);
    if ((step >= 2 || floorIndex > 0) && j % 3 === 0)
      recruit(floorRoles[k], q.x, q.y);
    else {
      enemy();
      Object.assign(foes.at(-1), q);
    }
  }
}
function chooseBlessing() {
  const pool = blessings
    .slice(0, GIFT.MIGHT)
    .map((_, i) => i)
    .filter((i) => !gifts.has(i) && (i !== GIFT.ALLY_BOOST || ally));
  for (let i = GIFT.MIGHT; pool.length < 3; i++) pool.push(i);
  const cards = [];
  while (cards.length < 3)
    cards.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  screen(
    "blessing",
    "<h2>第" +
      floorIndex +
      "層 突破</h2><small>深淵の加護 ・ 1つ選択</small><div class='cards'>" +
      cards
        .map(
          (i) =>
            '<button class="card" data-gift="' +
            i +
            '">' +
            blessings[i] +
            "<small>" +
            benefits[i] +
            "</small></button>",
        )
        .join("") +
      "</div>",
  );
}
menu.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-gift]");
  if (!b || mode !== "blessing" || !menu.contains(b)) return;
  const i = +b.dataset.gift;
  gifts.add(i);
  if (i === GIFT.IRON_WALL) guardAt = t;
  if (i === GIFT.UNYIELDING) extraLife = true;
  if (i === GIFT.MIGHT) gearStats[STAT.POWER] += 15;
  if (i === GIFT.VITALITY) {
    const before = p.max;
    soul.baseHP += Math.ceil(soul.baseHP * .1);
    p.max = soulMax(soul.baseHP);
    heal(p.max - before);
  }
  if (i === GIFT.HASTE) gearStats[STAT.HASTE] += 10;
  rewardNote(blessings[i], true);
  rejoin();
});
function nextFloor() {
  pendingChoice = false;
  loot(3, true);
  finalLoot = "";
  floorIndex++;
  checkpointFloor();
  roundAt = t;
  roundStep = stage = 0;
  nextWave = t + 24;
  corpses = [];
  foes = [];
  bolts = [];
  zones = [];
  omens = [];
  soul.bats = [];
  if (id === HERO.MORGLAN) judgment.flames = [];
  feathers = [];
  graceUntil = t + 1.5;
  for (const d of drops) d.pull = true;
  for (const c of chests) Object.assign(c, { x: p.x, y: p.y });
  chooseBlessing();
}

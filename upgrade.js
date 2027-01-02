// Growing stronger: the shop, level-ups, weapons and their evolution, chests.
const evolutions = ["月蝕刀・水鏡", "雷皇剣・蒼牙", "冥王の獄炎"],
  required = [SKILL.POWER, SKILL.HASTE, SKILL.MAX_HP];
const tiers = ["銅", "銀", "金", "伝説"],
  hues = ["#ed995f", "#cfe5ff", "#ffcf49", "#ed95ff"];
// Numbers of perks and caps, kept in saves: only ever append.
const PERK = {
  POWER: 0,
  MAX_HP: 1,
  HASTE: 2,
  MOVE: 3,
  ARMOR: 4,
  XP: 5,
  GOLD: 6,
  AWAKENING: 7,
  REVIVE: 8,
};
const perks = [
    "攻撃力 +5%",
    "最大HP +10",
    "攻撃速度 +3%",
    "移動速度 +3%",
    "防御力 +1",
    "経験値 +5%",
    "金貨 +10%",
    "覚醒 +1秒",
    "復活 1回",
  ],
  caps = [10, 10, 10, 5, 5, 5, 5, 5, 1];
function price(i, n = save.perks[i]) {
  return i === PERK.REVIVE ? 1000 : (n + 1) * 50;
}
function shop() {
  screen(
    "shop",
    `<section class="shop"><h2>能力強化</h2><small>全員共通　◆ 金貨 ${save.gold} 枚</small>${perks
      .map((name, i) => {
        const full = save.perks[i] >= caps[i];
        return `<button onclick="buy(${i})" ${full || save.gold < price(i) ? "disabled" : ""}>${name}　${save.perks[i]}/${caps[i]}<b>${full ? "MAX" : "◆ " + price(i)}</b></button>`;
      })
      .join(
        "",
      )}<button onclick="confirmRefund()" ${spentGold() ? "" : "disabled"}>全額返却してリセット</button><button data-nav="home">タイトルへ戻る</button></section>`,
  );
}
function buy(i) {
  if (mode !== "shop" || save.perks[i] >= caps[i] || save.gold < price(i))
    return;
  save.gold -= price(i);
  save.perks[i]++;
  persist();
  refresh(shop);
  cue("steel", 0.3, 1.35);
}
const spentGold = () =>
  save.perks.reduce((sum, n, i) => {
    for (let j = 0; j < n; j++) sum += price(i, j);
    return sum;
  }, 0);
function confirmRefund() {
  const scroll = menu.scrollTop;
  screen(
    "shop",
    `<section class="shop"><h2>強化をリセット</h2><small>購入した能力強化をすべて外し、◆ ${spentGold()} 枚を返却します。</small><button data-keep>やめる</button><button onclick="refund()">◆ ${spentGold()} 枚を返却する</button></section>`,
  );
  menu.querySelector("[data-keep]").onclick = () => {
    shop();
    menu.scrollTop = scroll;
  };
}
function refund() {
  if (mode !== "shop") return;
  save.gold += spentGold();
  save.perks.fill(0);
  persist();
  shop();
}
function earn(n) {
  baseGold += n * (gifts?.has(GIFT.GREED) ? 1.3 : 1) * (deals.has(DEAL.GREED) ? 3 : 1);
  const total = Math.floor(
    (baseGold * moons[moon].gold * (10 + save.perks[PERK.GOLD])) / 10,
  );
  save.gold += total - earned;
  earned = total;
  persist();
}
const weapons = [
  [SKILL.FEATHER, SKILL.MOON_RING, SKILL.WATER_BLADE],
  [SKILL.MOON_RING, SKILL.THUNDER],
  [SKILL.HELLFIRE, SKILL.PLAGUE],
];
function weaponName() {
  return evolved ? evolutions[id] : skills[id];
}
function choices() {
  return L.map((_, i) => i).filter(
    (i) =>
      !(runKind === RUN.ONE_HP && i === SKILL.MAX_HP) &&
      !(runKind === RUN.NO_AWAKENING && i >= SKILL.HEAT) &&
      (!i || i > SKILL.PLAGUE || weapons[id].includes(i)) &&
      L[i] < (i ? 5 : 8),
  );
}
// Passive skills add a fixed amount per level: show the total before and after.
const gains = {
  [SKILL.POWER]: ["全攻撃 +", 15, "%"],
  [SKILL.HASTE]: ["攻撃頻度 +", 12, "%"],
  [SKILL.MOVE]: ["移動速度 +", 10, "%"],
  [SKILL.ARMOR]: ["被ダメージ −", 1, ""],
  [SKILL.PICKUP]: ["回収距離 +", 25, ""],
  [SKILL.HEAT]: ["蓄積速度 +", 20, "%"],
  [SKILL.AWAKENING]: ["覚醒 +", 2, "秒"],
};
function gainText(i) {
  if (!gains[i]) return "";
  const [name, step, unit] = gains[i],
    sign = name.at(-1);
  return (
    name + step * L[i] + unit + " → " + sign + step * (L[i] + 1) + unit
  );
}
function upgradeTag(i) {
  if (i < 0) return "";
  const evolving =
    !evolved && (i ? i === required[id] && L[i] < 2 : L[SKILL.WEAPON] < 6);
  return (
    (L[i] ? "" : '<i class="tag">NEW</i>') +
    (evolving ? '<i class="tag evolve">進化</i>' : "")
  );
}
function upgrade() {
  xp -= 5 + lv * 2;
  lv++;
  const pool = choices(),
    req = required[id];
  if (pool.length < 2) {
    applyReward(pool[0] ?? -1);
    return;
  }
  const count = Math.min(3, pool.length);
  let html =
    "<h2>LEVEL UP　" +
    lv +
    "</h2><small>" +
    (evolved
      ? weaponName() + "　進化済"
      : evolutions[id] +
        " への進化<br>" +
        skills[id] +
        " " +
        L[SKILL.WEAPON] +
        "/6　" +
        items[req] +
        " " +
        L[req] +
        "/2") +
    '</small><div class="cards">';
  for (let j = 0; j < count; j++) {
    const force =
      j === 0 &&
      lv % 3 === 0 &&
      !evolved &&
      pool.includes(L[SKILL.WEAPON] < 6 ? SKILL.WEAPON : req);
    const i = force
      ? L[SKILL.WEAPON] < 6
        ? SKILL.WEAPON
        : req
      : (pool[Math.floor(Math.random() * pool.length)] ?? -1);
    if (i >= 0) pool.splice(pool.indexOf(i), 1);
    html += `<button class="card" onclick="choose(${i})">✦　${i < 0 ? (noHeal() ? "金貨＋5" : "回復") : (items[i] || weaponName()) + "　Lv." + (L[i] + 1)}${upgradeTag(i)}<small>${i < 0 && noHeal() ? "戦闘報酬" : i === SKILL.MAX_HP ? (noHeal() ? "最大HP +" : "最大HPと現在HP +") + hpGain() : gainText(i) || desc[i] || "HP +40"}</small></button>`;
  }
  html += "</div>";
  screen("up", html);
  cue("steel", 0.34, 1.6, 0, "level");
  cue("tide", 0.21, 1.23, 0.04, "level-air");
}
function grant(i) {
  if (i < 0) {
    if (noHeal()) {
      earn(5);
      return "金貨";
    }
    if (p.hp >= p.max) {
      earn(10);
      return "金貨";
    }
    heal(40);
    return "回復";
  }
  L[i]++;
  if (i === SKILL.MAX_HP) {
    const gain = hpGain();
    soul.baseHP += 25;
    p.max += gain;
    heal(gain);
  }
  return (items[i] || weaponName()) + " Lv." + L[i];
}
function evolve() {
  if (evolved || L[SKILL.WEAPON] < 6 || L[required[id]] < 2) return false;
  evolved = true;
  rewardNote("武器進化　" + weaponName(), true);
  burst(p, colors[id], 35);
  cue("thunder", 0.48, 0.85);
  cue("steel", 0.5, 1.2, 0.12, "evolution");
  return true;
}
function applyReward(i) {
  const hp = p.hp,
    gold = earned;
  const label = grant(i);
  rewardNote(
    "Lv." +
      lv +
      "　" +
      (i >= 0
        ? label
        : earned > gold
          ? "金貨 +" + (earned - gold)
          : "HP +" + Math.ceil(p.hp - hp)),
  );
  evolve();
}
function choose(i) {
  if (mode !== "up" || !choices().includes(i)) return;
  applyReward(i);
  // Level-ups come every few seconds: keep their protection short.
  rejoin(0.3);
}
function loot(tier, final = false, goldReward = [10, 25, 50, 100][tier]) {
  const list = [],
    old = earned;
  earn(goldReward);
  opened++;
  const drop = findItem(tier);
  for (let j = 0; j < [1, 2, 3, 5][tier]; j++) {
    const pool = choices();
    if (pool.length || p.hp < p.max || noHeal())
      list.push(grant(pool[Math.floor(Math.random() * pool.length)] ?? -1));
    else {
      earn(10);
      list.push("金貨 +10");
    }
  }
  const summary = tiers[tier] + "の宝箱　◆ +" + (earned - old);
  rewardNote(summary + " " + grades[drop.grade], drop.grade >= 3);
  rewards.splice(1, 0, list.join(" ／ "));
  rewards.length = Math.min(30, rewards.length);
  evolve();
  if (final) {
    finalLoot = "<br>" + summary + "<br>" + list.join(" ／ ");
    return;
  }
  cue("kick", 0.4, 0.85);
  cue("steel", 0.36, 1.6 - tier * 0.19, 0.14, "chest");
}

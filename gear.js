// Item IDs are permanent. Armor and rings can be assigned to multiple heroes.
const grades = ["コモン", "レア", "エピック", "レジェンダリー", "ミシック"];
const gradeInk = ["#e1ddda", "#75caff", "#d3a0ff", "#ffcd62", "#ff8585"];
const gearSlots = ["武器", "防具", "指輪"];
// Numbers of itemTypes and signatures, kept in saves: only ever append.
// The first three are the weapons of the heroes with the same number.
const RELIC = {
  MOON_SWORD: 0,
  THUNDER_RAPIER: 1,
  HELLFIRE_CORE: 2,
  NIGHT_CLOAK: 3,
  SIEGE_RING: 4,
};
const itemTypes = [
  "水月の剣",
  "蒼雷のレイピア",
  "獄炎の魔核",
  "夜羽の外套",
  "破城の指輪",
];
// Numbers of attributes and units, kept in saves: only ever append.
const STAT = {
  POWER: 0,
  MAX_HP: 1,
  HASTE: 2,
  MOVE: 3,
  XP: 4,
  HEAT: 5,
  PICKUP: 6,
  AWAKENING: 7,
};
const attributes = [
  "攻撃力",
  "最大HP",
  "攻撃速度",
  "移動速度",
  "経験値",
  "ヒート蓄積",
  "吸収範囲",
  "覚醒時間",
];
const units = ["%", "", "%", "%", "%", "%", "", "秒"];
const signatures = [
  "10回攻撃ごとに周囲へ大波",
  "5回攻撃ごとに青雷が8体を連鎖",
  "6回攻撃ごとに疫炎爆発",
  "覚醒開始時に最大HPの15%回復",
  "ボス・エリートへの与ダメージ＋25%",
];
const sale = [5, 12, 28, 60, 150];
const itemSlot = (item) => Math.max(0, item.type - 2);
const equipped = (hero, slot) =>
  save.bag.find((a) => a.uid === save.loadouts[hero][slot]);
const inUse = (item) => save.loadouts.some((set) => set.includes(item.uid));
let gearStats = Array(8).fill(0),
  unique = new Set(),
  found = [],
  slotView = 0,
  inspectId = 0;
function outfit(candidate, slot = -1) {
  const stats = Array(8).fill(0),
    sets = [0, 0, 0],
    special = new Set();
  for (let j = 0; j < 3; j++) {
    const a = j === slot ? candidate : equipped(id, j);
    if (!a) continue;
    a.stats.forEach((v, i) => (stats[i] += v));
    if (a.grade === 4) special.add(a.type);
    if (a.set != null) sets[a.set]++;
  }
  sets.forEach((n, i) => {
    if (n >= 2) stats[[STAT.POWER, STAT.HASTE, STAT.MAX_HP][i]] += [12, 12, 30][i];
  });
  return { stats, sets, special };
}
function prepareGear() {
  found = [];
  const o = outfit();
  gearStats = o.stats;
  unique = o.special;
  setCount = o.sets;
}
function rollGrade(tier, r = Math.random()) {
  return [
    [0.7, 0.95, 0.995, 1],
    [0.3, 0.76, 0.96, 0.998],
    [0, 0.4, 0.82, 0.98],
    [0, 0, 0.5, 0.9],
  ][tier].filter((limit) => r >= limit).length;
}
function findItem(tier) {
  let grade = rollGrade(tier);
  for (let i = 0; i < moon; i++) grade = Math.max(grade, rollGrade(tier));
  const slot = Math.floor(Math.random() * 3);
  const stats = Array(8).fill(0),
    base = [STAT.POWER, STAT.MAX_HP, STAT.HEAT][slot];
  stats[base] = [4, 12, 8][slot] + grade * [2, 5, 3][slot];
  const pool = attributes.map((_, i) => i).filter((i) => i !== base);
  for (let j = 0; j < grade; j++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    stats[k] =
      [2, 6, 2, 2, 3, 4, 10, 1][k] * (1 + Math.floor(Math.random() * 3));
  }
  const item = {
    fresh: true,
    uid: save.serial++,
    type: slot ? slot + 2 : id,
    grade,
    stats,
  };
  item.set = slot ? Math.floor(Math.random() * 3) : id;
  save.bag.push(item);
  found.push(item);
  persist();
  return item;
}
function itemTitle(a) {
  return a
    ? `<span style="color:${gradeInk[a.grade]}">${"✦".repeat(a.grade + 1)} ${a.set == null ? "" : series[a.set] + "・"}${itemTypes[a.type]}${a.plus ? " +" + a.plus : ""}・${grades[a.grade]}</span>`
    : "未装備";
}
function details(a) {
  if (!a) return "未装備";
  return (
    itemTitle(a) +
    "<small>" +
    a.stats
      .map((v, k) => (v ? attributes[k] + " +" + v + units[k] : ""))
      .filter(Boolean)
      .join(" ／ ") +
    (a.grade === 4 ? "<br>★ " + signatures[a.type] : "") +
    "</small>"
  );
}
function relicStrike(e, n) {
  // A weapon has the number of its hero, so id serves as both here.
  if (!unique.has(id) || swings % [10, 5, 6][id]) return;
  if (id === HERO.RAVEN) area(p, 235, n * 2, colors[HERO.RAVEN]);
  if (id === HERO.WOLF) chain(e, n * 1.4, 8);
  if (id === HERO.MORGLAN) area(e, 185, n * 2, "#fe721a", true);
  effect(p, colors[id], 25, null, ["大波", "蒼雷", "疫炎爆発"][id]);
}

let inventory;
const gearIcons = ["⚔", "🛡", "💍"],
  baseIndex = [STAT.POWER, STAT.MAX_HP, STAT.HEAT];
const setEffects = [
  ["攻撃力 +12%", "大波"],
  ["攻撃速度 +12%", "連鎖雷撃"],
  ["最大HP +30", "疫炎とHP回復"],
];
function buffs(sets) {
  return sets
    .flatMap((n, i) =>
      n
        ? [
            `${series[i]} ${n}/3　${n >= 2 ? "✓" : "あと1点で"} ${setEffects[i][0]}<br>${n === 3 ? "✓" : "あと" + (3 - n) + "点で"} 7撃ごとに${setEffects[i][1]}`,
          ]
        : [],
    )
    .join("<br>");
}
function stat(i, n) {
  return attributes[i] + " +" + n + units[i];
}
function change(i, d) {
  return d
    ? `<b class="${d > 0 ? "gain" : "loss"}">${d > 0 ? "▲ +" : "▼ "}${d}${units[i]}</b>`
    : "";
}
function owners(a) {
  return names.filter((_, i) => equipped(i, itemSlot(a)) === a).join("・");
}
function gearTag(a) {
  return `${a.fresh ? "<b>NEW</b> " : ""}${a.locked ? "🔒 " : ""}${inUse(a) ? "装備中・" + owners(a) : found.includes(a) ? "今回獲得" : ""}`;
}
function available(a) {
  return !a.locked && !inUse(a);
}
function armory(slot = 0, uid = 0, fromTown = false) {
  inventory = {
    fromTown,
    forge: fromTown,
    tab: 0,
    scroll: 0,
    choice: -1,
    picks: new Set(),
    filters: {},
  };
  slotView = slot;
  inspectId = uid;
  renderBag();
}
function openWorkshop() {
  if (save.open.filter(Boolean).length === 1) {
    id = HERO.RAVEN;
    armory(0, 0, true);
    return;
  }
  screen(
    "hub",
    `<section class="hub"><h2>鍛冶屋</h2><small>装備を選ぶ主人公</small>${names.map((n, i) => (save.open[i] ? `<button onclick="id=${i};armory(0,0,true)">${n}</button>` : "")).join("")}<button onclick="town()">拠点へ</button></section>`,
  );
}
function gearSelect(key, title, opts) {
  const v = inventory.filters[key] ?? -1;
  return `<select aria-label="${title}" data-filter="${key}">${[title, ...opts].map((n, i) => `<option value="${i - 1}" ${v === i - 1 ? "selected" : ""}>${n}</option>`).join("")}</select>`;
}
function bagItems() {
  const { grade, set, state, attr, sort } = inventory.filters;
  const list = save.bag.filter(
    (a) =>
      itemSlot(a) === slotView &&
      (slotView || a.type === id) &&
      (!(grade >= 0) || grade === a.grade) &&
      (!(set >= 0) || set === a.set) &&
      (!(attr >= 0) || a.stats[attr]) &&
      (!(state >= 0) ||
        [inUse(a), a.locked, found.includes(a), a.fresh, available(a)][state]),
  );
  const score = (a) =>
    [a.grade, a.plus || 0, a.stats[baseIndex[slotView]]][sort] || 0;
  return list.sort((a, b) => score(b) - score(a) || b.uid - a.uid);
}
function comparePanel(a, current) {
  const old = outfit(),
    after = outfit(a, slotView);
  const diff = attributes
    .map((name, i) => {
      const d = a.stats[i] - (current?.stats[i] || 0),
        net = after.stats[i] - old.stats[i];
      return d || net
        ? `<div class="statRow"><span>${name}</span><span>${current?.stats[i] || 0} → ${a.stats[i]}${units[i]} ${change(i, d)}</span><span>${change(i, net) || "±0"}</span></div>`
        : "";
    })
    .join("");
  const lost = old.sets
    .map((n, i) =>
      n >= 2 && after.sets[i] < n
        ? `<p class="loss">${series[i]}の${n}点効果が失われます</p>`
        : "",
    )
    .join("");
  const using = current === a;
  return `<div class="sheet"><button data-act="list">‹ 一覧</button>
 <article>${gearTag(a)} ${details(a)}</article>
 ${
   using
     ? ""
     : `<small>現在　${itemTitle(current)}</small>
 <div class="statRow"><span>能力</span><span>装備中 → 候補</span><span>合計差</span></div>
 ${diff || "能力値の変化なし"}<small>合計差はセット効果を含みます</small>${lost}
 ${current?.grade === 4 && a.grade !== 4 ? `<p class="loss">固有効果を失います　${signatures[current.type]}</p>` : ""}<small>変更後　${buffs(after.sets) || "セットなし"}</small>`
 }
 <button data-act="equip" class="gold">${using ? "装備を外す" : "この装備に変更"}</button>
 <div><button data-act="forge">⚒ 鍛冶屋へ</button><button data-act="lock">${a.locked ? "保護解除" : "保護"}</button></div>
 <details><summary>その他・売却</summary><button data-act="sale" ${available(a) ? "" : "disabled"}>売却 ◆${sale[a.grade]}</button><small>装備中・保護中は売却できません</small></details></div>`;
}
function stock(current) {
  const u = inventory,
    items = bagItems(),
    base = baseIndex[slotView],
    o = outfit();
  const overview = o.stats
    .map((v, i) => (v ? stat(i, v) : ""))
    .filter(Boolean)
    .join(" ／ ");
  return `${!u.forge && !u.bulk ? `<article>${overview || "宝箱から装備を入手しましょう"}<small>${buffs(o.sets)}</small></article>` : ""}
 <div class="filters">${gearSelect("sort", "新着順", ["レア度順", "強化順", "基本能力順"])}
 <button data-act="filter">絞り込み${Object.entries(u.filters).some(([k, v]) => k !== "sort" && v >= 0) ? " ●" : ""}</button>
 ${!u.forge ? `<button data-act="bulk">${u.bulk ? "中止" : "一括売却"}</button>` : ""}</div>
 ${u.expand ? `<div class="filters">${gearSelect("grade", "レア度", grades)}${gearSelect("set", "シリーズ", series)}${gearSelect("attr", "能力", attributes)}${gearSelect("state", "状態", ["装備中", "保護中", "今回獲得", "未確認", "未使用・保護なし"])}<button data-act="reset">解除</button></div>` : ""}
 <small>${u.forge ? "加工する装備を選択" : u.bulk ? "売却する装備を選択" : "タップして比較"}　${items.length}点</small>
 ${u.bulk ? `<button data-act="pick">エピック以下を選択</button><button data-act="sale" ${u.picks.size ? "" : "disabled"}>売却確認 ${u.picks.size}点 ◆${saleSum()}</button>` : ""}
 <div class="bag">${
   items
     .map(
       (
         a,
       ) => `<button style="--ink:${gradeInk[a.grade]}" data-item="${a.uid}" aria-pressed="${u.picks.has(a.uid)}" ${u.bulk && !available(a) ? "disabled" : ""}>
 ${u.bulk ? (u.picks.has(a.uid) ? "☑ " : "☐ ") : ""}${itemTitle(a)}<small>${stat(base, a.stats[base])} ${change(base, a.stats[base] - (current?.stats[base] || 0))}　${gearTag(a)}</small></button>`,
     )
     .join("") || "該当なし ・ 絞り込みや部位を変更してください"
 }</div>`;
}
function saleList() {
  return save.bag.filter((a) => inventory.picks.has(a.uid) && available(a));
}
function saleSum() {
  return saleList().reduce((n, a) => n + sale[a.grade], 0);
}
function renderBag(message = "") {
  const u = inventory,
    current = equipped(id, slotView),
    a = save.bag.find((v) => v.uid === inspectId);
  if (a?.fresh) {
    a.fresh = false;
    persist();
  }
  const tabs = gearSlots
    .map((name, i) => {
      const v = equipped(id, i);
      return `<button data-slot="${i}" aria-pressed="${slotView === i}">${gearIcons[i]} ${name}<small>${v ? itemTypes[v.type] + " +" + (v.plus || 0) : "未装備"}</small></button>`;
    })
    .join("");
  const body = u.confirm
    ? `<article>売却後は元に戻せません${saleList()
        .map((x) => `<p>#${x.uid} ${itemTitle(x)}</p>`)
        .join(
          "",
        )}<button data-act="cancel">戻る</button><button data-act="confirm" class="loss">${u.picks.size}点を売却 ◆${saleSum()}</button></article>`
    : a
      ? u.forge
        ? forgeUI(a)
        : comparePanel(a, current)
      : stock(current);
  screen(
    "gear",
    `<section class="armory"><header><button data-act="back">‹ ${u.fromTown ? "拠点" : "戻る"}</button> ${names[id]}　◆ ${save.gold}</header>
 <div class="row"><button data-act="bag" aria-pressed="${!u.forge}">装備</button><button data-act="forge" aria-pressed="${u.forge}">⚒ 鍛冶屋</button></div>
 <div class="row">${tabs}</div>
 ${message ? `<div role="status" class="glint">✦ ${message}</div>` : ""}${body}</section>`,
  );
  menu.scrollTop = a || u.confirm ? 0 : u.scroll;
}

function resetSelection() {
  const u = inventory;
  u.picks.clear();
  u.confirm = false;
  u.choice = -1;
  u.scroll = 0;
}
menu.addEventListener("change", (ev) => {
  if (mode !== "gear" || !ev.target.dataset.filter) return;
  inventory.filters[ev.target.dataset.filter] = +ev.target.value;
  resetSelection();
  renderBag();
});
menu.addEventListener("click", (ev) => {
  const btn = ev.target.closest("button");
  if (mode !== "gear" || !btn || !menu.contains(btn) || btn.disabled) return;
  const u = inventory,
    { slot, item, act, tab, choice, smith: op } = btn.dataset;
  const a = save.bag.find((v) => v.uid === inspectId);
  let msg = "";
  if (!a && !u.confirm) u.scroll = menu.scrollTop;
  if (act === "back") return u.fromTown ? town() : selectHero(id);
  if (slot !== undefined || act === "bag" || act === "forge") {
    if (slot !== undefined) {
      slotView = +slot;
      inspectId = 0;
    } else u.forge = act === "forge";
    const previousScroll=u.scroll
    resetSelection();
    if(a && slot===undefined)u.scroll=previousScroll
    u.bulk = false;
  } else if (item) {
    const v = save.bag.find((x) => x.uid === +item);
    if (!v) return;
    if (u.bulk) {
      if (available(v))
        u.picks.has(v.uid) ? u.picks.delete(v.uid) : u.picks.add(v.uid);
    } else {
      inspectId = v.uid;
      u.choice = -1;
    }
  } else if (act === "filter") u.expand = !u.expand;
  else if (act === "reset") {
    u.filters = {};
    resetSelection();
  } else if (act === "list") {
    inspectId = 0;
    u.choice = -1;
  } else if (act === "bulk") {
    u.bulk = !u.bulk;
    resetSelection();
  } else if (act === "pick") {
    u.picks = new Set(
      bagItems()
        .filter((v) => available(v) && v.grade < 3)
        .map((v) => v.uid),
    );
  } else if (act === "sale") {
    if (!u.bulk && a && available(a)) u.picks = new Set([a.uid]);
    if (!saleList().length) return;
    u.confirm = true;
  } else if (act === "cancel") {
    u.confirm = false;
    if (!u.bulk) u.picks.clear();
  } else if (
    act === "confirm" &&
    u.confirm &&
    saleList().length === u.picks.size
  ) {
    const gain = saleSum();
    save.gold += gain;
    save.bag = save.bag.filter((x) => !u.picks.has(x.uid));
    msg = "売却しました　◆ +" + gain;
    inspectId = 0;
    u.bulk = u.confirm = false;
    u.picks.clear();
    persist();
  } else if (!a) return;
  else if (act === "equip") {
    const remove = equipped(id, slotView) === a;
    save.loadouts[id][slotView] = remove ? 0 : a.uid;
    msg = itemTypes[a.type] + (remove ? "を外しました" : "を装備しました");
    inspectId = 0;
    persist();
    cue("steel", 0.3, 1.2);
  } else if (act === "lock") {
    a.locked = !a.locked;
    persist();
  } else if (tab !== undefined) {
    u.tab = +tab;
    u.choice = -1;
  } else if (choice !== undefined) u.choice = +choice;
  else if (op && u.forge) {
    if (performance.now() < u.nextAction) return;
    const prev = a.stats.slice(),
      n = u.choice;
    if (!smith(a, op, n)) return;
    u.nextAction = performance.now() + 400;
    msg =
      (op === "up" ? "強化成功" : op === "roll" ? "再抽選" : "合成成功") +
      "　" +
      prev
        .map((v, i) =>
          a.stats[i] === v
            ? ""
            : attributes[i] + " " + v + " → " + a.stats[i] + units[i],
        )
        .filter(Boolean)
        .join(" ／ ");
    u.choice = -1;
  } else return;
  renderBag(msg);
});

// Item IDs are permanent. Armor and rings can be assigned to multiple heroes.
const grades = ["コモン", "レア", "エピック", "レジェンダリー", "ミシック"];
const gradeInk = ["#e1ddda", "#75caff", "#d3a0ff", "#ffcd62", "#ff8585"];
const gearSlots = ["武器", "防具", "指輪"];
const itemTypes = [
  "水月の剣",
  "蒼雷のレイピア",
  "獄炎の魔核",
  "夜羽の外套",
  "破城の指輪",
];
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
  inspectId = 0,
  byGrade = false;
function prepareGear() {
  found = [];
  gearStats.fill(0);
  unique.clear();
  for (let slot = 0; slot < 3; slot++) {
    const item = equipped(id, slot);
    if (!item) continue;
    item.stats.forEach((v, k) => (gearStats[k] += v));
    if (item.grade === 4) unique.add(item.type);
  }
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
    base = [0, 1, 5][slot];
  stats[base] = [4, 12, 8][slot] + grade * [2, 5, 3][slot];
  const pool = attributes.map((_, i) => i).filter((i) => i !== base);
  for (let j = 0; j < grade; j++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    stats[k] =
      [2, 6, 2, 2, 3, 4, 10, 1][k] * (1 + Math.floor(Math.random() * 3));
  }
  const item = { uid: save.serial++, type: slot ? slot + 2 : id, grade, stats };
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
function armory(slot = 0, uid = 0) {
  if (!save.open[id]) return;
  slotView = slot;
  inspectId = uid;
  const current = equipped(id, slot);
  const pool = save.bag.filter(
    (a) => itemSlot(a) === slot && (slot !== 0 || a.type === id),
  );
  pool.sort((a, b) => (byGrade ? b.grade - a.grade : 0) || b.uid - a.uid);
  const selected = pool.find((a) => a.uid === uid);
  const tabs = gearSlots
    .map(
      (n, k) =>
        `<button data-slot="${k}" aria-pressed="${k === slot}">${n}${equipped(id, k) ? " ◆" : ""}</button>`,
    )
    .join("");
  let body;
  if (selected) {
    const diff = selected.stats
      .map((v, k) => {
        const d = v - (current?.stats[k] || 0);
        return d
          ? `<span style="color:${d > 0 ? "#87e3bc" : "#ff9785"}">${attributes[k]} ${d > 0 ? "+" : ""}${d}${units[k]}</span>`
          : "";
      })
      .filter(Boolean)
      .join(" ／ ");
    body = `<article>${details(selected)}${current && selected !== current ? `<small>変更後の差　${diff || "能力値の変化なし"}</small>` : ""}</article>
      <button data-act="equip" class="gold">${current === selected ? "外す" : "装備する"}</button>
      <div><button data-act="list">一覧</button><button data-act="lock">${selected.locked ? "保護解除" : "保護"}</button>
      <button data-act="sale" ${selected.locked || inUse(selected) ? "disabled" : ""}>売却 ◆${sale[selected.grade]}</button></div>
      <small>装備中・保護中の品は売却できません</small>${forgeUI(selected)}`;
  } else {
    body = `<button data-act="sort">${byGrade ? "レア度順" : "新着順"} ⇅</button>　${pool.length} 点
      <div class="bag">${pool.map((a) => `<button data-item="${a.uid}">${found.includes(a) ? "今回獲得　" : ""}${a.locked ? "🔒" : ""}${current === a ? "装備中　" : ""}${details(a)}</button>`).join("") || "<small>宝箱から装備を入手できます</small>"}</div>`;
  }
  screen(
    "gear",
    `<section class="armory"><h2>${names[id]}の装備</h2><small>◆ ${save.gold}　武器は専用 ／ 防具と指輪は共用</small><div>${tabs}</div>
    <article>装備中　${details(current)}</article>${body}
    <button data-act="back">キャラクター選択へ</button></section>`,
  );
  menu.scrollTop = 0;
}
menu.addEventListener("click", (event) => {
  if (mode !== "gear") return;
  const btn = event.target.closest("button");
  if (!btn) return;
  const { slot, item, act, smith: op, num } = btn.dataset;
  if (op) {
    if (op === "fuse") {
      btn.dataset.smith = "confirmFuse";
      btn.textContent = "素材 #" + num + " を消費して合成";
      return;
    }
    smith(
      save.bag.find((a) => a.uid === inspectId),
      op,
      +num,
    );
    return;
  }
  if (slot !== undefined) return armory(+slot);
  if (item) return armory(slotView, +item);
  if (act === "back") return selectHero(id);
  if (act === "list") return armory(slotView);
  if (act === "sort") {
    byGrade = !byGrade;
    return armory(slotView);
  }
  const a = save.bag.find((a) => a.uid === inspectId);
  if (!a || itemSlot(a) !== slotView || (!slotView && a.type !== id)) return;
  if (act === "equip") {
    save.loadouts[id][slotView] = equipped(id, slotView) === a ? 0 : a.uid;
    cue("steel", 0.3, 1.2);
  } else if (act === "lock") a.locked = !a.locked;
  else if (act === "sale" && !a.locked && !inUse(a)) {
    btn.dataset.act = "confirm";
    btn.textContent = "売却を確定";
    return;
  } else if (act === "confirm" && !a.locked && !inUse(a)) {
    save.gold += sale[a.grade];
    save.bag.splice(save.bag.indexOf(a), 1);
  } else return;
  persist();
  armory(slotView, act === "lock" ? a.uid : 0);
});
function relicStrike(e, n) {
  if (!unique.has(id) || swings % [10, 5, 6][id]) return;
  if (id === 0) area(p, 235, n * 2, colors[0]);
  if (id === 1) chain(e, n * 1.4, 8);
  if (id === 2) area(e, 185, n * 2, "#fe721a", true);
  effect(p, colors[id], 25, null, ["大波", "蒼雷", "疫炎爆発"][id]);
}

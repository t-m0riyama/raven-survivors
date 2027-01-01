const smithPrice = () => 50 - 5 * village.build[0];
const series = ["蒼月", "雷帝", "疫王"];
let setCount;
function setBonus() {
  setCount = [0, 0, 0];
  for (let j = 0; j < 3; j++) {
    const a = equipped(id, j);
    if (a && a.set != null) setCount[a.set]++;
  }
  if (setCount[0] >= 2) gearStats[0] += 12;
  if (setCount[1] >= 2) gearStats[2] += 12;
  if (setCount[2] >= 2) gearStats[1] += 30;
}
function setAttack(target, n) {
  if (swings % 7) return;
  if (setCount[0] === 3) area(p, 205, n * 1.5, colors[0]);
  if (setCount[1] === 3) chain(target, n, 7);
  if (setCount[2] === 3) {
    area(target, 130, n, colors[2], true);
    heal(4);
  }
}
function forgeUI(a) {
  const base = [0, 1, 5][itemSlot(a)];
  const fuel = save.bag.filter(
    (v) =>
      v !== a &&
      !v.locked &&
      !inUse(v) &&
      itemSlot(a) === itemSlot(v) &&
      v.grade === a.grade,
  );
  return `<details><summary>鍛冶屋 ・ 強化 ＋${a.plus || 0}</summary>
 <small>2点で蒼月は攻撃＋12%、雷帝は速度＋12%、疫王はHP＋30。3点で7撃ごとに波・雷・疫炎。</small>
 ${
   a.locked
     ? "保護解除で加工可能"
     : `<button data-smith="up" ${save.gold < smithPrice() || a.plus >= 5 ? "disabled" : ""}>基本能力強化 ◆${smithPrice()}</button>
 ${a.stats.map((n, i) => (n && i !== base ? `<button data-smith="roll" data-num="${i}" ${save.gold < 30 ? "disabled" : ""}>${attributes[i]} 再抽選 ◆30</button>` : "")).join("")}
 <small>合成で同じ部位・同レア度の素材1点を消費し、対象のレア度を1段階上げます。</small>
 ${a.grade === 4 ? "最高レア度" : fuel.map((v) => `<button data-smith="fuse" data-num="${v.uid}">素材 #${v.uid} ${details(v)}</button>`).join("") || "使用可能な素材なし"}`
 }
 </details>`;
}
function smith(a, op, n) {
  if (!a || a.locked) return;
  const base = [0, 1, 5][itemSlot(a)];
  if (op === "up" && save.gold >= smithPrice() && !(a.plus >= 5)) {
    save.gold -= smithPrice();
    a.plus = (a.plus || 0) + 1;
    a.stats[base] += base === 1 ? 5 : 2;
  } else if (op === "roll" && save.gold >= 30 && a.stats[n] && n !== base) {
    save.gold -= 30;
    const options = attributes.map((_, i) => i).filter((i) => !a.stats[i]);
    const k = options[Math.floor(Math.random() * options.length)];
    a.stats[n] = 0;
    a.stats[k] =
      [2, 6, 2, 2, 3, 4, 10, 1][k] * (1 + Math.floor(Math.random() * 3));
  } else if (op === "confirmFuse" && a.grade < 4) {
    const v = save.bag.find((x) => x.uid === n);
    if (
      !v ||
      v === a ||
      v.locked ||
      inUse(v) ||
      itemSlot(a) !== itemSlot(v) ||
      a.grade !== v.grade
    )
      return;
    save.bag.splice(save.bag.indexOf(v), 1);
    a.grade++;
    a.stats[base] += base === 1 ? 5 : 2;
    const k = a.stats.findIndex((x) => !x);
    a.stats[k] = [4, 12, 4, 4, 6, 8, 20, 2][k];
    a.set ??= id;
  } else return;
  persist();
  cue("steel");
  armory(slotView, a.uid);
}

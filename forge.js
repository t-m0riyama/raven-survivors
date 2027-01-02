const smithPrice = () => 50 - 5 * village.build[0];
const series = ["蒼月", "雷帝", "疫王"];
let setCount;
function setAttack(target, n) {
  if (swings % 7) return;
  if (setCount[0] === 3) area(p, 205, n * 1.5, colors[HERO.RAVEN]);
  if (setCount[1] === 3) chain(target, n, 7);
  if (setCount[2] === 3) {
    area(target, 130, n, colors[HERO.MORGLAN], true);
    heal(4);
  }
}
function smith(a, op, n) {
  if (!a || a.locked) return;
  const base = [STAT.POWER, STAT.MAX_HP, STAT.HEAT][itemSlot(a)];
  if (op === "up" && save.gold >= smithPrice() && !(a.plus >= 5)) {
    save.gold -= smithPrice();
    a.plus = (a.plus || 0) + 1;
    a.stats[base] += base === STAT.MAX_HP ? 5 : 2;
  } else if (op === "roll" && save.gold >= 30 && a.stats[n] && n !== base) {
    save.gold -= 30;
    const options = attributes.map((_, i) => i).filter((i) => !a.stats[i]);
    const k = options[Math.floor(Math.random() * options.length)];
    a.stats[n] = 0;
    a.stats[k] = rollUnit[k] * (1 + Math.floor(Math.random() * 3));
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
    a.stats[base] += base === STAT.MAX_HP ? 5 : 2;
    const k = a.stats.findIndex((x) => !x);
    a.stats[k] = [4, 12, 4, 4, 6, 8, 20, 2][k];
    a.set ??= id;
  } else return;
  persist();
  cue("steel");
  return true;
}

const rollUnit = [2, 6, 2, 2, 3, 4, 10, 1];
function forgeUI(a) {
  const u = inventory,
    b = baseIndex[slotView],
    n = u.choice,
    cost = u.tab === 0 ? smithPrice() : 30;
  const pay = `<p>費用 ◆${cost}　${save.gold >= cost ? "残高 " + save.gold + " → " + (save.gold - cost) : "あと " + (cost - save.gold) + " 枚必要"}</p>`;
  let body = "";
  if (a.locked)
    body = '<button data-act="lock">保護解除して加工可能にする</button>';
  else if (!u.tab)
    body =
      a.plus >= 5
        ? "強化完了（＋5）"
        : `${stat(b, a.stats[b])} → +${a.stats[b] + (b === STAT.MAX_HP ? 5 : 2)}${units[b]} ${pay}<button class="gold" data-smith="up" ${save.gold < cost ? "disabled" : ""}>◆${cost} 強化する</button>`;
  else if (u.tab === 1) {
    const pool = save.bag
      .filter(
        (v) =>
          v !== a &&
          available(v) &&
          itemSlot(v) === slotView &&
          v.grade === a.grade,
      )
      .sort((x, y) => (x.plus || 0) - (y.plus || 0) || x.uid - y.uid);
    const v = pool.find((x) => x.uid === n),
      k = a.stats.findIndex((x) => !x);
    body =
      a.grade === 4
        ? "最高レア度です"
        : `<article>${grades[a.grade]} → ${grades[a.grade + 1]}<small>${stat(b, b === STAT.MAX_HP ? 5 : 2)} ／ 追加 ${stat(k, [4, 12, 4, 4, 6, 8, 20, 2][k])}${a.grade === 3 ? " ／ " + signatures[a.type] : ""}</small></article>
 ${v ? `<article>消費素材 #${v.uid}<br>${details(v)}<p class="loss">この素材は消滅します</p><button data-choice="-1">選び直す</button><button data-smith="confirmFuse">消費して合成</button></article>` : `<small>同部位・同レア度の未使用・保護なしの素材を1点選択</small>${pool.map((x) => `<button data-choice="${x.uid}">#${x.uid} ${details(x)}</button>`).join("") || "使用可能な素材がありません"}`}`;
  } else {
    body = `<small>変更する能力を1つ選択。他の能力は維持されます。</small>${a.stats.map((v, i) => (v && i !== b ? `<button aria-pressed="${i === n}" data-choice="${i}">${stat(i, v)}</button>` : "")).join("") || "追加能力がありません"}
 ${
   n >= 0
     ? `<p>変更対象　${stat(n, a.stats[n])}</p><small>抽選候補<br>${attributes
         .map((name, i) =>
           a.stats[i]
             ? ""
             : name +
               " +" +
               [1, 2, 3].map((j) => rollUnit[i] * j).join("/") +
               units[i],
         )
         .filter(Boolean)
         .join(
           " ／ ",
         )}</small>${pay}<button data-smith="roll" ${save.gold < cost ? "disabled" : ""}>◆30 再抽選する</button>`
     : ""
 }`;
  }
  return `<article>${details(a)}<small>強化 ${a.plus || 0}/5　${owners(a) || "未装備"}</small><button data-act="list">対象を変更</button></article>
 <div class="row">${["強化", "合成", "再抽選"].map((v, i) => `<button data-tab="${i}" aria-pressed="${i === u.tab}">${v}</button>`).join("")}</div><article>${body}</article>`;
}

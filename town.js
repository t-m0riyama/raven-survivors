save.village ??= { wood: 0, build: [0, 0, 0], book: {}, seen: {} };
const village = save.village;
const species = (e) => (e.b ? 8 + e.b : e.role ? 3 + e.role : e.k);
function logKill(e) {
  const k = species(e);
  village.book[k] = (village.book[k] || 0) + 1;
  save.training[id].xp++;
  if (e.b || e.elite || kills % 50 === 0) village.wood += e.b ? 5 : 1;
  if (kills % 25 === 0 || e.elite) persist();
}
function town(i = -1) {
  const a = village.build;
  if (i >= 0 && a[i] < 3 && village.wood >= 5 * (1 + a[i])) {
    village.wood -= 5 * (1 + a[i]);
    a[i]++;
    persist();
  }
  const total = save.training.reduce((s, v) => s + v.xp, 0);
  const stories = [
    [
      true,
      "レイブンは刀身に映る月を見た。水面の向こうで、もう一人の自分が剣を抜いた。",
    ],
    [
      save.open[1],
      "ウォルフの青雷が古い門を開く。「次は背中を預けるぞ、レイブン」",
    ],
    [
      village.book[11],
      "砕けたガルドの拳から小さな鍵が落ちた。刻印は村の鍛冶屋と同じだった。",
    ],
    [
      village.book[12],
      "ヴェスパーの翼が灰になると、夜空に封じられた村の灯が戻った。",
    ],
    [
      save.open[2],
      "モルグランは魔炎を掌に収めた。「疫病の源は月だ。共に斬る覚悟はあるか」",
    ],
  ];
  screen(
    "hub",
    `<section class="hub"><h2>月影の村</h2><small>資材 ${village.wood}　精鋭・ボス・50体撃破で獲得</small>
 <button onclick="openWorkshop()">⚒ 鍛冶屋を利用</button><h3>施設を復興</h3>
 ${["鍛冶屋を復興・強化費 −5", "教会・HP ＋5", "宿屋・援護威力 ＋10%"].map((v, j) => `<button onclick="town(${j})" ${a[j] >= 3 || village.wood < 5 * (1 + a[j]) ? "disabled" : ""}>${v}　Lv.${a[j]}<small>${a[j] >= 3 ? "完成" : "復興費 " + 5 * (1 + a[j])}</small></button>`).join("")}
 <details><summary>魔物図鑑</summary>${["骸骨剣士", "蝙蝠", "重装兵", "魔術師", ...kinds.slice(1), ...bosses.slice(1)].map((v, j) => `<p>${village.seen[j] ? v + " ×" + (village.book[j] || 0) + "<br>" + ["扇状斬撃の背後へ", "突進に対して横へ", "衝撃波の外へ", "魔法陣を離れろ", "蘇生前に倒せ", "爆発から離れろ", "背後を狙え", "奇襲に備えろ", "周囲の兵を強化", ...parts.slice(1).map((x) => x + "を予告中に破壊")][j] : "？？？"}</p>`).join("")}</details>
 <button onclick="journalPage(0,-1,-1,'town')">♜ 戦績・実績</button><details><summary>実績</summary>${[
   ["千人斬り", total >= 1000],
   ["百連撃", save.record >= 100],
   ["王殺し", save.open[2]],
   ["試練突破", save.challenges.slice(3).some((x) => x.wins)],
 ]
   .map(([v, b]) => `<p>${b ? "◆" : "◇"} ${v}</p>`)
   .join("")}</details>
 <details><summary>月蝕の記憶</summary>${stories.map(([ok, v], j) => `<p>${ok ? v : bosses[[0, 1, 3, 4, 2][j]] + "撃破で解放"}</p>`).join("")}</details><button data-nav="home">戻る</button></section>`,
  );
}

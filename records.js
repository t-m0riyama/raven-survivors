// Old scores lack a hero or difficulty. Freeze them before the first new run.
save.journal ??= {
  legacy: JSON.parse(
    JSON.stringify([save.scores, ...save.challenges.slice(1)]),
  ),
  cells: {},
  badges: {},
  history: [],
};
const journal = save.journal;
if (!journal.shortFloors) {
  const cells = Object.values(journal.cells).filter((c) => c.k === 1);
  journal.shortFloors = {
    cells,
    history: journal.history.filter((r) => r.k === 1),
    score: save.challenges[1],
  };
  journal.history = journal.history.filter((r) => r.k !== 1);
  for (const [key, c] of Object.entries(journal.cells))
    if (c.k === 1) delete journal.cells[key];
  save.challenges[1] = { wins: 0, best: 0 };
}
const medals = ["銅", "銀", "金", "伝説"],
  prizes = [50, 100, 250, 500];
const cleared = ["初クリア", (r) => r.win],
  blood = ["血月クリア", (r) => r.win && r.m === 1],
  dark = ["冥月クリア", (r) => r.win && r.m === 2];
const survive = (s) => [s / 60 + "分生存", (r) => r.time >= s * 1000];
const badgeRules = [
  [cleared, ["1戦で1,000体撃破", (r) => r.kills >= 1000], blood, dark],
  [2, 3, 5, 10].map((n) => ["第" + n + "層到達", (r) => r.floor >= n]),
  [
    ["ボス2体撃破", (r) => r.boss >= 2],
    ["全撃破", (r) => r.win],
    ...[90, 45].map((n) => [
      n + "秒以内に全撃破",
      (r) => r.win && r.time <= n * 1000,
    ]),
  ],
  [survive(120), cleared, blood, dark],
  [survive(120), cleared, blood, dark],
  [survive(60), survive(180), cleared, dark],
];
const metrics = {
  floor: "最高到達層",
  fast: "最速クリア",
  kills: "最多撃破",
  combo: "最大コンボ",
  time: "最長生存",
  damage: "最大単発ダメージ",
  boss: "ボス撃破",
  evade: "見切り",
  wake: "覚醒",
  trueWake: "真覚醒",
  link: "連携奥義",
};
const counters = ["boss", "evade", "wake", "trueWake", "link"];
let sortie;
function beginJournal() {
  const key = [runKind, moon, id].join("/");
  const cell = (journal.cells[key] ??= {
    k: runKind,
    m: moon,
    h: id,
    runs: 0,
    wins: 0,
    best: {},
    totals: {},
  });
  sortie = {
    cell,
    old: { ...cell.best },
    boss: 0,
    damage: 0,
    wake: 0,
    evade: 0,
  };
}
function stamp() {
  return { h: id, m: moon, a: ally?.n ?? -1, date: Date.now() };
}
function checkpointFloor() {
  const best = sortie.cell.best;
  if ((best.floor?.v || 0) < floorIndex + 1) {
    best.floor = { ...stamp(), v: floorIndex + 1 };
    persist();
  }
}
function better(key, v, old) {
  return v > 0 && (!old || (key === "fast" ? v < old.v : v > old.v));
}
function valueText(key, v) {
  if (key === "fast" || key === "time")
    return clock(v / 1000) + "." + String(v % 1000).padStart(3, "0");
  return v.toLocaleString("ja-JP");
}
function nextGoal(k) {
  return (
    badgeRules[k].find((_, i) => !journal.badges[k + "/" + i])?.[0] ||
    "全バッジ達成"
  );
}
function finishJournal(win) {
  const { cell, old, boss, damage, wake, evade } = sortie;
  const meta = stamp(),
    time = Math.round(t * 1000);
  const r = {
    ...meta,
    k: runKind,
    win,
    time,
    kills,
    combo: peak,
    damage,
    boss,
    wake,
    evade,
    trueWake: ascents,
    link: ally?.count || 0,
    floor: runKind === 1 ? floorIndex + 1 : 0,
    fast: win ? time : 0,
  };
  cell.runs++;
  if (win) cell.wins++;
  for (const key of counters)
    cell.totals[key] = (cell.totals[key] || 0) + r[key];
  const changes = [];
  for (const key in metrics) {
    if (!better(key, r[key], old[key])) continue;
    if (better(key, r[key], cell.best[key]))
      cell.best[key] = { ...meta, v: r[key] };
    const delta = old[key]
      ? " (" +
        (key === "fast" ? "−" : "+") +
        valueText(key, Math.abs(r[key] - old[key].v)) +
        ")"
      : "";
    changes.push(metrics[key] + " " + valueText(key, r[key]) + delta);
  }
  r.gear = [0, 1, 2].map((slot) => equipped(id, slot) || null);
  journal.history.unshift(JSON.parse(JSON.stringify(r)));
  journal.history.length = Math.min(20, journal.history.length);
  const news = [];
  badgeRules[r.k].forEach(([label, test], i) => {
    const key = r.k + "/" + i;
    if (!journal.badges[key] && test(r)) {
      journal.badges[key] = meta;
      save.gold += prizes[i];
      news.push("✦ " + medals[i] + "・" + label + "　◆ +" + prizes[i]);
    }
  });
  return (
    (news.length ? '<div class="award">' + news.join("<br>") + "</div>" : "") +
    (changes.length
      ? `<details class="records"><summary>NEW RECORD　${changes.length}件 ｜ ${changes[0]}</summary><small>同じ戦場・難易度・主人公での記録<br>${changes.join("<br>")}</small></details>`
      : "") +
    `<small>次の目標　${nextGoal(r.k)}</small>`
  );
}
function combineRecords(k, m, h) {
  const out = { runs: 0, wins: 0, best: {}, totals: {} };
  for (const c of Object.values(journal.cells)) {
    if (c.k !== k || (m >= 0 && c.m !== m) || (h >= 0 && c.h !== h)) continue;
    out.runs += c.runs;
    out.wins += c.wins;
    for (const key of counters)
      out.totals[key] = (out.totals[key] || 0) + (c.totals[key] || 0);
    for (const [key, b] of Object.entries(c.best))
      if (better(key, b.v, out.best[key])) out.best[key] = b;
  }
  return out;
}
function who(b) {
  return [
    new Date(b.date).toLocaleString("ja-JP"),
    moons[b.m].name,
    names[b.h],
    names[b.a] || "単独",
  ].join(" ・ ");
}
function previousScores(k, m, h) {
  if (h >= 0 || (k && m >= 0)) return "";
  const rows = k ? [journal.legacy[k]] : journal.legacy[0];
  const old = journal.shortFloors;
  const oldFloor = Math.max(0, ...old.cells.map((c) => c.best.floor?.v || 0));
  return (
    (k === 1 && (oldFloor || old.score.best)
      ? `<small>旧5分制　最高到達層 ${oldFloor || "—"}　最多撃破 ${old.score.best}</small>`
      : "") +
    rows
      .map((v, i) =>
        (!k && m >= 0 && m !== i) || !(v.wins || v.best || v.time || v.record)
          ? ""
          : `<small>旧記録（${k ? "難易度不明" : moons[i].name}・主人公不明）<br>${k === 1 ? "" : v.wins + "勝　"}最多撃破 ${v.best}${k ? "" : "　生存 " + clock(v.time) + "　コンボ " + v.record}</small>`,
      )
      .join("")
  );
}
function journalPage(k = 0, m = -1, h = -1, origin = "title") {
  const a = combineRecords(k, m, h);
  const select = (title, values, n, action) =>
    `<label>${title} <select aria-label="${title}" onchange="${action}">${["すべて", ...values].map((v, i) => `<option value="${i - 1}" ${n === i - 1 ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
  const rows = Object.entries(metrics)
    .map(([key, label]) => {
      if ((key === "floor" && k !== 1) || (key === "fast" && k === 1))
        return "";
      const best = a.best[key];
      const total = counters.includes(key)
        ? "　累計 " + (a.totals[key] || 0)
        : "";
      return best
        ? `<details><summary>${label}　${valueText(key, best.v)}${total}</summary><small>${who(best)}</small></details>`
        : `<p>${label}　—${total}</p>`;
    })
    .join("");
  const count = Object.keys(journal.badges).length;
  const go = (v) => `journalPage(${v},${m},${h},'${origin}')`;
  const history = journal.history.filter(
    (r) => r.k === k && (m < 0 || r.m === m) && (h < 0 || r.h === h),
  );
  screen(
    "hub",
    `<section class="hub ledger">
 <h2>♜ 戦績・実績</h2><small>全戦場のバッジ　${count} / 24</small><progress value="${count}" max="24"></progress>
 <div class="pages"><button aria-label="前の戦場" onclick="${go((k + 5) % 6)}">‹</button><b>${modes[k]}</b><button aria-label="次の戦場" onclick="${go((k + 1) % 6)}">›</button></div>
 ${select(
   "難易度",
   moons.map((x) => x.name),
   m,
   `journalPage(${k},+this.value,${h},'${origin}')`,
 )}
 ${select("主人公", names, h, `journalPage(${k},${m},+this.value,'${origin}')`)}
 <p>挑戦 ${a.runs}回${k === 1 ? "" : `　${a.wins}勝　勝率 ${a.runs ? ((100 * a.wins) / a.runs).toFixed(1) + "%" : "—"}`}</p>
 <small>次の目標　${nextGoal(k)}</small>
 <button class="gold" ${(m >= 0 && !availableMoon(m)) || (h >= 0 && !save.open[h]) ? "disabled" : ""} onclick="runKind=${k};moon=${m < 0 ? moon : m};selectHero(${h < 0 ? 0 : h})">この戦場に挑戦</button>
 <details open><summary>自己ベスト ・ 項目を押して詳細</summary>${rows}${previousScores(k, m, h)}</details>
 <details open><summary>バッジ ・ 全主人公共通</summary>${badgeRules[k].map(([label], i) => `<p>${journal.badges[k + "/" + i] ? "◆" : "◇"} ${medals[i]}　${label}　＋${prizes[i]}</p>`).join("")}</details>
 <details><summary>プレイ履歴 ・ 直近20戦から抽出</summary>${history.map((r) => `<details><summary>${k === 1 ? r.floor + "層" : r.win ? "勝利" : "敗北"}　${clock(r.time / 1000)}　撃破 ${r.kills}</summary><small>${who(r)}</small>${r.gear.map((g, i) => `<p>${gearSlots[i]}　${details(g)}</p>`).join("")}</details>`).join("") || "該当する戦闘はありません"}</details>
 <button ${origin === "town" ? 'onclick="town()"' : 'data-nav="home"'}>戻る</button></section>`,
  );
  menu.scrollTop = 0;
}

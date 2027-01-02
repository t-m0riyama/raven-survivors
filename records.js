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
  const cells = Object.values(journal.cells).filter((c) => c.k === RUN.CORRIDOR);
  journal.shortFloors = {
    cells,
    history: journal.history.filter((r) => r.k === RUN.CORRIDOR),
    score: save.challenges[RUN.CORRIDOR],
  };
  journal.history = journal.history.filter((r) => r.k !== RUN.CORRIDOR);
  for (const [key, c] of Object.entries(journal.cells))
    if (c.k === RUN.CORRIDOR) delete journal.cells[key];
  save.challenges[RUN.CORRIDOR] = { wins: 0, best: 0 };
}
const medals = ["銅", "銀", "金", "伝説"],
  prizes = [50, 100, 250, 500];
const cleared = ["初クリア", (r) => r.win],
  blood = ["血月クリア", (r) => r.win && r.m === 1],
  dark = ["冥月クリア", (r) => r.win && r.m === 2];
const survive = (s) => [s / 60 + "分生存", (r) => r.time >= s * 1000, "time"];
const badgeRules = [
  [cleared, ["1戦で1,000体撃破", (r) => r.kills >= 1000, "kills"], blood, dark],
  [2, 3, 5, 10].map((n) => ["第" + n + "層到達", (r) => r.floor >= n, "floor"]),
  [
    ["ボス2体撃破", (r) => r.boss >= 2, "boss"],
    ["全撃破", (r) => r.win],
    ...[90, 45].map((n) => [
      n + "秒以内に全撃破",
      (r) => r.win && r.time <= n * 1000, "fast",
    ]),
  ],
  [survive(120), cleared, blood, dark],
  [survive(120), cleared, blood, dark],
  [survive(60), survive(180), cleared, dark],
  [
    ["第一砦を制圧", r => r.forts >= 1, "forts"],
    ["兵力100人に到達", r => r.strength >= 100, "strength"],
    ["冥界大戦をクリア", r => r.win],
    ["冥月で冥界大戦をクリア", dark[1]],
  ],
];
const warMetrics = {
  strength:"最大兵力",armyKills:"軍団撃破",forts:"最多制圧数",commands:"号令発動",
  survivors:"最多生存兵力",
};
const metrics = {
  ...warMetrics,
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
  return { h: id, m: moon, a: ally?.n ?? -1, date: Date.now(), initial: soul.initial, souls: [...soul.slots] };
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
    ...(war ? warStats() : {}),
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
    floor: runKind === RUN.CORRIDOR ? floorIndex + 1 : 0,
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
      news.push(`${badgeName(r.k, i)}　◆ +${prizes[i]}<br>${label}`);
    }
  });
  return (
    (news.length ? '<div class="award">🏆 トロフィー獲得<br>' + news.join("<br>") + "</div>" : "") +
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
    b.souls?.length ? forms[b.initial].name + " → " + formLabel(b.souls) : "",
  ].filter(Boolean).join(" ・ ");
}
function previousScores(k, m, h) {
  if (k===WAR || h >= 0 || (k && m >= 0)) return "";
  const rows = k ? [journal.legacy[k]] : journal.legacy[0];
  const old = journal.shortFloors;
  const oldFloor = Math.max(0, ...old.cells.map((c) => c.best.floor?.v || 0));
  return (
    (k === RUN.CORRIDOR && (oldFloor || old.score.best)
      ? `<small>旧5分制　最高到達層 ${oldFloor || "—"}　最多撃破 ${old.score.best}</small>`
      : "") +
    rows
      .map((v, i) =>
        (!k && m >= 0 && m !== i) || !(v.wins || v.best || v.time || v.record)
          ? ""
          : `<small>旧記録（${k ? "難易度不明" : moons[i].name}・主人公不明）<br>${k === RUN.CORRIDOR ? "" : v.wins + "勝　"}最多撃破 ${v.best}${k ? "" : "　生存 " + clock(v.time) + "　コンボ " + v.record}</small>`,
      )
      .join("")
  );
}
function journalPage(k = RUN.NORMAL, m = -1, h = -1, origin = "title") {
  const a = combineRecords(k, m, h);
  const select = (title, values, n, action) =>
    `<label>${title} <select aria-label="${title}" onchange="${action}">${["すべて", ...values].map((v, i) => `<option value="${i - 1}" ${n === i - 1 ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
  const rows = Object.entries(metrics)
    .map(([key, label]) => {
      if (k!==WAR && key in warMetrics) return "";
      if ((key === "floor" && k !== RUN.CORRIDOR) || (key === "fast" && k === RUN.CORRIDOR))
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
  const go = (v) => `journalPage(${v},${m},${h},'${origin}')`;
  const history = journal.history.filter(
    (r) => r.k === k && (m < 0 || r.m === m) && (h < 0 || r.h === h),
  );
  screen(
    "hub",
    `<section class="hub ledger">
 <h2>♜ 戦績</h2>
 <div class="pages"><button aria-label="前の戦場" onclick="${go((k + modes.length - 1) % modes.length)}">‹</button><b>${modes[k]}</b><button aria-label="次の戦場" onclick="${go((k + 1) % modes.length)}">›</button></div>
 ${select(
   "難易度",
   moons.map((x) => x.name),
   m,
   `journalPage(${k},+this.value,${h},'${origin}')`,
 )}
 ${select("主人公", names, h, `journalPage(${k},${m},+this.value,'${origin}')`)}
 <p>挑戦 ${a.runs}回${k === RUN.CORRIDOR ? "" : `　${a.wins}勝　勝率 ${a.runs ? ((100 * a.wins) / a.runs).toFixed(1) + "%" : "—"}`}</p>
 <small>次の目標　${nextGoal(k)}</small>
 <button class="gold" ${(k===WAR&&!warUnlocked()) || (m >= 0 && !availableMoon(m)) || (h >= 0 && !save.open[h]) ? "disabled" : ""} onclick="runKind=${k};moon=${m < 0 ? moon : m};origin='title';selectHero(${h < 0 ? "lastHero()" : h})">${k===WAR&&!warUnlocked()?"通常戦を1回クリアで解放":"この戦場に挑戦"}</button>
 <details open><summary>自己ベスト ・ 項目を押して詳細</summary>${rows}${previousScores(k, m, h)}</details>
 <details><summary>プレイ履歴 ・ 直近20戦から抽出</summary>${history.map((r) => `<details><summary>${k === RUN.CORRIDOR ? r.floor + "層" : r.win ? "勝利" : "敗北"}　${clock(r.time / 1000)}　撃破 ${r.kills}</summary><small>${who(r)}</small>${k===WAR?warReport(r):""}${r.gear.map((g, i) => `<p>${gearSlots[i]}　${details(g)}</p>`).join("")}</details>`).join("") || "該当する戦闘はありません"}</details>
 <button ${origin === "town" ? 'onclick="town()"' : 'data-nav="home"'}>戻る</button></section>`,
  );
  menu.scrollTop = 0;
}

const badgeNames = [
  ["初勝利", "殲滅者", "血月制覇", "冥月制覇"],
  ["回廊の入口", "深層探索", "深淵の旅人", "十層の覇者"],
  ["双撃", "王たちの黄昏", "疾風", "神速"],
  ["傷を抱えて", "不屈の魂", "血月の忍耐", "冥月の忍耐"],
  ["静かな闘志", "眠れる力", "血月の静寂", "冥月の静寂"],
  ["紙一重", "死線の舞", "無傷の勝利", "冥月の奇跡"],
  ["初陣の将","百人隊長","冥界の征服者","不敗の覇王"],
];
const badgeName = (k, i) => medals[i] + "・" + badgeNames[k][i];

function commonTrophies() {
  const kills = save.training.reduce((sum, hero) => sum + hero.xp, 0);
  return [
    { name: "千人斬り", goal: "累計1,000体撃破", won: kills >= 1000,
      record: "累計 " + kills.toLocaleString("ja-JP") + "体" },
    { name: "百連撃", goal: "100コンボ達成", won: save.record >= 100,
      record: "最高 " + save.record + "コンボ" },
    { name: "王殺し", goal: "モルグランを倒す", won: save.open[HERO.MORGLAN] },
    { name: "試練突破", goal: "呪いを1種類クリア",
      won: save.challenges.slice(RUN.NO_HEAL, RUN.WAR).some((x) => x.wins) },
  ];
}

const wonCount = (items) => items.filter((item) => item.won).length;
function trophyCount() {
  const common = commonTrophies();
  let won = wonCount(common), total = common.length;
  badgeRules.forEach((rules, k) => {
    total += rules.length;
    won += rules.filter((_, i) => journal.badges[k + "/" + i]).length;
  });
  return { won, total };
}
function trophyButton(origin) {
  const { won, total } = trophyCount();
  return `<button onclick="trophyPage('${origin}')">🏆 トロフィー ${won}/${total}</button>`;
}

function trophyRecord(metric, best) {
  const v = best[metric]?.v || 0;
  switch (metric) {
    case "fast": return v ? "最速 " + v / 1000 + "秒" : "未クリア";
    case "time": return "最長 " + valueText(metric, v);
    case "floor": return v ? "最高 第" + v + "層" : "未到達";
    case "forts": return "最高 " + v + "拠点";
    case "strength": return "最高 " + v + "人";
    case "boss":
    case "kills": return "最高 " + valueText(metric, v) + "体";
    default: return "";
  }
}

function trophyGroup(title, items) {
  const cards = items.map(({ name, goal, won, record, prize, meta }) =>
    `<article class="${won ? "won" : ""}">
      <b><span aria-label="${won ? "獲得済み" : "未獲得"}">${won ? "🏆" : "◇"}</span> ${name}</b>
      <div>${goal}</div>
      ${record ? `<div class="personal">${record}</div>` : ""}
      ${prize ? `<div class="prize">◆ ${prize} ${won ? "獲得済み" : "金貨"}</div>` : ""}
      ${meta?.date ? `<details><summary>達成記録</summary>${who(meta)}</details>` : ""}
    </article>`
  );
  return `<h3>${title}<span>${wonCount(items)} / ${items.length}</span></h3>
    <div class="trophy-grid">${cards.join("")}</div>`;
}
function trophyPage(origin = "title") {
  const { won, total } = trophyCount();
  const groups = badgeRules.map((rules, k) => {
    const { best } = combineRecords(k, -1, -1);
    return trophyGroup(modes[k], rules.map(([goal, , metric], i) => {
      const meta = journal.badges[k + "/" + i];
      return { name: badgeName(k, i), goal, won: !!meta, meta,
        prize: prizes[i], record: trophyRecord(metric, best) };
    }));
  });
  screen("hub", `<section class="hub trophies">
    <div class="trophy-list">
    <h2>🏆 トロフィー</h2>
    <strong>${won} / ${total}　${Math.round(won * 100 / total)}%</strong>
    <progress aria-label="トロフィー獲得数" value="${won}" max="${total}"></progress>
    <small>全主人公共通 ・ 戦場の報酬は初回達成時のみ</small>
    ${trophyGroup("共通実績", commonTrophies())}
    ${groups.join("")}
    </div>
    <button ${origin === "town" ? 'onclick="town()"' : 'data-nav="home"'}>戻る</button>
  </section>`);
  menu.scrollTop = 0;
}

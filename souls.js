// Numbers of forms, kept in saves. THUNDER_PRISON and later are fusions.
const FORM = {
  NONE: 0,
  THUNDER_BEAST: 1,
  FLAME_LORD: 2,
  STEEL_TITAN: 3,
  CRIMSON_WING: 4,
  THUNDER_PRISON: 5,
  ECLIPSE: 6,
};
// Basic forms share boss IDs. Only the discovered forms and each hero's
// starting choice persist. A fusion is always earned again during the run.
const forms = [
  { name: "魂なし" },
  {
    name: "蒼雷の魔獣",
    ink: "#6cdfff",
    speed: 1.2,
    text: "攻速＋20%・回避間隔−25%／固有攻撃5回で連鎖雷撃、見切りで落雷",
    auto: "5撃ごとに連鎖雷撃",
  },
  {
    name: "冥炎の覇王",
    ink: "#ca91ff",
    damage: 1.3,
    drain: 1,
    text: "与ダメージ＋30%・範囲＋15%／3秒ごとに魔炎。毎秒HP−1",
    auto: "3秒ごとに魔炎",
  },
  {
    name: "鋼鉄の巨神",
    ink: "#ffaf5b",
    hp: 1.4,
    armor: 0.8,
    move: 0.9,
    text: "HP＋40%・被ダメージ−20%・移動−10%／3秒ごとに衝撃波、回避後に吹き飛ばし",
    auto: "3秒ごとに衝撃波",
  },
  {
    name: "朱翼の魔人",
    ink: "#ff7796",
    move: 1.2,
    text: "移動＋20%・20体撃破でHP3%回復／回避で蝙蝠、HP30%以下で攻速＋25%",
    auto: "回避で蝙蝠",
  },
  {
    name: "雷獄の魔神",
    ink: "#83ecff",
    pair: [FORM.THUNDER_BEAST, FORM.STEEL_TITAN],
    hint: "鋼鉄と雷",
    hp: 1.3,
    armor: 0.85,
    speed: 1.2,
    text: "HP＋30%・被ダメージ−15%・攻速＋20%／2秒ごとに雷震、回避後に落雷、見切りで連鎖雷撃",
  },
  {
    name: "月蝕の邪神",
    ink: "#ff6386",
    pair: [FORM.FLAME_LORD, FORM.CRIMSON_WING],
    hint: "血と冥炎",
    damage: 1.4,
    move: 1.15,
    drain: 2,
    text: "与ダメージ＋40%・移動＋15%・毎秒HP−2／15体撃破でHP4%回復。3秒ごとに嵐でHP1%吸収、HP25%以下で間隔半減",
  },
];
const basicSouls = [FORM.THUNDER_BEAST, FORM.FLAME_LORD, FORM.STEEL_TITAN, FORM.CRIMSON_WING];
const soulBook = (save.souls ??= {
  known: basicSouls.filter((b) => village.book[8 + b] > 0),
  equipped: names.map(() => FORM.NONE),
});
function learnSoul(n) {
  if (soulBook.known.includes(n)) return;
  soulBook.known.push(n);
  soul.fresh.push(n);
}
function formFor(slots) {
  if (slots.length === 2) {
    const fusion = forms.findIndex((f) =>
      f.pair?.every((n) => slots.includes(n)),
    );
    if (fusion > 0) return fusion;
  }
  return slots[0] || FORM.NONE;
}
function formLabel(slots) {
  const n = formFor(slots);
  return (
    forms[n].name +
    (n < FORM.THUNDER_PRISON && slots.length === 2 ? " ＋ " + forms[slots[1]].name : "")
  );
}
let soul;
function resetSouls() {
  const pick = soulBook.equipped[id];
  const initial =
    basicSouls.includes(pick) && soulBook.known.includes(pick) ? pick : FORM.NONE;
  soul = {
    initial,
    slots: [],
    pending: [],
    fresh: [],
    upgrades: {},
    bats: [],
    baseHP: p.max,
    corruption: 0,
    drain: 0,
    rage: 0,
    lastDash: 0,
    perfect: false,
    absorption: null,
    cutin: 0,
    release: false,
  };
  setSoulForm(initial ? [initial] : []);
  p.hp = p.max;
}
function soulMax(base) {
  if (runKind === RUN.ONE_HP) return 1;
  const full = Math.round(base * (soul.stats.hp || 1));
  return deals.has(DEAL.BLOOD) ? Math.max(1, Math.floor(full / 2)) : full;
}
function setSoulForm(slots) {
  soul.slots = slots;
  soul.form = formFor(slots);
  soul.stats = forms[soul.form];
  soul.attacks = soul.form >= FORM.THUNDER_PRISON ? [soul.form] : slots;
  soul.shots = soul.kills = 0;
  soul.bats = [];
  soul.perfect = false;
  soul.lastDash = 0;
  soul.cutin = 0;
  soul.timers = {};
  p.max = soulMax(soul.baseHP);
  p.hp = Math.min(p.max, p.hp);
}
function soulButton() {
  if (!save.open[id]) return "";
  const n = soulBook.equipped[id];
  return `<button class="soul-pick" onclick="soulGallery()">☽ 魂の系譜　${forms[n]?.name || "魂なし"}　›</button>`;
}
function portrait(n) {
  return `<span class="soul-art" style="background-position:${((n - 1) % 3) * 50}% ${n > FORM.STEEL_TITAN ? 100 : 0}%"></span>`;
}
function soulGallery() {
  function card(n) {
    const f = forms[n],
      known = soulBook.known.includes(n);
    const tag = known && n < FORM.THUNDER_PRISON ? "button" : "article";
    const state =
      n > FORM.CRIMSON_WING
        ? known
          ? f.pair.map((i) => bosses[i]).join(" × ")
          : f.hint
        : known && n === soulBook.equipped[id]
          ? "◆ 装着中"
          : bosses[n];
    return `<${tag} class="soul-card" ${tag === "button" ? 'data-equip-soul="' + n + '"' : ""}>
      ${known ? portrait(n) : '<span class="soul-art sealed">☽</span>'}
      <small>${state}</small><b style="color:${known ? f.ink : "#bbb"}">${known ? f.name : "？？？"}</b>
      <small>${known ? f.text : n < FORM.THUNDER_PRISON ? "撃破で解放" : "戦闘中に融合して発見"}</small></${tag}>`;
  }
  screen(
    "hub",
    `<section class="hub lineage">
    <h2>☽ 魂の系譜　${soulBook.known.length}/6</h2>
    <div class="soul-scroll">
    <small>${names[id]}の魂を1つ選択。解放は全主人公共通。</small>
    <details><summary>侵食と暴走について</summary><small>変身中は毎秒＋1、通常融合は＋1.5、特殊融合は＋2。見切りで侵食−10。100%で8秒間暴走し、与ダメージ＋60%・攻速＋30%・被ダメージ＋50%。</small></details>
    <h3>基本形態</h3><div class="souls">${basicSouls.map(card).join("")}</div>
    <h3>特殊融合</h3><div class="souls">${card(FORM.THUNDER_PRISON)}${card(FORM.ECLIPSE)}</div>
    </div><footer><button data-equip-soul="${FORM.NONE}">魂を外す</button><button data-nav="select">戻る</button></footer>
  </section>`,
  );
}
function collectSoul(e) {
  learnSoul(e.b);
  if (runKind === RUN.CORRIDOR || e.b !== BOSS.MORGLAN) soul.pending.push({ n: e.b, x: e.x, y: e.y });
}
function soulChoices(n) {
  const slots = soul.slots;
  if (slots.includes(n)) {
    const level = soul.upgrades[n] || 0;
    return level === 3
      ? []
      : [{ label: "魂を強化　＋" + (level + 1) * 20 + "%", slots }];
  }
  const choices =
    slots.length < 2
      ? [[...slots, n]]
      : [
          [n, slots[1]],
          [slots[0], n],
        ];
  return choices.map((next, i) => {
    const f = formFor(next);
    const action =
      slots.length === 2
        ? forms[slots[i]].name + "を外す"
        : slots.length
          ? "魂を融合する"
          : "魂を吸収する";
    const result =
      f >= FORM.THUNDER_PRISON
        ? soulBook.known.includes(f)
          ? forms[f].name
          : "？？？ ・ 特殊融合"
        : next.length === 2
          ? forms[f].name + " ＋ " + forms[next[1]].auto
          : forms[f].name;
    return { label: action + "<small>→ " + result + "</small>", slots: next };
  });
}
function offerSoul() {
  const { n } = soul.pending[0];
  const options = soulChoices(n);
  const info = soul.slots.includes(n)
    ? options.length
      ? "魂の自動攻撃を強化"
      : "強化上限に到達"
    : "通常融合は先頭の特性に2つ目の自動攻撃を追加。特殊融合は専用能力に変化。";
  screen(
    "absorb",
    `<section class="hub absorb"><h2>☽ 魂喰い</h2>
    ${portrait(n)}<h3>${bosses[n]}の魂 ・ ${forms[n].name}</h3><small>${forms[n].text}</small>
    <p>現在　${formLabel(soul.slots)}</p><small>${info}<br>変身は今回限り。見送っても魂は図鑑に残ります。</small>
    ${options.map((o, i) => `<button class="card" data-absorb="${i}">${o.label}</button>`).join("")}
    <button data-absorb="-1">吸収せず進む</button></section>`,
  );
}
function resolveSoul(i) {
  if (mode !== "absorb") return;
  const drop = soul.pending[0],
    option = soulChoices(drop.n)[i];
  if (i !== -1 && !option) return;
  if (option) {
    if (soul.slots.includes(drop.n)) {
      soul.upgrades[drop.n] = (soul.upgrades[drop.n] || 0) + 1;
    } else {
      setSoulForm(option.slots);
      if (soul.form >= FORM.THUNDER_PRISON) {
        learnSoul(soul.form);
        soul.cutin = 1.6;
        persist();
      }
    }
    soul.absorption = { ...drop, time: t };
    cue("tide", 0.38, 0.7, 0.15, "soul");
    announce(formLabel(soul.slots));
  }
  soul.pending.shift();
  if (soul.pending.length) return offerSoul();
  rejoin();
  if(war?.fort.captured)offerReinforcements();
  else if (pendingChoice) nextFloor();
}
menu.addEventListener("click", (event) => {
  const button = event.target.closest("[data-equip-soul],[data-absorb]");
  if (!button || !menu.contains(button)) return;
  if (button.hasAttribute("data-absorb"))
    return resolveSoul(+button.dataset.absorb);
  const n = +button.dataset.equipSoul;
  if (
    mode !== "hub" ||
    !save.open[id] ||
    (n && !(basicSouls.includes(n) && soulBook.known.includes(n)))
  )
    return;
  soulBook.equipped[id] = n;
  persist();
  selectHero(id);
});
function soulSummary(verbose = false) {
  const fresh = soul.fresh.map((n) => forms[n].name).join("・");
  const description =
    verbose && soul.form
      ? "<small>" +
        soul.stats.text +
        (soul.attacks.length === 2
          ? " ／ " + forms[soul.attacks[1]].auto
          : "") +
        "</small>"
      : "";
  return (
    (fresh ? "<p>☽ 新たに解放　" + fresh + "</p>" : "") +
    (soul.form
      ? `<small>出撃　${forms[soul.initial].name} → ${formLabel(soul.slots)}</small>`
      : "") +
    description
  );
}

function soulPower(n, base) {
  const level =
    n >= FORM.THUNDER_PRISON
      ? soul.slots.reduce((s, k) => s + (soul.upgrades[k] || 0), 0)
      : soul.upgrades[n] || 0;
  return (
    (base + 4 * L[SKILL.WEAPON]) * (1 + 0.2 * level) * (ascended ? 2 : awake ? 1.5 : 1)
  );
}
function soulSpeed() {
  const boost =
    soul.form === FORM.CRIMSON_WING && p.hp <= p.max * 0.3 ? 1.25 : soul.stats.speed || 1;
  return boost * (soul.rage ? 1.3 : 1);
}
function soulDashTime(seconds) {
  return seconds * (soul.form === FORM.THUNDER_BEAST ? 0.75 : 1);
}
function soulKill() {
  soul.kills++;
  if (soul.form === FORM.CRIMSON_WING && soul.kills % 20 === 0) heal(p.max * 0.03);
  if (soul.form === FORM.ECLIPSE && soul.kills % 15 === 0) heal(p.max * 0.04);
}
function tickCorruption(dt) {
  if (!soul.form) return;
  soul.cutin = Math.max(0, soul.cutin - dt);
  if (soul.stats.drain) {
    soul.drain += dt;
    if (soul.drain >= 1) {
      const cost = Math.floor(soul.drain);
      soul.drain -= cost;
      if (p.hp > 1) p.hp = Math.max(1, p.hp - cost * soul.stats.drain);
    }
  }
  if (soul.rage) {
    soul.rage = Math.max(0, soul.rage - dt);
    if (!soul.rage) soul.corruption = 0;
  } else {
    const rate = soul.form >= FORM.THUNDER_PRISON ? 2 : soul.slots.length === 2 ? 1.5 : 1;
    soul.corruption = Math.min(100, soul.corruption + dt * rate);
    if (soul.corruption >= 100) {
      soul.rage = 8;
      announce("暴走　被ダメージ増加");
      cue("thunder", 0.38, 0.65, 0.25, "rage");
    }
  }
  const release = ascended && soul.rage > 0;
  if (release && !soul.release) {
    announce("月蝕解放");
    soul.cutin = 1.6;
    burst(p, "#ffcb66", reduced ? 4 : 36);
  }
  soul.release = release;
}
function soulStrike(e) {
  if (soul.attacks.includes(FORM.THUNDER_BEAST) && ++soul.shots % 5 === 0)
    chain(e, soulPower(FORM.THUNDER_BEAST, 12), 6, p);
}
function soulWave(n, radius, power) {
  effect(p, forms[n].ink, radius);
  for (const e of nearby(p, radius)) {
    if (n === FORM.THUNDER_PRISON || n === FORM.THUNDER_BEAST) {
      element(e, ELEMENT.THUNDER);
      if (fx.length < (reduced ? 10 : 48)) effect(p, forms[n].ink, 0, e);
    }
    hit(e, soulPower(n, power));
  }
}
function soulDashEnd() {
  if (soul.form === FORM.STEEL_TITAN) {
    effect(p, forms[FORM.STEEL_TITAN].ink, 128);
    for (const e of nearby(p, 128))
      if (!e.b && !e.building) Object.assign(e, point(e, 55, angle(p, e)));
  }
  if (soul.form === FORM.THUNDER_PRISON) soulWave(FORM.THUNDER_PRISON, 135, 35);
  if (soul.attacks.includes(FORM.CRIMSON_WING)) {
    for (const e of nearby(p, 280).slice(0, 6)) {
      soul.bats.push({ from: { x: p.x, y: p.y }, target: e, born: t });
      hit(e, soulPower(FORM.CRIMSON_WING, 80));
    }
  }
}
function tickSoulAttacks(dt) {
  if (!soul.form) return;
  if (soul.bats.length) soul.bats = soul.bats.filter((b) => t - b.born < 0.35);
  if (soul.perfect) {
    soul.perfect = false;
    if (soul.form === FORM.THUNDER_BEAST) soulWave(FORM.THUNDER_BEAST, 210, 55);
    if (soul.form === FORM.THUNDER_PRISON) {
      soulWave(FORM.THUNDER_PRISON, 195, 38);
      chain(nearby(p, 230)[0], soulPower(FORM.THUNDER_PRISON, 28), 8, p);
    }
  }
  if (soul.lastDash && t >= soul.lastDash) {
    soul.lastDash = 0;
    soulDashEnd();
  }
  for (const n of soul.attacks) {
    if (n === FORM.THUNDER_BEAST || n === FORM.CRIMSON_WING) continue;
    const interval = n === FORM.THUNDER_PRISON ? 2 : n === FORM.ECLIPSE && p.hp <= p.max / 4 ? 1.5 : 3;
    soul.timers[n] = (soul.timers[n] || 0) + dt;
    if (soul.timers[n] < interval) continue;
    if (n === FORM.STEEL_TITAN || n === FORM.THUNDER_PRISON)
      soulWave(n, n === FORM.THUNDER_PRISON ? 255 : 200, n === FORM.THUNDER_PRISON ? 100 : 120);
    else {
      const targets = nearby(p, 350);
      if (!targets.length) {
        soul.timers[n] = interval - 0.1;
        continue;
      }
      const target = targets.find((e) => e.b) || targets[0];
      area(
        target,
        n === FORM.ECLIPSE ? 175 : 85,
        soulPower(n, n === FORM.ECLIPSE ? 30 : 12),
        "#ff6824",
      );
      if (n === FORM.ECLIPSE) {
        effect(target, forms[FORM.ECLIPSE].ink, 125, p);
        heal(p.max * 0.01);
      }
    }
    soul.timers[n] = 0;
  }
}
